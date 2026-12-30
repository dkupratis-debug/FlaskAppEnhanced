# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- Recorded local walkthrough GIF (`assets/demo.gif`) and reduced-motion poster (`assets/demo-poster.png`) in the README Demo section.

### Fixed

- Restore auto-label and first-time contributor workflows after GitHub began blocking `pull_request_target` by default on public repositories. Same-repo contributor pull requests now use `pull_request`; fork and Dependabot pull requests are labeled and welcomed by a trusted `workflow_run` follow-up that never checks out untrusted pull request code.
- Make pull request write-back prefer the open pull request when a closed historical pull request shares the same head, skip ordinary same-repo runs, exit cleanly when no single open pull request matches, and avoid posting a duplicate first-time welcome on re-run.
- Keep learning progress usable with damaged saved state or unavailable browser storage, and provide manual-copy recovery when clipboard access fails.
- Preserve JSON values and types in `POST /api/echo`, including `false`, `0`, `""`, `[]`, and `null`, instead of replacing falsy values with `{}`.
- Use the client address selected by the configured proxy trust count in request logs. Previously, enabling proxy trust copied the entire `X-Forwarded-For` header into the `remote` field, including values outside the trusted hop count.

### Changed

- `POST /api/echo` now returns JSON errors with HTTP 400 for malformed or empty JSON bodies and HTTP 415 for missing or non-JSON content types. These requests previously returned HTTP 200 with `{"received": {}}`.

## [1.0.1]

### Fixed

- Align the Python package and release tag versions so the release workflow can build and attach the wheel and source distribution. The published `v1.0.0` release had no package assets because its source declared version `0.3.2`.

## [0.3.2] - 2026-03-07

### Fixed
- Corrected Snake keyboard handling to prevent page scrolling on arrow-key input.
- Ensured full-board Snake win states use no-food terminal state semantics.
- Added starting-board validation to prevent out-of-bounds Snake initialization on undersized boards.
- Fixed wiki page markdown EOF formatting to satisfy pre-commit and markdownlint checks.

### Changed
- Updated wiki home links to stable relative paths to avoid flaky link-check failures.`r`n`r`n## [0.3.1] - 2026-03-04

### Added
- Docs quality workflow (`.github/workflows/docs_quality.yml`) to validate documentation structure in CI.
- Weekly learner check-in workflow (`.github/workflows/weekly_checkin_issue.yml`).
- Weekly check-in template (`docs/templates/WEEKLY_CHECKIN_TEMPLATE.md`).
- Docs audit utility (`tools/docs_audit.py`) for required docs, index links, and Markdown fence checks.

### Changed
- Enhanced monthly recap workflow (`.github/workflows/monthly_recap_issue.yml`) with first-time contributor and unique non-bot contributor metrics.
- Expanded training and engagement docs:
  - `docs/TRAINING_OPERATIONS.md`
  - `docs/DISCUSSIONS_GUIDE.md`
  - `docs/ENGAGEMENT_AUTOMATION.md`
  - `docs/INDEX.md`
  - `README.md`
- Updated protection-related documentation to align with live branch rules.
- Made `tools/build_local.ps1` more portable by removing hardcoded user-specific Python paths.

### Fixed
- Corrected Markdown code-fence parsing in `tools/docs_audit.py` to handle nested/variable-length fences without false positives.
- Fixed lint compliance in docs audit script import ordering.

## [0.3.0] - 2026-02-28

### Added
- Local dashboard security guide (`docs/DASHBOARD_SECURITY_GUIDE.md`)
- Labels guide (`docs/LABELS_GUIDE.md`)
- Good first issues backlog (`docs/GOOD_FIRST_ISSUES.md`)
- Starter-task issue template (`.github/ISSUE_TEMPLATE/starter_task.yml`)
- Auto-label workflow and config (`.github/workflows/auto_label.yml`, `.github/labeler.yml`)
- Monthly recap issue workflow (`.github/workflows/monthly_recap_issue.yml`)

### Changed
- Expanded `README.md` with security posture and onboarding links
- Expanded `SUPPORT.md` with best-effort response targets
- Expanded `docs/ENGAGEMENT_AUTOMATION.md` with monthly recap and auto-label details

## [0.2.4] - 2026-02-27

### Added
- New `Interactive Learning Dashboard` section in `README.md` for the `/learn` route
- Screenshot capture guide for the dashboard in `docs/images/LEARN_DASHBOARD_CAPTURE.md`

### Changed
- Updated `docs/FIRST_10_MINUTES.md` to include a direct `/learn` walkthrough step
- Expanded `docs/images/README.md` with `learn-dashboard.png` guidance
- Strengthened `/learn` test assertions in `tests/test_app.py` to verify key UI script markers

## [0.2.3] - 2026-02-26

### Fixed
- Added a release workflow guard to fail if Git tag and `pyproject.toml` version do not match

### Added
- `docs/PR_REVIEW_CHECKLIST.md` for teaching GitHub/code review workflow
- `CODE_OF_CONDUCT.md`
- `SUPPORT.md`

### Changed
- Improved `README.md` with learning path, sharing guidance, and reviewer references

## [0.2.2] - 2026-02-26

### Changed
- Polished `README.md` with badges, GHCR examples, and maintainer workflow guidance
- Documentation-only release tag (note: package assets remained `0.2.1`)

## [0.2.1] - 2026-02-26

### Changed
- Bumped `Flask` from `3.0.2` to `3.1.3` via Dependabot PR #1
- Expanded `README.md` with Docker run instructions and GitHub setup status notes
- Added GHCR package workflow and Docker image support

### Security
- Enabled Dependabot vulnerability alerts and automated security fixes on GitHub
- Added branch protection for `main` (required CI check + PR review)

## [0.2.0] - 2026-02-26

### Added
- GitHub learning documentation (`CONTRIBUTING.md`, `docs/GITHUB_GUIDE.md`)
- GitHub templates (`CODEOWNERS`, issue template, PR template)
- Packaging metadata and package build support via `pyproject.toml`
- `MANIFEST.in` and package data inclusion for templates/static files
- `app.__main__` entrypoint (`python -m app`)

### Changed
- Improved `README.md` with GitHub page anatomy guidance
- Hardened CI workflow permissions (`contents: read`)
- Expanded config defaults for safer production behavior
- Improved tests and pytest import reliability

### Fixed
- Request-ID logging filter crash outside request context during app startup
- Rate limit default parsing for `Flask-Limiter`
