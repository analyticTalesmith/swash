# Security

## Reporting a problem

Please report security issues privately through GitHub's **Report a vulnerability** button on this
repository, not in a public issue.

## What this repository never contains

- Secrets of any kind: keys, tokens, client secrets, passwords. Runtime secrets live in Secret Manager.
- Terraform state (`*.tfstate`), plans, or real variable files (`*.tfvars`, `backend.hcl`).
- The approved-user list, billing account IDs, or the name of the state bucket.

If a secret is ever pushed, treat it as leaked even if the commit is removed: revoke it, replace it, then
clean the history.

## Controls in place

| Control                                                                 | Where                                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Secret scan before every commit                                         | `.githooks/pre-commit` (secretlint), enabled by `npm run setup`                      |
| Secret scan in CI                                                       | `npm run secrets` inside `npm run check`                                             |
| GitHub secret scanning with push protection                             | Repository settings (turn on when the repo is created)                               |
| Actions pinned to commit SHAs                                           | `tools/check-pinned-actions.mjs`, run in CI                                          |
| Workflows refuse risky triggers, pasted event values, broad tokens      | `tools/lint-workflows.mjs`, run in CI                                                |
| Whole history scanned for secrets and private terms before going public | `npm run scan:history`, on demand                                                    |
| No `pull_request_target`; read-only token by default                    | `.github/workflows/ci.yml`                                                           |
| Keyless deploys, pinned to this repository's `main` branch              | `infra/terraform/ci_identity.tf` (Workload Identity Federation)                      |
| Least-privilege deploy identity                                         | push images, deploy one service, act as its runtime identity                         |
| Fail-closed auth                                                        | Every route but `/healthz` refuses requests until token verification is configured   |
| Tenant from the verified token only, never from tool arguments          | `apps/api/src/auth.ts`                                                               |
| No contents, prompts or tokens in logs                                  | Field allowlist in `apps/api/src/trace.ts`, with a test                              |
| Request size limit (64 KiB)                                             | `apps/api/src/app.ts`                                                                |
| Spend ceiling                                                           | Cloud Run max instances, a budget with alerts, and a spend-cap handler (in progress) |
| Dependency updates                                                      | Made with each release; npm versions are locked in `package-lock.json`               |

## Why the infrastructure code is public

The Terraform here describes resources, not credentials. Everything that would help an attacker (project
IDs, the state bucket, billing IDs, the allowlist) is supplied from private files or CI variables at plan
time. Access is enforced by identity (OAuth for users, Workload Identity Federation for CI), not by keeping
the configuration secret.
