// The fixed bar across the top of every page that is not full-window: logo and
// sign-in, Home and Blog, tool shortcuts, theme, references, help and the clock.
import { Link, useLocation } from "react-router-dom";
import { Download, PlayCircle } from "lucide-react";
import { askForDesktopApp, onDesktopApp } from "../desktop-app/desktopApp.js";
import NewVersionButton from "../desktop-app/NewVersionButton.jsx";
import AuthButton from "../ui/AuthButton.jsx";
import CubeIconButton from "../ui/CubeIconButton.jsx";
import LogoCube from "../ui/LogoCube.jsx";
import ThemePicker from "../ui/ThemePicker.jsx";
import ReferencesMenu from "../ui/ReferencesMenu.jsx";
import FullscreenButton from "../desktop/FullscreenButton.jsx";
import NavClock from "../desktop/NavClock.jsx";
import { CURRICULUM, COURSES } from "../../courses/index.js";
import { toolsByGroup } from "../../tools/toolLoader.js";
import { GLASS_META } from "../../styles/courseColors.js";

function ToolButton({ tool }) {
  return (
    <CubeIconButton
      icon={tool.icon}
      glyph={tool.glyph}
      title={tool.label}
      colorClass={tool.colorClass ?? "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent("oc-open-tool", { detail: { tool: tool.eventTool } }),
        )
      }
    />
  );
}

function NavSep({ className = "" }) {
  return <div className={`w-px h-5 bg-slate-200 dark:bg-slate-700/50 mx-1.5 flex-shrink-0 rounded-full ${className}`} />
}

export default function TopBar() {
  const location = useLocation();
  const isCompassActive = location.pathname.startsWith('/compass');
  const pathParts = location.pathname.split('/').filter(Boolean);
  
  let activeTopic = null;
  if (pathParts[0] === 'course' && pathParts[1]) {
    const course = Object.values(COURSES).find(c => c.id === pathParts[1]);
    if (course) activeTopic = course.topic;
  } else if (pathParts[0] === 'chapter' && pathParts[1]) {
    const chapterId = pathParts[1];
    const chapter = CURRICULUM.find(c => String(c.number) === String(chapterId));
    if (chapter && chapter.course) {
       activeTopic = COURSES[chapter.course]?.topic;
    }
  }

  const activeMeta = activeTopic && GLASS_META[activeTopic]
    ? GLASS_META[activeTopic]
    : {
        header: "from-brand-500 to-indigo-500",
        glow: "0 0 12px rgba(99, 102, 241, 0.5)",
        text: "text-brand-500",
        stop2: "text-indigo-600"
      };

  return (
    <header className="fixed top-0 left-0 right-0 z-[1800] h-[52px] flex items-center px-4 gap-3 bg-white/70 dark:bg-slate-950/70 backdrop-blur-2xl border-b border-slate-200/50 dark:border-slate-800/50 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">

      {/* LEFT — logo + app name + auth */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <Link to="/" className="flex items-center gap-2 group select-none" aria-label="Home">
          <LogoCube activeMeta={activeMeta} className="transition-all duration-300 group-hover:scale-105" />
          <span className={`text-[17px] font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r ${activeMeta.header} hidden sm:block filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.1)]`}>
            UpSkillOS
          </span>
        </Link>
        <NavSep />
        <AuthButton />
      </div>

      {/* CENTER — nav links. Home is labelled here as well as on the logo, so returning to the
          catalog never depends on knowing the logo is a link. Shown at every width: this bar is
          the only navigation phones get. */}
      <div className="flex-1 flex items-center gap-1">
        <Link
          to="/"
          aria-current={location.pathname === "/" ? "page" : undefined}
          className="flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 aria-[current=page]:text-slate-900 dark:aria-[current=page]:text-slate-100 transition-colors"
        >
          Home
        </Link>
        <Link
          to="/blog"
          className="flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          Blog
        </Link>
        {onDesktopApp() ? <NewVersionButton /> : (
          <button
            onClick={() => askForDesktopApp()}
            className="hidden sm:flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download size={14} aria-hidden="true" /> Get the app
          </button>
        )}
      </div>

      {/* RIGHT — tools + utilities + clock */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {/* Math/engine tool shortcuts and video/fullscreen are desktop-only —
            on mobile they'd overflow the bar, and Tools already covers
            the same ground via the bottom nav. */}
        <div className="hidden lg:flex items-center gap-1">
          {toolsByGroup("math").map((tool) => <ToolButton key={tool.key} tool={tool} />)}
          {toolsByGroup("engine").map((tool) => <ToolButton key={tool.key} tool={tool} />)}
        </div>

        <NavSep className="hidden lg:block" />

        <div className="hidden lg:flex">
          <CubeIconButton
            icon={PlayCircle}
            title="Video Player"
            colorClass="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
            onClick={() => window.dispatchEvent(new CustomEvent("oc-toggle-video"))}
          />
        </div>
        <ThemePicker />

        <div className="hidden lg:block">
          <FullscreenButton className="nav-tool-btn text-emerald-500 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 [&>svg]:w-[18px] [&>svg]:h-[18px]" />
        </div>

        <ReferencesMenu />

        {/* Not hidden on mobile like most of this row — the Help modal's
            Feedback & Bugs section (default tab) is now the one place to
            report a bug or leave a suggestion. It used to have its own
            icon here plus one in the Taskbar plus a Start Menu entry —
            three doors to the same room. One door now. */}
        <div data-tour="report-bug">
          <CubeIconButton
            glyph="?"
            title="Help"
            colorClass="text-brand-500 hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300 text-[15px] font-black star-glow-effect"
            onClick={() => window.dispatchEvent(new CustomEvent('oc-toggle-help'))}
          />
        </div>

        <NavSep className="hidden lg:block" />

        {/* Phones show the time already; on narrow screens the space goes to Home and Help. */}
        <div className="hidden sm:block">
          <NavClock />
        </div>
      </div>
    </header>
  );
}
