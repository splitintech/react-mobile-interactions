# @splitin/react-mobile-interactions

**Let people swipe between tabs and return through overlays in a predictable order.**

![Project board example with the Activity tab active and a list of recent changes](docs/screenshots/overview.png)

*Example React host using useSwipeableTabs. The project board and styling belong to the demo.*

[Build from source](#development) · [Swipe tabs](#swipe-tabs) · [Overlay history](#overlay-back-layers) · [Edge swipe](#edge-swipe-back) · [Transitions](#route-transition)

## Build a small navigation test

Start with a detail page that has three tabs, a filter sheet and an item dialog. Your application supplies the content, routes and visual design. The hooks coordinate the interactions.

1. Use `useSwipeableTabs` to connect the active tab to your React state. Bind the gesture to the content area and keep visible controls for keyboard and pointer users.
2. Swipe on open space, then interact with an input or embedded control. Confirm that changing a field leaves the current tab alone.
3. Register the dialog and sheet with the same back controller. Press Back while both are visible. Close the top layer first and preserve the route until the overlays are gone.
4. Test the screen edge separately from the middle of the page. If a parent navigator owns back navigation, choose one handler for the gesture.

## Which source should I use?

This repository contains the legacy React web API. The public npm `latest` dist-tag points to `0.1.0`. Pin that exact version to keep using the published legacy package.

```sh
npm install --save-exact @splitin/react-mobile-interactions@0.1.0 framer-motion@12
```

Install matching React and React DOM versions. The package declares peer support for React 18 or 19 and Framer Motion 12.

The corrected standalone source is labeled `0.1.1-legacy.1` in `package.json`. To evaluate this correction, check out the source revision with that version, run `npm ci && npm run build && npm pack`, and install the resulting tarball in your app.

```sh
npm install --save-exact /path/to/splitin-react-mobile-interactions-0.1.1-legacy.1.tgz framer-motion@12
```

[Moggridge](https://github.com/splitintech/moggridge) owns ongoing development under the same package name. Its `1.0.0-beta.2` candidate adds web and native adapters while retaining existing root imports. Start migration with the [Moggridge release guide](https://github.com/splitintech/moggridge/blob/main/docs/release.md). Use its exact tarball until the package owner qualifies and publishes that version on npm's `beta` dist-tag.

## Development

Use Node 24 to reproduce the standalone and packed-consumer checks. Build artifacts live in `dist/`.

```sh
git clone https://github.com/splitintech/react-mobile-interactions.git
cd react-mobile-interactions
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
npx playwright install chromium
npm run test:consumer
```

The browser check installs the local tarball into separate React 18 and 19 consumer directories. Pass `-- 18` or `-- 19` to check one React version. On Linux, use `npx playwright install --with-deps chromium` to install system dependencies. For an existing Chrome installation, use `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:consumer`.

## Swipe Tabs

```tsx
import { useSwipeableTabs } from "@splitin/react-mobile-interactions";

function MobileTabs({ tab, setTab }: { tab: "details" | "activity"; setTab: (tab: "details" | "activity") => void }) {
  const swipe = useSwipeableTabs({
    values: ["details", "activity"],
    activeValue: tab,
    onValueChange: setTab,
  });

  return <section {...swipe.bind}>...</section>;
}
```

Left swipes move forward, right swipes move backward, and interactive controls such as inputs, buttons, media, tablists, maps, iframes, and canvases are ignored by default.

## Overlay Back Layers

```tsx
import {
  MobileBackProvider,
  useMobileBackController,
  useMobileBackLayer,
} from "@splitin/react-mobile-interactions";

function Sheet({ open, close }: { open: boolean; close: () => void }) {
  useMobileBackLayer({
    id: "sheet",
    priority: 20,
    enabled: open,
    onBack: () => {
      close();
      return true;
    },
  });

  return open ? <div role="dialog">...</div> : null;
}

function BackButton() {
  const controller = useMobileBackController();
  return <button onClick={() => controller.triggerBack()}>Back</button>;
}

export function App() {
  return (
    <MobileBackProvider>
      <BackButton />
      <Sheet open close={() => undefined} />
    </MobileBackProvider>
  );
}
```

Layers register by `id`; the highest enabled `priority` wins. If a layer returns `false` from `onBack`, the controller continues to the next enabled layer.

## Edge-Swipe Back

`MobileEdgeBackHandler` is router-agnostic. Wire the back behavior in user-land:

```tsx
import { MobileEdgeBackHandler } from "@splitin/react-mobile-interactions";
import { useNavigate } from "react-router-dom";

function RouterBackGesture() {
  const navigate = useNavigate();

  return (
    <MobileEdgeBackHandler
      onBack={() => navigate(-1)}
      canStart={() => window.history.length > 1}
    />
  );
}
```

The handler listens for left-edge touch swipes, prevents native horizontal scroll when the gesture clearly becomes a back swipe, triggers haptics when available, and calls `onBack` only after a committed right swipe.

## Route Transition

```tsx
import { MobileRouteTransition } from "@splitin/react-mobile-interactions";

export function MobilePage() {
  return (
    <MobileRouteTransition transitionKey="settings" direction="up">
      <main>...</main>
    </MobileRouteTransition>
  );
}
```

The default transition is a bottom sheet-up motion using `nativeSprings.smooth`. Set `active={false}` to render children directly.

## Motion Presets

```tsx
import {
  nativeDialogVariants,
  nativeOverlayVariants,
  nativeSheetVariants,
  nativeSprings,
  shouldAnimate,
} from "@splitin/react-mobile-interactions";
```

`shouldAnimate()` reads `prefers-reduced-motion` at runtime. Components should call it when deciding whether to apply motion-sensitive transforms.

## License

MIT. Free to use in personal, open-source, and commercial applications.
