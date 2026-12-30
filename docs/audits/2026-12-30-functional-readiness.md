# react-mobile-interactions functional readiness audit

30 December 2026 · Reviewed `main` at [914616f265](https://github.com/splitintech/react-mobile-interactions/commit/914616f2654c299e27b7629fb08064e354c1612c).

**Standalone test execution is blocked. The package build passed.**

This earlier React web library exposes swipeable tabs, edge-back handling, gesture intent, route transitions and overlay-back state. All of these run inside the consumer application.

## User workflows and backend coverage

| Workflow | Evidence at this revision | Remaining boundary |
| --- | --- | --- |
| Load the package | The standalone package build completed. The exports and six checked-in suites cover the intended web primitives. | A successful bundler run alone does not exercise the input and navigation contracts. |
| Test from a fresh clone | All six Vitest suites failed during collection. The committed `tsconfig.json` extends `../../tsconfig.json`, which is absent from an independent checkout. | Supply a standalone base configuration and rerun the six suites from a clean external directory. |

## Verification record

| Check | Entry point | Observed result |
| --- | --- | --- |
| build | `npm run build` | Passed |
| tests | `npm test` | Failed · no tests |

GitHub returned no check rollup for this commit. Local results above describe only the listed checks.

## Distribution and hosted evidence

GitHub listed no published release for this repository at the time of review. The source revision is identified above.

| Exact package checked | Registry response |
| --- | --- |
| [@splitin/react-mobile-interactions@0.1.0](https://registry.npmjs.org/@splitin%2Freact-mobile-interactions/0.1.0) | HTTP 200 · version record served |

The [public engineering page](https://www.splitin.net/engineering/open-internal-tools/react-mobile-interactions) returned HTTP 200 with Vercel’s `react-request-ssr` response header and a heading in the original HTML. This checks the product page. The workflow results above describe the executable itself.

## Acceptance still open

Resolve the missing TypeScript base and verify a clean consumer install. Clarify this version’s support relationship with the later Moggridge package.

## Reviewed source

- [tsconfig.json](https://github.com/splitintech/react-mobile-interactions/blob/914616f2654c299e27b7629fb08064e354c1612c/tsconfig.json)
- [src/index.ts](https://github.com/splitintech/react-mobile-interactions/blob/914616f2654c299e27b7629fb08064e354c1612c/src/index.ts)
- [tests/MobileEdgeBackHandler.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/914616f2654c299e27b7629fb08064e354c1612c/tests/MobileEdgeBackHandler.test.tsx)
- [tests/MobileRouteTransition.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/914616f2654c299e27b7629fb08064e354c1612c/tests/MobileRouteTransition.test.tsx)
- [tests/useSwipeableTabs.test.tsx](https://github.com/splitintech/react-mobile-interactions/blob/914616f2654c299e27b7629fb08064e354c1612c/tests/useSwipeableTabs.test.tsx)
