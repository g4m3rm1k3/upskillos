// The frame around every page. It composes; the rules live elsewhere:
//   routeLayout.ts        how a page is laid out, from its address
//   toolWindowState.ts    which windows are open and how requests change that
//   useToolWindows.ts     those rules wired to React and to the app's window events
//   useDesktopBackground  the home screen's background choice and menu
//   TopBar, ToolWindows, DesktopBackground   drawing only
import { lazy, Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import GrapherContext from "../../context/GrapherContext.jsx";
import { useGlobalTheme } from "../../context/ThemeContext.jsx";
import { useIsMobile } from "../../hooks/useIsMobile.js";
import TopBar from "./TopBar.jsx";
import HintLayer from "../ui/HintLayer.jsx";
import DesktopBackground from "./DesktopBackground.jsx";
import { ImmersiveToolWindows, ShellToolWindows } from "./ToolWindows.jsx";
import { routeLayout } from "./routeLayout";
import { useToolWindows } from "./useToolWindows";
import { useDesktopBackground } from "./useDesktopBackground";

const MobileHomePage = lazy(() => import("./MobileHomePage.jsx"));
const HomePage = lazy(() => import("../../pages/HomePage.jsx"));

export const meta = {
  title: 'App Shell',
  description: 'Wraps every page with the top bar, sidebar, tools, background graph, and all global overlays. Pages only render content — the shell owns all layout.',
  concept: 'Layout Composition',
  conceptDetail: 'Separating shared chrome (nav, modals, overlays) from page content means pages stay focused. The shell can change structure without touching any page component.',
}

// First-visit onboarding is hosted by Delta (the AI tutor) — see TourContext/TourSpotlight,
// mounted in App.jsx — so it can point at the real Taskbar/nav buttons it describes.

export default function AppShell({ children }) {
  const location = useLocation();
  const isMobile = useIsMobile();
  const layout = routeLayout(location.pathname, isMobile);
  const { state, dispatch, grapherContext } = useToolWindows(isMobile, location.key);
  const desktop = useDesktopBackground();
  const { isDarkGlobal: dark } = useGlobalTheme();

  // A new page starts at its top. The browser keeps the window's scroll across a hash change, so
  // without this a course opened from halfway down the homepage opened halfway down the course.
  // Pages that scroll inside the shell (blog, calendar) scroll a container instead of the window.
  // On Back and Forward (POP) the window is left alone: the browser puts the earlier page where the
  // learner left it. It can't do that for a container, so that one always starts at the top.
  const navigationType = useNavigationType();
  const contentScrollRef = useRef(null);
  useEffect(() => {
    if (layout.scrollsInside) contentScrollRef.current?.scrollTo({ top: 0 });
    else if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore dev mode across page refreshes.
  useEffect(() => {
    if (localStorage.getItem("oc-dev-mode")) document.documentElement.classList.add("dev-mode");
  }, []);

  const content = children ?? <Outlet />;

  if (layout.immersive) {
    return (
      <GrapherContext.Provider value={grapherContext}>
        <div className={layout.immersiveClassName}>
          <div className="h-screen w-full overflow-hidden">{content}</div>
          <Suspense fallback={null}>
            <ImmersiveToolWindows state={state} dispatch={dispatch} isMobile={isMobile} />
          </Suspense>
        </div>
      </GrapherContext.Provider>
    );
  }

  const onDesktop = layout.isDesktop && !isMobile;
  const { scratchSnap, scratchSnapWidth } = state;
  const anyGrapherOpen = state.open.grapher2d || state.open.grapher3d || state.open.grapherJsx;

  return (
    <GrapherContext.Provider value={grapherContext}>
      <div className={`min-h-screen transition-colors duration-500 relative ${layout.isLesson ? "bg-white dark:bg-slate-950" : ""}`}>
        {onDesktop && <DesktopBackground desktop={desktop} dark={dark} />}
        <TopBar />
        <HintLayer />

        {/* Behind an open grapher: on narrow screens a click outside closes the graphers and terminal. */}
        {anyGrapherOpen && (
          <div
            className="fixed inset-0 z-[45] bg-black/30 backdrop-blur-sm lg:backdrop-blur-none lg:bg-transparent"
            onClick={() => { if (window.innerWidth < 1024) dispatch({ type: "closeGraphersAndTerminal" }); }}
          />
        )}

        <main
          className={layout.mainClassName}
          style={{
            paddingRight: scratchSnap === "right" ? `${scratchSnapWidth}px` : undefined,
            ...(scratchSnap === "left" ? { paddingLeft: `${12 + scratchSnapWidth}px` } : {}),
          }}
        >
          <div
            ref={layout.scrollsInside ? contentScrollRef : undefined}
            className={layout.contentClassName}
            onContextMenu={onDesktop ? (e) => { e.preventDefault(); desktop.openMenu(e.clientX, e.clientY); } : undefined}
          >
            {layout.isDesktop && isMobile
              ? <Suspense fallback={null}><MobileHomePage /></Suspense>
              : onDesktop && desktop.mode === "home"
                ? <Suspense fallback={null}><HomePage /></Suspense>
                : content}
          </div>
        </main>

        <Suspense fallback={null}>
          <ShellToolWindows state={state} dispatch={dispatch} isMobile={isMobile} />
        </Suspense>
      </div>
    </GrapherContext.Provider>
  );
}
