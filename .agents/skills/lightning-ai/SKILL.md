---
name: lightning-ai
description: Run, inspect, resume or retrieve Talap's Qwen CPU batches on the configured Lightning AI Studio via Windows OpenSSH and SFTP. Use for preparing skill-evidence snapshots and checking project-specific transfers. Local replay and ordinary frontend work need no Studio access.
---

# Lightning AI · Talap

Run from the project root. Check [operations](references/operations.md) when recovering a batch. The local entry point is `node .agents/skills/lightning-ai/scripts/studio.mjs` followed by a command.

- `probe` checks the alias, server host key, CPU, interpreter, model and SFTP.
- `status` and `logs` inspect the lock and progress. Check these before starting a second job.
- `run` exports, synchronizes the allowlist, starts or attaches to the batch, periodically retrieves checkpoints and imports completed outputs. `resume` uses the same path. `pull` downloads available checkpoints. `import` validates them locally.
- `sync` only uploads the allowlist after exporting. `start` launches the prepared batch. Use `ssh -o BatchMode=yes -o StrictHostKeyChecking=yes lightning "pwd"` as the pattern for scoped diagnostics.
- `match --pilot` runs the three curriculum checks. Inspect the results and version before `match` runs or resumes the full comparisons, imports them and evaluates offline. `match --status` reads progress. `match --pull` retrieves the current batch. Use the same pilot flag when retrieving pilot results.

Use an authorized batch only. Never transmit private keys, environment files, reference answers, employer metadata or unreviewed personal data. Never disable host verification. Do not change hardware, model, plan, billing or expose ports. Leave the existing Studio test scripts, model and environment intact. Keep a single inference process. Check the final report for incomplete work and actual metrics before claiming success.
