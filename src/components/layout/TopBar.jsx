// The fixed bar across the top of every page that is not full-window: logo and
// sign-in, Home and Blog, tool shortcuts, theme, references, help and the clock.
import { Link, useLocation } from "react-router-dom";
import { Compass, Download, PlayCircle, Search, Sparkles } from "lucide-react";
import { askForDesktopApp, onDesktopApp } from "../desktop-app/desktopApp.js";
import NewVersionButton from "../desktop-app/NewVersionButton.jsx";
import { useUnseenNews } from "../explore/useUnseenNews.js";
import AuthButton from "../ui/AuthButton.jsx";
import CubeIconButton from "../ui/CubeIconButton.jsx";
import LogoCube from "../ui/LogoCube.jsx";
import ThemePicker from "../ui/ThemePicker.jsx";
import LabelledMenu from "../ui/LabelledMenu.jsx";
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
      more={tool.desc}
      colorClass={tool.colorClass ?? "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"}
      onClick={() => openTool(tool)}
    />
  );
}

const TOOL_MENU = [...toolsByGroup("math"), ...toolsByGroup("engine")];
const openTool = (tool) => window.dispatchEvent(new CustomEvent("oc-open-tool", { detail: { tool: tool.eventTool } }));
const openExplore = (tab) => window.dispatchEvent(new CustomEvent("oc-open-explore", { detail: { tab } }));

// Two doors that say where they lead: everything there is, and what was added lately.
function FindThings() {
  const unseen = useUnseenNews();
  return (
    <>
      <button
        data-tour="explore"
        onClick={() => openExplore("all")}
        aria-label="Explore everything"
        data-hint="Explore everything (Ctrl+K)"
        data-hint-more="Search every app, tool, reference, course, project, lab and game."
        className="flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-lg text-sm font-bold bg-app-accent text-app-on-accent hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        <Search size={15} className="flex-shrink-0" aria-hidden="true" /> Explore
        {/* Phones have no room for the button beside this one; What’s new is a tab of Explore. */}
        {unseen > 0 && <span className="hidden min-[385px]:inline sm:hidden text-xs font-bold" aria-hidden="true">· {unseen}</span>}
      </button>
      <button
        data-tour="whats-new"
        onClick={() => openExplore("new")}
        aria-label={unseen ? `What’s new: ${unseen} added since you last looked` : "What’s new"}
        className="hidden sm:flex items-center gap-1.5 px-2 sm:px-2.5 h-8 rounded-lg text-sm font-medium text-app-text hover:bg-app-sunk transition-colors whitespace-nowrap"
      >
        <Sparkles size={15} aria-hidden="true" className="flex-shrink-0 text-app-warn" />
        What’s new
        {unseen > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-app-accent text-app-on-accent text-[11px] font-bold flex items-center justify-center">{unseen}</span>}
      </button>
    </>
  );
}

function NavSep({ className = "" }) {
  return <div className={`w-px h-5 bg-slate-200 dark:bg-slate-700/50 mx-1.5 flex-shrink-0 rounded-full ${className}`} />
}

export default function TopBar() {
  const location = useLocation();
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
    <header className="fixed top-0 left-0 right-0 z-[1800] h-[52px] flex items-center px-1.5 sm:px-4 gap-1.5 sm:gap-3 bg-white/70 dark:bg-slate-950/70 backdrop-blur-2xl border-b border-slate-200/50 dark:border-slate-800/50 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">

      {/* LEFT — logo + app name + auth */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        <Link to="/" className="flex items-center gap-2 group select-none" aria-label="Home">
          <LogoCube activeMeta={activeMeta} className="transition-all duration-300 group-hover:scale-105" />
          <span className={`text-[17px] font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r ${activeMeta.header} hidden sm:block filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.1)]`}>
            UpSkillOS
          </span>
        </Link>
        <NavSep className="hidden sm:block" />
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
        <FindThings />
        <Link
          to="/compass"
          aria-current={location.pathname === "/compass" ? "page" : undefined}
          data-hint="Compass: set a goal and follow a plan"
          data-hint-more="Steps to tick off each day, notes, flashcards and a focus timer."
          className="hidden md:flex items-center gap-1.5 px-2 sm:px-2.5 h-8 rounded-lg text-sm font-medium text-app-text hover:bg-app-sunk aria-[current=page]:bg-app-sunk transition-colors"
        >
          <Compass size={15} className="flex-shrink-0 text-app-accent" aria-hidden="true" /> Compass
        </Link>
        <Link
          to="/blog"
          className="hidden xl:flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          Blog
        </Link>
        {onDesktopApp() ? <NewVersionButton /> : (
          <button
            onClick={() => askForDesktopApp()}
            className="hidden xl:flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download size={14} className="flex-shrink-0" aria-hidden="true" /> Get the app
          </button>
        )}
      </div>

      {/* RIGHT — tools + utilities + clock */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {/* Math/engine tool shortcuts and video/fullscreen are desktop-only —
            on mobile they'd overflow the bar, and Tools already covers
            the same ground via the bottom nav. */}
        <div data-tour="tools" className="hidden min-[1700px]:flex items-center gap-1">
          {TOOL_MENU.map((tool) => <ToolButton key={tool.key} tool={tool} />)}
        </div>
        {/* Where a dozen icons don't fit, one button that says what it is. */}
        <LabelledMenu
          tour="tools"
          className="hidden lg:flex min-[1700px]:hidden"
          label="Tools"
          emoji="🧮"
          title="Tools that open over your page"
          more="Graphers, calculators, a Python notebook and more, over the page you are on."
          items={TOOL_MENU}
          onPick={openTool}
        />

        <NavSep className="hidden lg:block" />

        <div className="hidden xl:flex">
          <CubeIconButton
            icon={PlayCircle}
            title="Video Player"
            more="Watch a lesson’s video in a small window while you work."
            colorClass="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
            onClick={() => window.dispatchEvent(new CustomEvent("oc-toggle-video"))}
          />
        </div>
        <ThemePicker />

        <div className="hidden xl:block">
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
            more="Fix a problem, report a bug or take the tour again."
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
