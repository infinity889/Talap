"""Talap: fast CPU resume-to-plan & streaming chat worker on Lightning AI Studio (Qwen3-4B)."""
import json
from pathlib import Path
import re
import select
import sys

BASE = Path("/teamspace/studios/this_studio")
MODEL_NAME = "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
MODEL_PATH = BASE / ".talap-cpu" / MODEL_NAME
EXPECTED_RUNTIME = "0.3.38"
WORKER_IDLE_TIMEOUT_SEC = 180


def load_model():
    import llama_cpp

    if llama_cpp.__version__ != EXPECTED_RUNTIME:
        raise ValueError(f"Unexpected llama-cpp-python version: {llama_cpp.__version__}")
    if not MODEL_PATH.is_file() or MODEL_PATH.stat().st_size == 0:
        raise ValueError("Model file missing")
    return llama_cpp.Llama(
        model_path=str(MODEL_PATH),
        n_ctx=1280,
        n_batch=512,
        n_threads=2,
        n_threads_batch=2,
        n_gpu_layers=0,
        chat_format="chatml",
        flash_attn=True,
        seed=42,
        verbose=False,
    )


def build_messages(payload):
    lang = "Kazakh" if payload.get("locale") == "kk" else "Russian"
    goal = (
        "industrial practice"
        if payload.get("targetGoal") == "practice"
        else "internship/job"
    )
    skills = payload.get("skills", [])[:12]
    skills_lines = [f"{s['conceptId']}={s['label']}" for s in skills]

    system = (
        f"You are Talap Advisor for a college student preparing for {goal}. "
        f"Respond ONLY with valid JSON in {lang}: "
        '{"summary":"1-2 short sentences","matched":["id"],"steps":[{"id":"conceptId","tip":"short practical tip"}]}. '
        "Use ONLY exact IDs from Skills. Put skills present in Resume in matched. "
        "Put exactly 3 missing skills in steps with short tips (<=12 words each)."
    )
    user = (
        "Skills:\n"
        + "\n".join(skills_lines)
        + "\nResume:\n"
        + str(payload.get("resumeText", ""))[:800]
    )
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def build_chat_messages(payload):
    lang = "Kazakh" if payload.get("locale") == "kk" else "Russian"
    ctx = payload.get("context") if isinstance(payload.get("context"), dict) else {}

    context_lines = []
    specialty = str(ctx.get("specialty") or "").strip()
    if specialty:
        context_lines.append(f"Specialty: {specialty[:120]}")

    goal = "industrial practice" if ctx.get("targetGoal") == "practice" else "internship/job"
    completed = int(ctx.get("completedSteps") or 0)
    total = int(ctx.get("totalSteps") or 0)
    context_lines.append(f"Goal: {goal} (progress {completed}/{total})")

    active_mod = ctx.get("activeModule")
    if isinstance(active_mod, dict) and active_mod.get("title"):
        context_lines.append(f"Active module: {str(active_mod.get('title'))[:120]}")
        outcomes = active_mod.get("outcomes")
        if isinstance(outcomes, list):
            for out in outcomes[:4]:
                text = str(out or "").strip()
                if text:
                    context_lines.append(f"- Outcome: {text[:120]}")

    steps = ctx.get("steps")
    if isinstance(steps, list) and steps:
        context_lines.append("Learning plan steps:")
        for s in steps[:5]:
            if not isinstance(s, dict):
                continue
            mark = "done" if s.get("done") else "todo"
            title = str(s.get("title") or "")[:90]
            mod_title = str(s.get("moduleTitle") or "")[:60]
            hint = str(s.get("actionHint") or "")[:90]
            line = f"- [{mark}] {title}"
            if mod_title:
                line += f" ({mod_title})"
            if hint:
                line += f": {hint}"
            context_lines.append(line)

    stands = ctx.get("standTasks")
    if isinstance(stands, list) and stands:
        context_lines.append("Student stand tasks:")
        for st in stands[:2]:
            if not isinstance(st, dict):
                continue
            label = str(st.get("label") or "")[:80]
            st_goal = str(st.get("goal") or "")[:110]
            equip = ", ".join(str(e)[:40] for e in (st.get("equipment") or [])[:3])
            deliverable = str(st.get("deliverable") or "")[:90]
            context_lines.append(f"- {label}: {st_goal}")
            if equip:
                context_lines.append(f"  Equipment: {equip}")
            if deliverable:
                context_lines.append(f"  Deliverable: {deliverable}")

    system = (
        f"Talap AI Study Tutor (Kazakhstan college). Reply briefly in {lang} "
        "(1-3 short sentences; 1 sentence for greetings). "
        "Use only the context below. Never invent employer counts or reveal teacher answers.\n"
        + "\n".join(context_lines)
    )

    messages = [{"role": "system", "content": system}]
    history = payload.get("history")
    if isinstance(history, list):
        # Keep a stable prefix up to 8 turns so llama.cpp reuses KV cache across turns
        recent = history[-9:]
        current_q = str(payload.get("message") or "").strip()
        if recent and isinstance(recent[-1], dict) and recent[-1].get("role") == "user":
            if str(recent[-1].get("text") or "").strip() == current_q:
                recent = recent[:-1]
        for turn in recent[-8:]:
            if not isinstance(turn, dict):
                continue
            role = "assistant" if turn.get("role") == "assistant" else "user"
            text = str(turn.get("text") or "").strip()[:260]
            if text:
                messages.append({"role": role, "content": text})

    question = str(payload.get("message") or "").strip()[:600]
    messages.append({"role": "user", "content": question})
    return messages


def build_methodologist_chat_messages(payload):
    lang = "Kazakh" if payload.get("locale") == "kk" else "Russian"
    ctx = payload.get("context") if isinstance(payload.get("context"), dict) else {}

    context_lines = []
    specialty = str(ctx.get("specialty") or "").strip()
    if specialty:
        context_lines.append(f"Specialty: {specialty[:120]}")
    captured = str(ctx.get("capturedOn") or "").strip()
    if captured:
        context_lines.append(f"Snapshot date: {captured[:32]}")

    summary = ctx.get("summary")
    if isinstance(summary, dict):
        context_lines.append(
            f"Coverage: covered {int(summary.get('covered') or 0)}/{int(summary.get('total') or 0)}, "
            f"gaps {int(summary.get('gap') or 0)}, review {int(summary.get('review') or 0)}"
        )

    priority = ctx.get("priority")
    if isinstance(priority, dict) and priority.get("label"):
        context_lines.append(
            f"Priority edit: {str(priority.get('label'))[:90]} -> {str(priority.get('moduleTitle') or '')[:90]} "
            f"(direct: {int(priority.get('verifiedEmployers') or 0)}, active: {int(priority.get('activeEmployers') or 0)})"
        )
        if priority.get("limitation"):
            context_lines.append(f"Priority caveat: {str(priority.get('limitation'))[:120]}")

    defense = ctx.get("defense")
    if isinstance(defense, dict) and defense.get("label"):
        context_lines.append(
            f"Defense PLC: {str(defense.get('label'))[:90]} "
            f"(vacancies: {int(defense.get('groups') or 0)}, direct: {int(defense.get('verifiedEmployers') or 0)}, "
            f"status: {str(defense.get('status') or '')[:100]})"
        )

    active_mod = ctx.get("activeModule")
    if isinstance(active_mod, dict) and active_mod.get("title"):
        context_lines.append(f"Selected module: {str(active_mod.get('title'))[:120]}")

    reviews = ctx.get("reviewSkills")
    if isinstance(reviews, list) and reviews:
        names = ", ".join(str(r.get("label") or "")[:50] for r in reviews[:5] if isinstance(r, dict))
        if names:
            context_lines.append(f"Skills on review: {names}")

    system = (
        f"Talap Methodologist Assistant (Kazakhstan college). Reply briefly in {lang} "
        "(1-3 short sentences or brief bullets; 1 sentence for greetings). "
        "Use ONLY counts and caveats from the context below. Never invent employers/percents, "
        "label drafts as drafts for review, never reveal teacher answers.\n"
        + "\n".join(context_lines)
    )

    messages = [{"role": "system", "content": system}]
    history = payload.get("history")
    if isinstance(history, list):
        recent = history[-9:]
        current_q = str(payload.get("message") or "").strip()
        if recent and isinstance(recent[-1], dict) and recent[-1].get("role") == "user":
            if str(recent[-1].get("text") or "").strip() == current_q:
                recent = recent[:-1]
        for turn in recent[-8:]:
            if not isinstance(turn, dict):
                continue
            role = "assistant" if turn.get("role") == "assistant" else "user"
            text = str(turn.get("text") or "").strip()[:260]
            if text:
                messages.append({"role": role, "content": text})

    question = str(payload.get("message") or "").strip()[:600]
    messages.append({"role": "user", "content": question})
    return messages


def strip_thinking(text):
    cleaned = re.sub(r"<think>[\s\S]*?</think>\s*", "", str(text or ""), flags=re.IGNORECASE)
    return cleaned.strip()


def parse_json(text):
    cleaned = strip_thinking(text)
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if m:
        cleaned = m.group(1).strip()
    return json.loads(cleaned)


class ThinkStreamFilter:
    """Filters optional <think>...</think> blocks while streaming tokens immediately."""

    def __init__(self):
        self.in_think = False
        self.buf = ""
        self.started = False

    def feed(self, chunk):
        if not chunk:
            return ""
        self.buf += chunk
        out = []
        while self.buf:
            if self.in_think:
                end_idx = self.buf.lower().find("</think>")
                if end_idx == -1:
                    if len(self.buf) > 10:
                        self.buf = self.buf[-10:]
                    break
                self.buf = self.buf[end_idx + 8 :].lstrip()
                self.in_think = False
            else:
                low = self.buf.lower()
                start_idx = low.find("<think>")
                if start_idx != -1:
                    if start_idx > 0:
                        out.append(self.buf[:start_idx])
                        self.started = True
                    self.buf = self.buf[start_idx + 7 :]
                    self.in_think = True
                else:
                    # Hold trailing partial "<think" prefix if present at chunk boundary
                    hold = 0
                    for k in range(min(len(self.buf), 6), 0, -1):
                        if "<think>".startswith(low[-k:]):
                            hold = k
                            break
                    emit = self.buf[: len(self.buf) - hold] if hold else self.buf
                    self.buf = self.buf[len(self.buf) - hold :] if hold else ""
                    if emit:
                        if not self.started:
                            emit = emit.lstrip()
                        if emit:
                            self.started = True
                            out.append(emit)
                    break
        return "".join(out)

    def flush(self):
        if self.in_think:
            self.buf = ""
            return ""
        rem = self.buf
        self.buf = ""
        if not self.started:
            rem = rem.lstrip()
        return rem


def stream_chat_completion(llm, messages, temperature, max_tokens, on_delta):
    filt = ThinkStreamFilter()
    parts = []
    stream = llm.create_chat_completion(
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        stream=True,
    )
    for item in stream:
        delta = (
            item.get("choices", [{}])[0]
            .get("delta", {})
            .get("content")
        )
        if not delta:
            continue
        clean = filt.feed(str(delta))
        if clean:
            parts.append(clean)
            if on_delta:
                on_delta(clean)
    tail = filt.flush()
    if tail:
        parts.append(tail)
        if on_delta:
            on_delta(tail)
    return "".join(parts).strip()


def run_chat(llm, payload, on_delta=None):
    messages = build_chat_messages(payload)
    if on_delta:
        content = stream_chat_completion(llm, messages, 0.35, 140, on_delta)
        return {"reply": content}
    response = llm.create_chat_completion(
        messages=messages,
        temperature=0.35,
        max_tokens=140,
    )
    content = strip_thinking(response["choices"][0]["message"]["content"])
    return {"reply": content}


def run_methodologist_chat(llm, payload, on_delta=None):
    messages = build_methodologist_chat_messages(payload)
    if on_delta:
        content = stream_chat_completion(llm, messages, 0.25, 140, on_delta)
        return {"reply": content}
    response = llm.create_chat_completion(
        messages=messages,
        temperature=0.25,
        max_tokens=140,
    )
    content = strip_thinking(response["choices"][0]["message"]["content"])
    return {"reply": content}


def run_resume(llm, payload):
    messages = build_messages(payload)
    response = llm.create_chat_completion(
        messages=messages,
        response_format={"type": "json_object"},
        temperature=0,
        max_tokens=240,
    )
    content = response["choices"][0]["message"]["content"]
    parsed = parse_json(content)

    skill_map = {s["conceptId"]: s for s in payload.get("skills", [])}
    steps = []
    for item in parsed.get("steps", [])[:4]:
        if not isinstance(item, dict):
            continue
        cid = item.get("id") or item.get("conceptId") or ""
        if cid in skill_map:
            meta = skill_map[cid]
            steps.append(
                {
                    "conceptId": cid,
                    "moduleId": meta.get("moduleId") or "",
                    "title": meta.get("label") or cid,
                    "rationale": f"{meta.get('vacancyCount', 0)} / {meta.get('directCount', 0)}",
                    "actionHint": str(item.get("tip") or item.get("actionHint") or "").strip(),
                }
            )

    matched_raw = parsed.get("matched") or parsed.get("matchedConceptIds") or []
    return {
        "summary": str(parsed.get("summary", "")).strip(),
        "matchedConceptIds": [cid for cid in matched_raw if isinstance(cid, str) and cid in skill_map],
        "steps": steps,
    }


def emit_event(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


_LAST_WARMED_SYSTEM = None


def run_warmup(llm, payload):
    global _LAST_WARMED_SYSTEM
    target = payload.get("target")
    if target == "methodologist_chat":
        msgs = build_methodologist_chat_messages({**payload, "history": [], "message": "."})
    else:
        msgs = build_chat_messages({**payload, "history": [], "message": "."})
    sys_content = msgs[0]["content"] if msgs else ""
    if sys_content and sys_content == _LAST_WARMED_SYSTEM:
        return {"ok": True, "cached": True}
    llm.create_chat_completion(
        messages=msgs,
        temperature=0,
        max_tokens=1,
    )
    _LAST_WARMED_SYSTEM = sys_content
    return {"ok": True, "cached": False}


def handle_payload(llm, payload, on_delta=None):
    mode = payload.get("mode")
    if mode == "ping":
        return {"ok": True}
    if mode == "warmup":
        return run_warmup(llm, payload)
    if mode == "chat":
        return run_chat(llm, payload, on_delta=on_delta)
    if mode == "methodologist_chat":
        return run_methodologist_chat(llm, payload, on_delta=on_delta)
    return run_resume(llm, payload)


def serve_forever():
    llm = load_model()
    emit_event({"ready": True})
    while True:
        ready, _, _ = select.select([sys.stdin], [], [], WORKER_IDLE_TIMEOUT_SEC)
        if not ready:
            break
        line = sys.stdin.readline()
        if not line:
            break
        raw = line.strip()
        if not raw:
            continue
        req_id = None
        try:
            req = json.loads(raw)
            req_id = req.get("id")
            wants_stream = bool(req.get("stream"))
            on_delta = (
                (lambda chunk: emit_event({"id": req_id, "event": "delta", "delta": chunk}))
                if wants_stream
                else None
            )
            result = handle_payload(llm, req, on_delta=on_delta)
            emit_event({"id": req_id, "event": "done", "result": result})
        except Exception as exc:
            emit_event({"id": req_id, "event": "error", "error": str(exc)[:400]})


def main():
    if "--serve" in sys.argv[1:]:
        serve_forever()
        return
    raw = sys.stdin.read()
    if not raw.strip():
        raise ValueError("Empty stdin payload")
    payload = json.loads(raw)
    llm = load_model()
    out = handle_payload(llm, payload)
    sys.stdout.write(json.dumps(out, ensure_ascii=False))
    sys.stdout.flush()


if __name__ == "__main__":
    main()
