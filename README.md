# DRT Capex Dashboard (Phase 1, local-only)

Open `index.html` directly, or serve it on localhost:

    python3 -m http.server 8080   # then open http://localhost:8080/

- Demo: open `index.html?demo` (or `http://localhost:8080/?demo`) to see fake sample data instantly.
- Source of truth: `PRD-capex-dashboard.md` (v0.1). Data lives in the browser only (localStorage).
- `samples/` holds FAKE workbooks for testing. Never commit real figures; keep the repo private.
- Rebuild after editing the template: `node tools/build.mjs <@fontsource/prompt/files dir>`
- Regenerate samples: `python3 tools/make_samples.py`
- Tests: `node tests/run.mjs` (needs Playwright)
