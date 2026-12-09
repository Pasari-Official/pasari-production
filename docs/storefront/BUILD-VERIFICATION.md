# PASARI Build Verification — Baseline v6.1

## Verified in this workspace

- Node.js runtime: v22.16.0 (satisfies `engines.node >=20.9.0`).
- `package.json` parses successfully.
- `node --check scripts/staging-smoke.mjs` passes.
- TypeScript/TSX syntax transpilation: 32 files, zero syntax diagnostics (syntax-only check; not a semantic typecheck).
- `npm run test:flow`: 8/8 tests pass.
- `node --experimental-strip-types --test tests/*.test.mjs`: 8/8 tests pass.

## Blocked / not verified

- `npm install --no-audit --no-fund` did not complete. The environment could not resolve `registry.npmjs.org` (`curl: Could not resolve host`). No `node_modules` or `package-lock.json` was produced.
- `npm run lint` was not run because ESLint dependencies are unavailable.
- `npm run typecheck` was attempted with global TypeScript but cannot resolve Next.js, React, or Lucide type packages; resulting missing-module/JSX errors are environmental and do not constitute a clean typecheck.
- `npm run build` was not run because Next.js dependencies are unavailable.
- No staging URL or deployment credentials were supplied/connected, so HTTP staging smoke tests, browser QA, and Lighthouse were not executed.

## Next required verification

From CI or a machine with npm registry access, run `npm install`, commit `package-lock.json`, then run `npm ci && npm run lint && npm run typecheck && npm run test:flow && npm run build`. Deploy that exact successful commit to a HTTPS staging origin, set `STAGING_URL`, run `npm run test:staging`, and complete `STAGING-TEST-PLAN.md` before approving release.
