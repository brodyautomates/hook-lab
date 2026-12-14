# Building Hook Lab

To run the app as a user, use the [quick start](docs/START.md). These instructions are for development.

## Code map

- `hooklab/apify.py` validates handles, obtains prices and reads confirmed actor runs. All provider requests go through this client.
- `hooklab/service.py` controls authenticated operations and one-use quotes. `server.py` is the loopback HTTP boundary.
- `hooklab/store.py` records provider observations and the separate editorial records. `research.py` and `playbook.py` produce the comparisons.
- `hooklab/writing.py`, `lint.py` and `coach.py` implement local review, revision history and optional model calls.
- `studio/src/` contains the React and TypeScript sources. `frame.tsx` handles navigation. `metrics.ts` powers the chart, `field.tsx` renders Breakouts and `overview.tsx` contains the other Content Lab views. Unit tests for the chart and blind comparisons are in `studio/tests`.
- `scripts/build.mjs` bundles code, styling, fonts, the product marks and the static connection preview from `docs/assets/field.jpg` into `hooklab/app.html`. Regenerate it after frontend or preview edits.
- `docs/` is a read-only installation guide and walkthrough. It must never accept a token or open a workspace.

## Run the checks

Use Python 3.9+ for the service, and Node 22+ with npm for frontend development. These checks require no credentials or paid runs.

```sh
python3 -B -m unittest discover -s tests
npm ci
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

Run `node studio/tests/guide.mjs` to check the public guide at desktop and phone sizes. Add `GUIDE_URL=https://brodyautomates.github.io/hook-lab/` to check a deployment. Use `USE_CHROME=1` with the guide test for an installed Chrome with H.264 support.

Use `USE_CHROME=1 npm run test:browser` with installed Chrome instead. On Windows set `$env:USE_CHROME = "1"` in PowerShell before running the command. `npm run dev` watches frontend changes. Restart the Python process after a new build to serve it. `npm run format` formats the TypeScript and guide sources. To regenerate the project artwork, use `npm run brand` after installing Playwright Chromium.

## Package a release

```sh
python3 -B scripts/package.py
python3 -B out/hooklab.pyz doctor
```

The packaging script uses an explicit file list. The ZIP includes launchers, app code, project skills and text guides. The smaller Python archive has the runtime alone with its notices. Compare the downloaded files against `SHA256SUMS.txt`. Extract the ZIP into a path with spaces and test the launchers. Check that no recordings, credentials, personal paths, generated research or user databases were packaged.

## Review expectations

Keep Apify verification and run ownership checks in place. Test malformed rows, missing data, empty workspaces and cost controls. Avoid turning missing metrics into zeroes. Never mix private first-party figures with provider counts. Keep example material fictional or explicitly cleared for redistribution. Report bugs using the smallest reproduction you can supply without personal data.
