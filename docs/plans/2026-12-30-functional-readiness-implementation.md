# react-mobile-interactions implementation and acceptance plan

30 December 2026 · Implemented 1 January 2027 · [Functional readiness audit](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/docs/audits/2026-12-30-functional-readiness.md) · [Planning baseline](https://github.com/splitintech/react-mobile-interactions/commit/564846315b29278bf1b7cba9131ebcae2cb5e7f4).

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

## Implementation record

| Step | Evidence |
| --- | --- |
| 1. Standalone reproduction | A clean clone at `1b3cb67b97c20322051ee61b4c39174491fb5c30` had no parent TypeScript config. Vitest failed in all six suites before collecting tests. tsup wrote ESM, CommonJS and declarations and reported the missing base. The registry's `0.1.0` artifact contained all four executable and declaration entries and declared the same React 18 or 19 and Framer Motion 12 peer ranges. |
| 2. Self-contained configuration | The checked-in TypeScript settings preserve automatic JSX and the bundler resolver. tsup keeps its previous Node 16 build target. All six suites pass, including the physical-contact regression, for 23 tests total. A clean `tsc --noEmit` and CI would fail on an unresolved parent config. The package's root export selects `.d.ts` for ESM and `.d.cts` for CommonJS. Node's ESM entry re-exports the CommonJS implementation so mixed-format server rendering shares the same provider context. Vite still consumes the browser ESM bundle. |
| 3. Packed browser consumer | The check installs the tarball in new React 18.3.1 and React 19.3.1 apps, typechecks both entry formats, loads both Node runtime formats, verifies shared back context in both import directions, and serves a Vite 6.4.6 production build. It uses Chromium touch input and real keyboard events for tabs and back through two overlays to browser history. Chrome initially reported that React's passive touch listener could not cancel scroll. The gesture now cancels horizontal motion in a native non-passive listener and commits each physical contact once. The fixtures use `skipLibCheck` for dependency declarations because Framer Motion 12.43.0 declares conflicting `MotionStyle.pathLength` types with the tested React 18 type stack. Consumer imports and usage still receive strict checking. |
| 4. Release decision | Retain the existing public `0.1.0` for legacy installs. The standalone correction is a source-only tarball labeled `0.1.1-legacy.1`. Its manifest blocks `npm publish`. [Moggridge](https://github.com/splitintech/moggridge) owns ongoing maintenance for the shared package, with `1.0.0-beta.2` as the qualified-source migration target when its release gates pass. |

## Verification

```sh
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
npx playwright install chromium
npm run test:consumer
```

The [Functional readiness workflow](../../.github/workflows/functional-readiness.yml) runs the standalone checks and separate Chromium jobs for React 18 and 19 on GitHub. Local acceptance used Node 24.13.0 and Chrome 159.0.8154.113. The tarball filename is `splitin-react-mobile-interactions-0.1.1-legacy.1.tgz`.

## Recovery and handoff

Pin `@splitin/react-mobile-interactions@0.1.0` to restore the previous published artifact. Restore the consumer lockfile alongside its package manifest. `0.1.0` was the npm `latest` version on 1 January 2027, and the exact `1.0.0-beta.2` registry query returned HTTP 404.

Moggridge's owner must complete qualification and trusted-publisher setup, approve the signed tag, publish to npm's `beta` dist-tag, and verify a fresh install of the exact beta. The maintainers can advance `latest` through the separate stable-release decision after the required rollout and device checks. [Moggridge release and rollback procedure](https://github.com/splitintech/moggridge/blob/main/docs/release.md).

## Source and test references

- [tsconfig.json](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tsconfig.json)
- [src/index.ts](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/src/index.ts)
- [tests/MobileEdgeBackHandler.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/MobileEdgeBackHandler.test.tsx)
- [tests/MobileRouteTransition.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/MobileRouteTransition.test.tsx)
- [tests/useSwipeableTabs.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/564846315b29278bf1b7cba9131ebcae2cb5e7f4/tests/useSwipeableTabs.test.tsx)
