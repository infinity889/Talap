"""Talap: sequential offline CPU inference, based on the Studio talap_cpu.py."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / "inference.json").read_text(encoding="utf-8"))
MODEL = ROOT.parent / ".talap-cpu" / CONFIG["model"]


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def sha(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


RECOVERY = CONFIG.pop("recovery")
VERSION = sha(canonical(CONFIG))
RETRY_VERSION = sha(VERSION + ":" + canonical(RECOVERY))


def cache_key(text, recovery):
    return sha((RETRY_VERSION if recovery else VERSION) + ":" + sha(text))


def save(path, value):
    temp = path.with_suffix(".tmp")
    with temp.open("w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    temp.replace(path)


def read_rows(path):
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    ids = set()
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a nonempty array")
    for row in rows:
        if not isinstance(row, dict) or set(row) != {"id", "text"}:
            raise ValueError("Only id and text are allowed")
        if not all(isinstance(v, str) and v.strip() for v in row.values()) or row["id"] in ids:
            raise ValueError("Invalid document or duplicate ID")
        ids.add(row["id"])
    return rows


def chunks(text):
    limit = CONFIG["chunkChars"]
    while len(text) > limit:
        cut = max(text.rfind(sep, 0, limit) for sep in ("\n", ".", "!", "?")) + 1
        if cut < limit // 3:
            cut = text.rfind(" ", 0, limit) + 1 or limit
        yield text[:cut]
        text = text[cut:]
    if text:
        yield text


class Qwen:
    def __init__(self):
        self.llm = None
        self.recovery = False

    def __call__(self, text):
        if self.llm is None:
            import llama_cpp
            if llama_cpp.__version__ != CONFIG["runtime"]:
                raise ValueError("Unexpected llama-cpp-python version")
            with MODEL.open("rb") as f:
                if hashlib.file_digest(f, "sha256").hexdigest() != CONFIG["modelSha256"]:
                    raise ValueError("GGUF hash mismatch")
            self.llm = llama_cpp.Llama(model_path=str(MODEL), verbose=False, **CONFIG["runtimeParams"])
            print("Model ready", flush=True)
        recipe = RECOVERY if self.recovery else CONFIG
        response = self.llm.create_chat_completion(
            messages=[{"role": "system", "content": recipe["prompt"]},
                      {"role": "user", "content": json.dumps({"text": text}, ensure_ascii=False)}],
            response_format={"type": "json_object", "schema": CONFIG["schema"]},
            **recipe["generation"])
        choice = response["choices"][0]
        if choice["finish_reason"] != "stop":
            raise ValueError("Incomplete response")
        data = json.loads(choice["message"]["content"])
        if set(data) != {"s"} or not isinstance(data["s"], list):
            raise ValueError("Invalid response")
        return data["s"]


def extract(text, infer):
    result = []
    start = 0
    for part in chunks(text):
        end = start + len(part.encode("utf-16-le")) // 2
        if part.strip():
            for pair in infer(part):
                if set(pair) != {"a", "o"} or not all(isinstance(v, str) for v in pair.values()) or not pair["o"].strip():
                    raise ValueError("Invalid pair")
                result.append({**pair, "quote": part, "start": start, "end": end})
        start = end
    return result


def process(rows, path, infer, pilot=0):
    old = {}
    if path.exists():
        previous = json.loads(path.read_text(encoding="utf-8"))
        if previous.get("version") == VERSION:
            old = {r["id"]: r for r in previous["results"]}
    done = {}
    for row in rows:
        item = old.get(row["id"])
        if not item or item.get("status") not in ("ok", "review"):
            continue
        if (item["key"] == cache_key(row["text"], item.get("recipe") == "recovery") and
                item.get("checksum") == sha(canonical(item["skills"]))):
            done[row["id"]] = item
    todo = [r for r in rows if r["id"] not in done]
    elapsed = 0
    print(path.name, "cached", len(done), "remaining", len(todo), flush=True)

    def checkpoint():
        save(path, {"version": VERSION, "model": CONFIG["model"], "offsetUnit": "UTF-16",
                    "total": len(rows), "results": [done[r["id"]] for r in rows if r["id"] in done]})

    checkpoint()
    for index, row in enumerate(todo, 1):
        tag, text = row["id"], row["text"]
        start = time.perf_counter()
        print("START", tag, flush=True)
        item = {"id": tag, "key": cache_key(text, False), "skills": []}
        last = old.get(tag, {})
        retry = last.get("status") == "error" and last.get("key") in (item["key"], cache_key(text, True))
        previous_seconds = last["seconds"] if retry else 0
        if re.search("[ӘәҒғҚқҢңӨөҰұҮүҺһІі]", text):
            item["status"] = "review"
        else:
            for attempt in range(2):
                try:
                    if hasattr(infer, "recovery"):
                        infer.recovery = retry or attempt > 0
                        if infer.recovery:
                            item.update(recipe="recovery", key=cache_key(text, True))
                    item["skills"] = extract(text, infer)
                    item["status"] = "ok"
                    break
                except Exception as exc:
                    print("ERROR", tag, type(exc).__name__, str(exc)[:150], flush=True)
                    if attempt == 1:
                        item.update(status="error", error=type(exc).__name__)
        item["checksum"] = sha(canonical(item["skills"]))
        duration = time.perf_counter() - start
        item["seconds"] = round(duration + previous_seconds, 3)
        if retry:
            item["previousSeconds"] = previous_seconds
        elapsed += duration
        done[tag] = item
        checkpoint()
        print(f'{len(done)}/{len(rows)} {tag} {item["status"]} skills={len(item["skills"])} '
              f'{item["seconds"]}s ETA={elapsed / index * (len(todo) - index):.0f}s', flush=True)
        if pilot and all(r["id"] in done for r in rows[:pilot]):
            samples = [done[r["id"]] for r in rows[:pilot]]
            if any(r["status"] != "ok" for r in samples) or not any(r["skills"] for r in samples):
                raise ValueError("Pilot failed")
            print("PILOT OK", flush=True)
            pilot = 0
    return all(r["status"] != "error" for r in done.values())


def main():
    import fcntl
    with (ROOT / "batch.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            sys.exit("Batch already running")
        rows = read_rows(ROOT / "fragments.json")
        controls = read_rows(ROOT / "control-inputs.json")
        pilot = ["vac-005", "vac-017", "vac-013"]
        rows.sort(key=lambda r: pilot.index(r["id"]) if r["id"] in pilot else 3)
        if len(rows) != 24 or len(controls) != 40 or [r["id"] for r in rows[:3]] != pilot:
            sys.exit("Invalid batch or pilot size")
        model = Qwen()
        ok = process(rows, ROOT / "skill-evidence.json", model, 3)
        score = process(controls, ROOT / "control-results.json", model)
        print("COMPLETE" if ok and score else "INCOMPLETE", flush=True)
        return 0 if ok and score else 1


if __name__ == "__main__":
    sys.exit(main())
