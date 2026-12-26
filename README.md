# FlaskAppEnhanced

Personal portfolio project showing support engineering, QA, tooling, and automation: a small Flask service with health checks, request logs, safe defaults, tests, and GitHub Actions.

[![CI](https://github.com/dkupratis-debug/FlaskAppEnhanced/actions/workflows/ci.yml/badge.svg)](https://github.com/dkupratis-debug/FlaskAppEnhanced/actions/workflows/ci.yml)

## Features

- `GET /` is the home page. `GET /learn`, `GET /learn-lab`, and `GET /launch` are learning pages. Progress stays in the browser under the `localStorage` keys `flaskappenhanced-learning-progress` and `flaskappenhanced-learn-lab-progress`. There is no database.
- `GET /health` returns JSON `{"status": "ok"}` and is exempt from rate limits.
- `GET /submit` shows a name form with a CSRF token. A browser post redirects back to the form and shows `Thanks, {name}.` A blank name becomes `anonymous`. Clients that do not prefer HTML, including default `curl` (`Accept: */*`), get JSON `{"message": "Thanks, {name}."}` instead. A missing or invalid CSRF token returns HTTP 400.
- `POST /api/echo` is exempt from CSRF, limited to 30 requests per minute, and returns the JSON body as `{"received": ...}`. It preserves all JSON values, including `false`, `0`, `""`, `[]`, and `null`. Send `Content-Type: application/json` (or an `application/*+json` media type). Malformed or empty JSON bodies return a JSON error with HTTP 400; missing or non-JSON content types return a JSON error with HTTP 415.
- Default rate limits are 200 per day and 50 per hour, with `X-RateLimit-*` headers. Storage defaults to `memory://`.
- Responses set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Content-Security-Policy` (default `default-src 'self'`). Each response also sets `X-Request-Id` from the incoming header, or a new UUID. Access logs are one JSON object per request, with method, path, status, duration, and remote address. With `TRUST_PROXY_COUNT` at 0, a client-supplied `X-Forwarded-For` is not copied into the log.
- When `FLASK_ENV=production`, startup raises `RuntimeError` if `SECRET_KEY` is empty or uses either bundled placeholder.

## Screenshot

Home page from the local development server (`python app.py` at `http://127.0.0.1:5000`):

![Home page](docs/screenshots/home.png)

## Demo

Recorded walkthrough of the local development server (`python app.py` at `http://127.0.0.1:5000`). The loop shows the home page, `/health` JSON, learning dashboard checklist and track switch, interactive lab steps, sample form submission (`Thanks, Ada.`), and launchpad.

![Animated walkthrough of FlaskAppEnhanced: home page, health JSON, learning dashboard, interactive lab, submit form, and launchpad](assets/demo.gif)

Static poster of the same local home page, for reduced-motion viewing:

![Static poster of the FlaskAppEnhanced home page from the local development server](assets/demo-poster.png)

## Setup

Python 3.10 or newer. These commands were run with Python 3.12.3.

```bash
python3 -m venv venv
source venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

The development server listens on `http://127.0.0.1:5000` with debug mode on, because `DevelopmentConfig` sets `DEBUG`. It is the Werkzeug development server, not a production deployment.

```bash
curl -sS http://127.0.0.1:5000/health
```

That request returned HTTP 200 and JSON `{"status": "ok"}`. With debug mode on, Flask pretty-prints the body.

Copy `.env.example` to `.env` only when you want local overrides. `app.py` loads `.env` when python-dotenv imports. Loading the example file sets `FLASK_ENV=development` and `SECRET_KEY` to the placeholder `change-me`. `.env` is gitignored. Do not commit it.

| Variable | Default | Role |
| --- | --- | --- |
| `FLASK_ENV` | `development` | `production` selects production settings |
| `SECRET_KEY` | `dev-not-secret` | Production requires a key other than `dev-not-secret` or `change-me` |
| `RATELIMIT_DEFAULT` | `200 per day;50 per hour` | Flask-Limiter defaults |
| `RATELIMIT_STORAGE_URI` | `memory://` | Limiter storage. Production logs a warning to use Redis while this stays in memory |
| `TRUST_PROXY_COUNT` | `0` | Number of trusted proxy hops. ProxyFix selects the client address used in request logs; 0 ignores forwarded headers. Set this only for the proxy chain you control |
| `CONTENT_SECURITY_POLICY` | `default-src 'self'` | CSP response header |
| `LOG_FILE` | unset | Rotating file log. Otherwise logs go to stderr |

ProxyFix trusts the configured number of forwarded values; it does not authenticate the proxy. Enable it only behind a known proxy chain that sets these headers, and prevent clients from bypassing that chain to reach the app directly. This app applies `TRUST_PROXY_COUNT` to forwarded address, scheme, and host headers.

For a local production-mode run on Linux or macOS, generate a key and start Gunicorn:

```bash
export FLASK_ENV=production
export SECRET_KEY="$(python -c 'import secrets; print(secrets.token_hex(32))')"
export GUNICORN_BIND=127.0.0.1:8000
gunicorn -c gunicorn.conf.py wsgi:app
```

For a deployment, set a persistent random key in the deployment environment. Keep it out of Git. Production rejects blank keys and both bundled placeholders. `gunicorn.conf.py` uses `0.0.0.0:8000`, 2 workers, and 2 threads when the `GUNICORN_*` variables are unset. With `memory://` storage, each worker logs a warning to use Redis so limits stay accurate across processes.

`make test` and `make lint` passed. They call the venv Python directly. `make prod` sets `FLASK_ENV=production` and does not set `SECRET_KEY`. `tasks.ps1` has `install`, `dev`, `test`, `lint`, `run`, and `prod` for PowerShell. It was not run here. Its `prod` task has the same `SECRET_KEY` gap.

## Tests

Install the dev requirements, then run the same checks as the CI test job:

```bash
python -m pip install -r requirements-dev.txt
pytest
ruff check .
```

Flask test-client coverage lives in [`tests/test_app.py`](tests/test_app.py) and [`tests/test_json_echo.py`](tests/test_json_echo.py). It includes JSON types, malformed requests, size limits, and rate-limit exhaustion (the next request after 30 allowed echoes returns 429). `pyproject.toml` adds `-q` and disables the pytest cache provider.

The learning pages have separate DOM regressions in [`tests/browser/learning.test.mjs`](tests/browser/learning.test.mjs). With Node 22.13 or later, run `npm ci --ignore-scripts` and `npm test`; CI runs these in its learning-pages job. Node and jsdom are development-only and add no production build step. The suite executes the actual page scripts with simulated storage and clipboard failures; it does not replace a visual browser check.

Learning progress remains usable within the current page when browser storage is blocked. The page says when a change was saved or is held only until reload. Damaged saved shapes are ignored, while valid existing progress keeps its format. If a lab copy button cannot use the clipboard, it selects the exact text in a labeled field for manual copying; commands omit the display-only `$` prompt.

The docs audit from `.github/workflows/docs_quality.yml` also passed:

```bash
python tools/docs_audit.py
```

## Tech stack

- Python `>=3.10` (`pyproject.toml`). The CI test job uses Python 3.11. The docs audit workflow uses Python 3.12. The commands above were run with Python 3.12.3.
- Runtime (`requirements.txt`): Flask 3.1.3, Flask-WTF 1.2.1, Flask-Limiter 3.8.0, gunicorn 22.0.0, python-dotenv 1.2.2.
- Development (`requirements-dev.txt`): pytest 9.0.3, ruff 0.9.6, build 1.2.2.post1, pre-commit 3.8.0.
- Jinja templates and one stylesheet, `app/static/styles.css`.
- [`pyproject.toml`](pyproject.toml) defines the Python package version and the `flaskappenhanced` console script. `app/__main__.py` calls `app.run()`.
- `Dockerfile` uses `python:3.11-slim`, sets `FLASK_ENV=production`, and starts gunicorn on port 8000. The image was not run here. The same production secret check applies, so the container needs a non-default `SECRET_KEY`. This repo does not record a live demo URL. `render.yaml` is a Render blueprint only.

## Project layout

```text
app/                  Flask package: factory, routes, templates, static CSS and JS
app/ratelimit.py      Rate-limit storage URI and the production memory warning
tests/test_app.py     Pytest suite
config.py             Development and production settings
app.py                Development entry point (loads .env, then app.run())
wsgi.py               Gunicorn entry point
gunicorn.conf.py      Bind, workers, threads, timeout
Dockerfile            Container image that starts gunicorn
render.yaml           Render blueprint
requirements.txt      Runtime dependencies
requirements-dev.txt  Test and lint dependencies
pyproject.toml        Package metadata, pytest, and ruff settings
Makefile              install, dev, test, lint, run, and prod
tasks.ps1             PowerShell tasks for those same targets
tools/docs_audit.py   Checks required docs, index links, and fenced code blocks
tools/dashboard/      Local GitHub metrics UI (see its README)
.github/workflows/    CI and other GitHub Actions workflows
docs/                 Contributor guides and troubleshooting notes (docs/INDEX.md)
assets/               Recorded demo GIF and reduced-motion poster
```

CI (`.github/workflows/ci.yml`) runs on every push and pull request: `ruff check .` and `pytest` on Python 3.11, pre-commit, markdownlint, yamllint, and a Markdown link check.

## License

MIT. Copyright (c) 2026 David Kupratis. See [LICENSE](LICENSE).
