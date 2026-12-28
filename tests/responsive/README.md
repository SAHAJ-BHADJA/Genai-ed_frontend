# Responsive screen checks

Scope: landing, educator/student sign-in and signup, institution access-code
screens, both dashboards and the complete Multi-Model LLM UI.

The tests run against an isolated local build. Auth, database, tutorial content
and AI streams use browser fixtures. Unexpected network requests are blocked.
This validates layout and client interactions; it does not qualify real OAuth,
provider output, database permissions or production capacity.

Start the isolated server in one terminal, without editing any `.env` file:

```bash
env NEXT_PUBLIC_APP_ENV=test \
  NEXT_PUBLIC_SUPABASE_URL=https://responsive.invalid \
  NEXT_PUBLIC_SUPABASE_ANON_KEY=responsive-layout-public-key \
  NEXT_PUBLIC_BACKEND_BASE_LOCAL=http://127.0.0.1:18080 \
  NEXT_PUBLIC_BACKEND_BASE_REMOTE=https://responsive.invalid \
  npm run dev -- --hostname 127.0.0.1 --port 3032
```

With the existing `backend/platform-qa` Playwright installation:

```bash
npm run test:responsive -- --browser chromium
npm run test:responsive -- --browser webkit --quick
npm run test:responsive -- --browser firefox --quick
```

Alternatively, set `RESPONSIVE_PLAYWRIGHT_MODULE` to an installed Playwright module.
CI installs pinned Playwright 1.65.0 into a temporary directory, builds the app and
runs all three engines without cross-repository credentials or real service keys.

The full run covers 320, 390, 640, 768, 844 landscape, 1024, 1280, 1440, 1920 and
2560px widths. Quick runs cover 390px and 1440px. Each checks content/control
bounds, navigation, forms, access-code redirect, populated/empty dashboards,
history/search, 1–3 model selection, long Markdown/code/table output, expanded
dialogs/focus, single/multiple judges, synthesis, new chat and deletion.

Results, screenshots and request paths are written to ignored
`.responsive-results/<timestamp>-<browser>/REPORT.md` and `results.json`.
Page errors fail the check even if layout and interactions complete.

December 28 verification: Chromium 106/106 and WebKit 34/34 passed. All 34 Firefox
cases completed layout/interaction assertions, but fail the pageerror policy
because the installed Supabase SDK reports background Navigator LockManager
contention. The error was also reproduced with the unmodified SDK alone, without
application UI code. It remains flagged; no auth locking or session protections
were changed to make the tests pass. Physical-device keyboards and real-provider
flows still require separate acceptance checks.
