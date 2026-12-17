# Operations

Alias `lightning` targets tender-easley-715. Work in `/teamspace/studios/this_studio/talap-batch` with the sibling `.talap-cpu/venv/bin/python`. Use the existing OpenSSH user profile. In Codex the sandbox may not resolve this alias. Use the approved host execution path for OpenSSH. Do not inspect key files.

Extraction uploads are limited to talap_batch.py, inference.json, fragments.json and control-inputs.json. The last two contain only id/text. Keep exports on the local machine unless remote processing is authorized. The system is CPU-only and uses no billing APIs.

For authorized curriculum comparisons use the sibling talap-match folder. Upload only scripts/match_batch.py, scripts/match-inference.json and the generated match-inputs.json containing opaque IDs, hashes, skill context and sample learning outcomes. Never upload evaluation labels or local review files. Validate the pilot before starting the full job. The match.lock file protects its working directory and talap-batch/batch.lock protects the shared model. Compare current.id and the final COMPLETE marker with the expected batch hash. If a different batch owns the lock, wait for it to finish. Preserve match-results.json and its retained cache across restarts.

An exclusive Linux lock protects model loading. A detached process continues when the client disconnects. If the Studio itself stops, once the same CPU workspace is available run `resume`. The handler skips verified successes by model, configuration and text hash. The remote batch log is append-only. Only the current process status and validated results establish completion.

A running job must finish before syncing a different version. If strict host verification fails, stop transfers and verify identity with the workspace owner. If the log shows invalid schema, model mismatch or repeated failure, diagnose before retrying. Do not clear the previous good snapshot. A bounded reconnect failure is recoverable by another `resume` call.

The local importer verifies the recorded model, versions, IDs, source hashes, checksums, quotes and UTF-16 spans. A download failure never replaces the final local snapshot. Report incomplete or pending sources explicitly. Never treat a cached test fixture as model output.
