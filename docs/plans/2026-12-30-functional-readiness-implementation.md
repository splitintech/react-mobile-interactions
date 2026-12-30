# react-mobile-interactions implementation and acceptance plan

30 December 2026 · Proposed work · [Functional readiness audit](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/docs/audits/2026-12-30-functional-readiness.md) · [Planning baseline](https://github.com/splitintech/react-mobile-interactions/commit/564846315b29278bf1b7cba9131ebcae2cb5e7f4).

**Starting point.** Standalone test execution is blocked. The package build passed.

**Accountable roles.** The standalone package maintainer owns the configuration fix and version policy. A consumer maintainer verifies integration.

**Prepare before starting.** Use a fresh clone outside a monorepo and a separate minimal React application. Capture the package version already served by npm and the supported React/Vite versions.

## Remaining audit items

| Audited workflow | Open work recorded in the audit | Steps |
| --- | --- | --- |
| Load the package | A successful bundler run alone does not exercise the input and navigation contracts. | 2, 3, 4 |
| Test from a fresh clone | Supply a standalone base configuration and rerun the six suites from a clean external directory. | 1, 2, 3 |

The public version queries returned [@splitin/react-mobile-interactions@0.1.0](https://registry.npmjs.org/@splitin%2Freact-mobile-interactions/0.1.0) (HTTP 200). The release steps below use those results as the starting point.

## Implementation sequence

### 1. Reproduce the standalone failure

Install only from the package checkout and run Vitest. Confirm the six suites stop while resolving the parent TypeScript config. Compare tsconfig, bundler settings, peer dependencies and emitted declarations with the published package.

**Acceptance.** The reproduction directory has no parent tsconfig, and the failure and successful bundle build match the audit.

### 2. Make configuration self-contained

Replace the missing parent extension with a checked-in local base or explicit compiler settings. Preserve the JSX, module resolution and declaration behavior required by existing consumers. Keep both the browser build and test transform on supported settings.

**Acceptance.** All six suites collect and pass in the independent clone, package build succeeds, and a regression check would fail if the parent path were reintroduced.

### 3. Test a packed consumer

Install the candidate tarball in a fresh React app. Mount swipeable tabs, route transitions and nested overlays, and exercise the order of back handling, keyboard navigation and touch gestures.

**Acceptance.** The demo imports through public exports, consumes the type declarations, and closes the topmost overlay before navigating the route.

### 4. Decide legacy support and publish the correction

Compare this package’s version and namespace with Moggridge’s later beta. Document which line receives maintenance, where migration starts and the exact version a consumer should request. Publish or label the corrected standalone source according to that decision.

**Acceptance.** A clean consumer using the advertised version passes the acceptance scenario. The release decision and migration note prevent a legacy update from replacing an unintended distribution tag.

## Verification

- Run all six standalone suites from the external checkout. `npm test`.
- Build the web package and declarations. `npm run build`.
- Check the files destined for a consumer. `npm pack --dry-run`.

## Recovery and handoff

Retain compatibility with existing public imports and the working registry version. If the patch changes gesture semantics, restore the last compatible artifact and keep the configuration fix isolated for retesting.

## Source and test references

- [tsconfig.json](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tsconfig.json)
- [src/index.ts](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/src/index.ts)
- [tests/MobileEdgeBackHandler.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/MobileEdgeBackHandler.test.tsx)
- [tests/MobileRouteTransition.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/MobileRouteTransition.test.tsx)
- [tests/useSwipeableTabs.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/useSwipeableTabs.test.tsx)
