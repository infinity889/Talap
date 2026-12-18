"""Talap: fast CPU resume-to-plan inference on Lightning AI Studio (Qwen3-4B)."""
import json
from pathlib import Path
import re
import sys

BASE = Path("/teamspace/studios/this_studio")
MODEL_NAME = "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
MODEL_PATH = BASE / ".talap-cpu" / MODEL_NAME
EXPECTED_RUNTIME = "0.3.38"


def load_model():
    import llama_cpp

    if llama_cpp.__version__ != EXPECTED_RUNTIME:
        raise ValueError(f"Unexpected llama-cpp-python version: {llama_cpp.__version__}")
    if not MODEL_PATH.is_file() or MODEL_PATH.stat().st_size == 0:
        raise ValueError("Model file missing")
    return llama_cpp.Llama(
        model_path=str(MODEL_PATH),
        n_ctx=1536,
        n_batch=256,
        n_threads=4,
        n_threads_batch=4,
        n_gpu_layers=0,
        chat_format="chatml",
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


def parse_json(text):
    cleaned = str(text or "").strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if m:
        cleaned = m.group(1).strip()
    return json.loads(cleaned)


def main():
    raw = sys.stdin.read()
    if not raw.strip():
        raise ValueError("Empty stdin payload")
    payload = json.loads(raw)
    llm = load_model()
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
    out = {
        "summary": str(parsed.get("summary", "")).strip(),
        "matchedConceptIds": [cid for cid in matched_raw if isinstance(cid, str) and cid in skill_map],
        "steps": steps,
    }
    sys.stdout.write(json.dumps(out, ensure_ascii=False))
    sys.stdout.flush()


if __name__ == "__main__":
    main()
