"""CPU-only, sequential Talap curriculum comparisons."""
import hashlib
import json
import os
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / 'match-inference.json').read_text(encoding='utf-8'))


def fingerprint(data):
    text = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    return hashlib.sha256(text.encode()).hexdigest()


VERSION = fingerprint(CONFIG)


def save(path, data):
    tmp = path.with_suffix('.tmp')
    with tmp.open('w', encoding='utf-8') as out:
        json.dump(data, out, ensure_ascii=False, indent=2)
        out.flush()
        os.fsync(out.fileno())
    tmp.replace(path)


def valid(answer):
    props = CONFIG['schema']['properties']
    return isinstance(answer, dict) and answer.keys() == props.keys() and all(
        answer[k] in prop['enum'] for k, prop in props.items())


class Qwen:
    llm = None

    def __call__(self, request):
        if self.llm is None:
            import llama_cpp
            model = ROOT.parent / '.talap-cpu' / CONFIG['model']
            with model.open('rb') as f:
                checksum = hashlib.file_digest(f, 'sha256').hexdigest()
            if checksum != CONFIG['modelSha256'] or llama_cpp.__version__ != CONFIG['runtime']:
                raise ValueError('Model/runtime mismatch')
            self.llm = llama_cpp.Llama(model_path=str(model), verbose=False, **CONFIG['runtimeParams'])
            print('Model ready', flush=True)
        ordered = {k: request[k] for k in ('module', 'outcome', 'criterion', 'action', 'object', 'sources', 'qualifiers', 'skill')}
        content = json.dumps(ordered, ensure_ascii=False, separators=(',', ':'))
        if len(self.llm.tokenize((CONFIG['prompt'] + content).encode())) + 128 + CONFIG['generation']['max_tokens'] > CONFIG['runtimeParams']['n_ctx']:
            raise ValueError('Context overflow')
        result = self.llm.create_chat_completion(
            messages=[{'role': 'system', 'content': CONFIG['prompt']}, {'role': 'user', 'content': content}],
            response_format={'type': 'json_object', 'schema': CONFIG['responseSchema']}, **CONFIG['generation'])
        choice = result['choices'][0]
        if choice['finish_reason'] != 'stop':
            raise ValueError('Truncated output')
        value = json.loads(choice['message']['content'])
        if set(value) != {'verdict'}:
            raise ValueError('Bad verdict')
        return CONFIG['verdicts'][value['verdict']]


def process(data, path, infer):
    rows = data['items']
    keys = [r['key'] for r in rows]
    batch = data['batchId']
    if (not rows or len(set(r['id'] for r in rows)) != len(rows) or data['version'] != VERSION
            or batch != fingerprint([data['mode'], VERSION, keys])
            or any(r['key'] != fingerprint([VERSION, r['id'], r['request']]) for r in rows)):
        raise ValueError('Invalid batch')
    old = {}
    # A later pilot must not erase reusable results of a larger completed job.
    retained = path.with_suffix('.retained.json')
    for source in (retained, path):
        if not source.exists():
            continue
        previous = json.loads(source.read_text(encoding='utf-8'))
        for item in previous['results']:
            if (item.get('status') == 'ok' and valid(item.get('answer')) and
                    item.get('checksum') == fingerprint([item['key'], item['answer']])):
                old[item['key']] = item
    if old.keys() - set(keys):
        save(retained, {'results': list(old.values())})
    done = {r['id']: old[r['key']] for r in rows if r['key'] in old and old[r['key']]['id'] == r['id']}
    todo = [r for r in rows if r['id'] not in done]
    # Keep common token prefixes adjacent to reuse llama.cpp's in-memory KV cache.
    todo.sort(key=lambda r: (r['request'].get('outcome', ''), r['request'].get('sources', [])))
    print('BATCH', batch, 'cached', len(done), 'remaining', len(todo), flush=True)

    def checkpoint():
        save(path, {'version': VERSION, 'batchId': batch, 'total': len(rows),
                    'results': [done[r['id']] for r in rows if r['id'] in done]})

    checkpoint()
    started = time.monotonic()
    for index, row in enumerate(todo, 1):
        start = time.monotonic()
        item = {'id': row['id'], 'key': row['key'], 'status': 'error'}
        for attempt in range(2):
            item['attempts'] = attempt + 1
            try:
                answer = infer(row['request'])
                if not valid(answer):
                    raise ValueError('Bad comparison')
                item.update(status='ok', answer=answer, checksum=fingerprint([row['key'], answer]))
                break
            except Exception as exc:
                print('ERROR', row['id'], type(exc).__name__, str(exc)[:120], flush=True)
                if attempt == 1:
                    item['error'] = type(exc).__name__
        item['seconds'] = round(time.monotonic() - start, 3)
        done[row['id']] = item
        checkpoint()
        eta = (time.monotonic() - started) / index * (len(todo) - index)
        print(f"{len(done)}/{len(rows)} {item['status']} {item['seconds']}s ETA={eta:.0f}s", flush=True)
    return all(item['status'] == 'ok' for item in done.values())


def main():
    import fcntl
    with (ROOT / 'match.lock').open('a') as lock, (ROOT.parent / 'talap-batch/batch.lock').open('a') as shared:
        for handle in (lock, shared):
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        data = json.loads((ROOT / 'match-inputs.json').read_text(encoding='utf-8'))
        ok = process(data, ROOT / 'match-results.json', Qwen())
        print('COMPLETE' if ok else 'INCOMPLETE', data['batchId'], flush=True)
        return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
