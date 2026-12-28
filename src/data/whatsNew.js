// Notes that What's new shows beside its own list. New lessons, labs, tools, references and pages are listed
// there without anyone writing them down (scripts/lib/first-seen.mjs). Add a note, newest first, only for what
// a list can't say: something that already existed and now works differently.
export const WHATS_NEW = [
  {
    id: '2026-12-27-compass-goals',
    date: '2026-12-27',
    title: 'Compass plans with real lessons',
    items: [
      'Say what you want to be able to do, then choose the courses, paths, labs or single lessons that get you there. Compass is in the top bar.',
      'Each study day it brings up the next lesson, and ticks it off by itself when you pass the quiz. It works out when you will finish.',
      'Missed days never pile up: only the finish date moves, and you can make the plan lighter or pause it with one click.',
      'Goals you already had are still there. Open one and press Change to choose lessons for it.',
    ],
  },
  {
    id: '2026-12-27-explore',
    date: '2026-12-27',
    title: 'Everything is easier to find',
    items: [
      'Explore, at the top or with Ctrl+K, searches every app, tool, reference, course, project, lab and game, and says what each one does.',
      'Health Tracker and Calendar are on the taskbar. The clock opens the calendar too.',
      'This page now fills itself in, so what is added shows up here from now on.',
    ],
  },
  {
    id: '2026-12-27-desktop-updates-itself',
    date: '2026-12-27',
    title: 'The desktop app keeps itself up to date',
    items: [
      'New lessons and labs now reach the desktop app by themselves. It fetches what changed while you work and uses it from the next start, and it still works offline.',
      'When the app itself has a new version, a button in the top bar says so.',
      'Project Studio: reading steps get their green mark when you move on, and in the first Software Engineering lessons you now write more of the code yourself, with hints that open one at a time.',
    ],
  },
  {
    id: '2026-06-30-community-and-content',
    date: '2026-06-30',
    title: "Blog, Discord, contributor mode, and a lot of new content",
    discord: 'https://discord.gg/epd2kYBDVt',
    items: [
      'We now have a community Discord — ask questions, share what you\'re building, and hang out with other learners.',
      'The Blog is live. Find it in the sidebar — write-ups on math, code, and what\'s being built here.',
      'Desktop app contributor mode: download the full repository with one click and submit lesson fixes as pull requests without touching a terminal.',
      'Geometry courses expanded — similarity, Pythagorean theorem, special right triangles, area formulas, circles, and 3D volume all have new lessons.',
      'RPG Fitness tracker upgraded with streak tracking, progressive overload hints, and a live set-by-set active session mode.',
      'A new Compass tool bridges your fitness goals across the app, so your workout data actually connects to your learning.',
      'The in-app SVG editor now has a visual drag-and-drop mode alongside the source editor, with click-to-jump-in-source.',
      'Lesson Builder improvements: the ∫≈ toolbar now inserts LaTeX snippets directly, and the contributor docs (? button) explain the full workflow.',
    ],
  },
  {
    id: '2026-06-19-mobile-and-tutor',
    date: '2026-06-19',
    title: "Mobile actually works now, and the AI tutor is faster to start",
    items: [
      'A real mobile home screen — course list and "continue learning" instead of the desktop background graphic.',
      'The AI tutor\'s free in-browser model now downloads quietly in the background, instead of making you wait when you first open it.',
      'Crashes anywhere in the app now show a clean error screen instead of a blank page, with a one-click way to report it.',
      'Lessons can now be submitted as real GitHub pull requests straight from the in-app Lesson Builder — no local setup required.',
    ],
  },
]
