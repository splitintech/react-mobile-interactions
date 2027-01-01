import { useEffect, useState, version, type KeyboardEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  MobileBackProvider,
  MobileEdgeBackHandler,
  MobileRouteTransition,
  useMobileBackController,
  useMobileBackLayer,
  useSwipeableTabs,
} from "@splitin/react-mobile-interactions";

const tabs = ["Overview", "Details", "History"] as const;
type Tab = (typeof tabs)[number];

function ProjectTabs() {
  const [selected, setSelected] = useState<Tab>("Overview");
  const [swipeCount, setSwipeCount] = useState(0);
  const [preventedMoves, setPreventedMoves] = useState(0);
  const swipe = useSwipeableTabs({
    values: tabs,
    activeValue: selected,
    hapticPattern: false,
    onValueChange(tab) {
      setSelected(tab);
      setSwipeCount((count) => count + 1);
    },
  });

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const offset = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + offset + tabs.length) % tabs.length;
    setSelected(tabs[next]);
    document.getElementById(`tab-${next}`)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label="Project tabs">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            id={`tab-${index}`}
            type="button"
            role="tab"
            aria-selected={selected === tab}
            aria-controls="project-panel"
            tabIndex={selected === tab ? 0 : -1}
            onClick={() => setSelected(tab)}
            onKeyDown={(event) => moveTab(event, index)}
          >
            {tab}
          </button>
        ))}
      </div>
      <section
        {...swipe.bind}
        onTouchMove={(event) => {
          swipe.bind.onTouchMove(event);
          if (event.nativeEvent.defaultPrevented) {
            setPreventedMoves((count) => count + 1);
          }
        }}
        id="project-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tabs.indexOf(selected)}`}
        style={{ minHeight: 150, padding: 16, touchAction: "pan-y" }}
      >
        <p>{selected} panel</p>
        <label>Filter items <input /></label>
      </section>
      <output aria-label="Tab swipe count">{swipeCount}</output>
      <output aria-label="Cancelled horizontal movement">{preventedMoves}</output>
    </>
  );
}

function ProjectApp() {
  const [route, setRoute] = useState(location.pathname);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const controller = useMobileBackController();
  const inProject = route === "/project";

  useEffect(() => {
    const onPopState = () => setRoute(location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useMobileBackLayer({
    id: "route",
    enabled: inProject,
    onBack: () => history.back(),
  });
  useMobileBackLayer({
    id: "filters",
    priority: 10,
    enabled: sheetOpen,
    onBack: () => setSheetOpen(false),
  });
  useMobileBackLayer({
    id: "item",
    priority: 20,
    enabled: dialogOpen,
    onBack: () => setDialogOpen(false),
  });

  function openProject() {
    history.pushState(null, "", "/project");
    setRoute(location.pathname);
  }

  return (
    <main
      style={{ minHeight: "95vh", touchAction: "pan-y" }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && controller.triggerBack()) {
          event.preventDefault();
        }
      }}
    >
      <MobileEdgeBackHandler onBack={controller.triggerBack} hapticPattern={0} />
      <div data-testid="edge" style={{ height: 32 }} />
      <div style={{ marginInline: 36 }}>
        <MobileRouteTransition direction="left" transitionKey={route} testId="route-transition">
          {inProject ? (
            <>
              <h1>Project detail</h1>
              <ProjectTabs />
              <button type="button" onClick={() => setSheetOpen(true)}>Open filters</button>
              {sheetOpen && (
                <section role="dialog" aria-label="Project filters">
                  <button type="button" onClick={() => setDialogOpen(true)}>Open item</button>
                  {dialogOpen && (
                    <section role="dialog" aria-label="Item detail">
                      <button type="button">Item action</button>
                    </section>
                  )}
                </section>
              )}
            </>
          ) : (
            <>
              <h1>Projects</h1>
              <button type="button" onClick={openProject}>Open project</button>
            </>
          )}
        </MobileRouteTransition>
        <output aria-label="React version">{version}</output>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <MobileBackProvider>
    <ProjectApp />
  </MobileBackProvider>,
);
