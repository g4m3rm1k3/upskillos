export const meta = {
  title: 'Lesson Page',
  description: 'Renders any lesson — loads content via courseLoader, tracks reading checkpoints and quiz progress in ProgressContext, and marks the lesson complete at 100%.',
  concept: 'Dynamic Import',
  conceptDetail: 'courseLoader.loadLesson() asynchronously imports the lesson module at runtime. The page is generic — one component drives every lesson in every course.',
}

import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { LESSON_MAP, ALL_LESSONS, CURRICULUM } from "../courses/index.js";
import { loadLesson, getAllChapters, getCourseMeta } from "../courses/courseLoader.js";
import { useProgress } from "../hooks/useProgress.js";

const ALL_COURSE_CHAPTERS = getAllChapters()
import { prepareLesson } from "../engines/lesson/prepareLesson.js";
import OpenInGrapher from "../components/lesson/OpenInGrapher.jsx";
import { useVideoPlayer } from "../hooks/useVideoPlayer.js";
import { useOptionalLesson } from "../hooks/useOptionalLesson.js";
import LessonContent from "../components/lesson/LessonContent.jsx";
import PathBar from "../paths/PathBar.jsx";
import LessonGoalBar from "../features/compass/LessonGoalBar.jsx";

export default function LessonPage() {
  const { chapterId, lessonSlug, "*": rest } = useParams();
  const slug = lessonSlug + (rest ? `/${rest}` : "");
  const key = `${chapterId}/${slug}`;
  // chapterId is "courseId-N" (e.g. "ai-engineering-1"); strip the chapter number
  // to get the courseId.
  const courseId = chapterId?.replace(/-\d+$/, '') ?? ''
  const rawLesson = LESSON_MAP[key];

  // For lessons not in the old LESSON_MAP, load dynamically from courseLoader.
  // The loaded lesson is stored with the route it belongs to: right after navigating to another
  // lesson, state still holds the previous one for a render, and pairing it with the new route's
  // courseId saved progress under the wrong key (e.g. "sql::geo-3-5").
  const [courseLesson, setCourseLesson] = useState(null) // { key, lesson }
  const [loadingCourse, setLoadingCourse] = useState(!rawLesson)
  useEffect(() => {
    if (rawLesson) { setLoadingCourse(false); return }
    let cancelled = false
    setLoadingCourse(true)
    setCourseLesson(null)
    loadLesson(chapterId, lessonSlug).then(l => {
      if (!cancelled) { setCourseLesson({ key, lesson: l }); setLoadingCourse(false) }
    }).catch(() => { if (!cancelled) { setCourseLesson({ key, lesson: null }); setLoadingCourse(false) } })
    return () => { cancelled = true }
  }, [chapterId, lessonSlug, rawLesson, key])

  const builtInLesson = rawLesson ?? (courseLesson?.key === key ? courseLesson.lesson : null)
  // Until this route's lesson has loaded (or failed to), the page is still loading.
  const lessonPending = !rawLesson && (loadingCourse || courseLesson?.key !== key)

  const { lessonSource, lessonOverride, isLoadingOverride } = useOptionalLesson(
    key,
    builtInLesson,
  );
  const lesson = useMemo(
    () =>
      prepareLesson(lessonOverride) ?? null,
    [lessonOverride],
  );

  // Progress is keyed by the lesson's own stable `id` field, not by the URL
  // (route segments mirror file/folder names under src/courses/, and a
  // rename there used to silently orphan every existing user's progress —
  // confirmed real incident). Namespaced by course because lesson ids are
  // NOT guaranteed globally unique (there were real collisions across
  // courses: "ch3-001" was in both calculus and precalculus until the
  // precalculus ids were renamed, see src/data/lessonIdRenames.json).
  // Empty until `lesson` resolves — every call site below already guards
  // on `!progressKey`, so this brief gap during initial load is harmless.
  const progressKey = courseId && lesson?.id ? `${courseId}::${lesson.id}` : ''

  // Broadcast the active lesson to TutorPanel (mounted once in AppShell)
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('oc-lesson-context', { detail: lesson ?? null }))
    return () => window.dispatchEvent(new CustomEvent('oc-lesson-context', { detail: null }))
  }, [lesson])
  const navigate = useNavigate();
  const {
    markCheckpoint,
    markVisited,
    getActiveTab,
    setReadingProgress,
    getReadingProgress,
  } = useProgress();
  const { setLessonKey } = useVideoPlayer();
  const activeTab = getActiveTab(progressKey);
  const initialReadingProgress = getReadingProgress(progressKey);

  const [scrollPercent, setScrollPercent] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [key]);

  // The video player offers this lesson's videos while it is open on screen.
  useEffect(() => {
    if (!key) return undefined;
    setLessonKey(key);
    return () => setLessonKey(null);
  }, [key, setLessonKey]);

  // Deep links such as #/chapter/<id>/<slug>?section=<anchor> scroll to a block
  // that lessons mark with `anchor` (rendered as id="section-<anchor>").
  const { search } = useLocation();
  useEffect(() => {
    const section = new URLSearchParams(search).get("section");
    if (!section || !lesson) return;
    const timer = setTimeout(() => {
      document.getElementById(`section-${section}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
    return () => clearTimeout(timer);
  }, [search, lesson]);

  useEffect(() => {
    if (lesson) {
      document.title = `${lesson.title} - UpSkillOS`;
    }
    return () => {
      document.title = "UpSkillOS";
    };
  }, [lesson?.id, lesson]);

  useEffect(() => {
    if (!lesson || !progressKey || scrollPercent < 60) return;
    markCheckpoint(progressKey, `read-${activeTab}`);
  }, [progressKey, activeTab, scrollPercent, markCheckpoint, lesson]);

  useEffect(() => {
    if (!lesson || !progressKey) return;
    const handleScroll = () => {
      const winScroll = document.documentElement.scrollTop;
      const height =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      if (height === 0) return;
      const scrolled = (winScroll / height) * 100;
      setScrollPercent(scrolled);
      if (scrolled > 10) setReadingProgress(progressKey, Math.floor(scrolled));
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [progressKey, setReadingProgress, lesson]);

  // Stamp "last visited" once the lesson (and its stable progressKey) has
  // resolved — powers the profile page's "continue where you left off".
  useEffect(() => {
    if (!progressKey) return;
    markVisited(progressKey);
  }, [progressKey, markVisited]);

  if (!lesson && lessonPending) {
    return (
      <div className="py-20 text-center text-app-muted text-sm">
        Loading lesson…
      </div>
    )
  }

  if (!lesson) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-4xl">🔍</p>
        <h2 className="mb-2 text-xl font-semibold text-slate-700 dark:text-slate-300">
          Lesson not found
        </h2>
        <p className="mb-6 text-slate-500">
          The lesson at chapter/{chapterId}/{slug} doesn&apos;t exist yet.
        </p>
        <Link
          to="/"
          className="text-brand-600 hover:underline dark:text-brand-400"
        >
          Back to curriculum
        </Link>
      </div>
    );
  }

  const sameCourseLesson = ALL_LESSONS.filter(entry => entry.course === courseId)
  const lessonIndex = sameCourseLesson.findIndex(
    (entry) => String(entry.chapterNumber) === String(chapterId) && entry.slug === slug
  );
  const prevLesson = lessonIndex > 0 ? sameCourseLesson[lessonIndex - 1] : null;
  const nextLesson =
    lessonIndex !== -1 && lessonIndex < sameCourseLesson.length - 1
      ? sameCourseLesson[lessonIndex + 1]
      : null;

  return (
    <div className="flex-1 min-h-screen relative overflow-x-hidden bg-white dark:bg-slate-950">
      <article className="mx-auto max-w-[1440px] pb-24 pt-6 px-0 sm:px-8 md:px-12 min-h-screen relative">

      <div className="pointer-events-none fixed left-0 top-0 z-[10001] h-1 w-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full bg-brand-500 transition-all duration-300 ease-out"
          style={{ width: `${scrollPercent}%` }}
        />
      </div>

      {(() => {
        const chapter = CURRICULUM.find((entry) => String(entry.number) === chapterId)
          ?? ALL_COURSE_CHAPTERS.find((ch) => String(ch.number) === chapterId);
        return (
          <nav className="mb-6 px-3 md:px-0 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Link
              to="/"
              className="hover:text-brand-600 dark:hover:text-brand-400"
            >
              Home
            </Link>
            {chapter?.course && (
              <>
                <span>›</span>
                <Link
                  to={`/course/${chapter.course}`}
                  className="hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {getCourseMeta(chapter.course)?.label ?? chapter.course}
                </Link>
              </>
            )}
            <span>›</span>
            <Link
              to={`/chapter/${chapterId}`}
              className="hover:text-brand-600 dark:hover:text-brand-400"
            >
              {chapter?.title ?? chapterId}
            </Link>
            <span>›</span>
            <span className="text-slate-700 dark:text-slate-300">
              {lesson.title}
            </span>
            <button
              onClick={() => navigate(`/lesson-builder/${chapterId}/${lessonSlug}`)}
              className="ml-auto flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              🔨 Edit in Builder
            </button>
          </nav>
        );
      })()}

      <PathBar stepId={progressKey} />
      <LessonGoalBar stepId={progressKey} />

      <header className="sm:mx-0 sm:rounded-3xl mb-12 overflow-hidden shadow-2xl bg-white dark:bg-slate-900 border-y sm:border border-slate-200 dark:border-slate-800 relative">
        <div className="oc-header-gradient px-4 py-10 sm:px-12 sm:py-14 max-lg:bg-gradient-to-br max-lg:from-brand-100 max-lg:to-sky-50 max-lg:dark:from-brand-900/40 max-lg:dark:to-sky-900/20">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {(() => {
              const chapter = CURRICULUM.find((entry) => String(entry.number) === chapterId)
                ?? ALL_COURSE_CHAPTERS.find((ch) => String(ch.number) === chapterId);
              return (
                <>
                  <span className="rounded-full bg-brand-600 px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-lg shadow-brand-500/30">
                    {chapter?.title ?? chapterId}
                    {(() => {
                      // Number by position in the chapter: lesson files disagree on
                      // whether their own "order" field counts from 0 or 1.
                      const position = (chapter?.lessons ?? []).findIndex((l) => l.slug === lessonSlug)
                      const number = position >= 0 ? position + 1 : lesson.order
                      return number !== undefined ? ` · Lesson ${number}` : ''
                    })()}
                  </span>
                  {lessonSource === "override" && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Local override
                    </span>
                  )}
                  {isLoadingOverride && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      Checking local backend…
                    </span>
                  )}
                </>
              );
            })()}
          </div>

          <h1 className="text-5xl font-black tracking-tight text-slate-950 dark:text-slate-200 sm:text-6xl lg:text-7xl !leading-[1.1] max-lg:bg-clip-text max-lg:text-transparent max-lg:bg-gradient-to-r max-lg:from-brand-600 max-lg:to-sky-500 max-lg:dark:from-brand-400 max-lg:dark:to-sky-300">
            {lesson.title}
          </h1>
          {lesson.subtitle && (
            <p className="mt-6 max-w-3xl text-xl leading-relaxed text-slate-600 dark:text-slate-300 font-medium opacity-90">
              {lesson.subtitle}
            </p>
          )}
          {lesson.grapher && (
            <div className="mt-5">
              <OpenInGrapher config={lesson.grapher} />
            </div>
          )}
        </div>
      </header>

      <LessonContent key={key} lesson={lesson} progressKey={progressKey} />

      <PathBar stepId={progressKey} />
      <LessonGoalBar stepId={progressKey} />

      <nav className="flex items-center justify-between border-t border-slate-200 pt-8 dark:border-slate-700">
        {prevLesson ? (
          <Link
            to={`/chapter/${prevLesson.chapterNumber}/${prevLesson.slug}`}
            className="group flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400"
          >
            <span className="transition-transform group-hover:-translate-x-1">
              ←
            </span>
            <div>
              <div className="text-xs text-app-muted">
                Previous
              </div>
              <div className="font-medium">{prevLesson.title}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link
            to={`/chapter/${nextLesson.chapterNumber}/${nextLesson.slug}`}
            className="group flex items-center gap-2 text-right text-sm text-slate-600 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400"
          >
            <div>
              <div className="text-xs text-app-muted">
                Next
              </div>
              <div className="font-medium">{nextLesson.title}</div>
            </div>
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </article>
    </div>
  );
}
