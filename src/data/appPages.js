// Every page and panel of the app that isn't a course, lab, game, tool or reference (those have
// registries of their own). The Start menu, Explore and What's new all read this list, so a page
// added here can be found in each of them. appPages.test.js fails when a page in App.jsx is missing.
//
// How an entry opens, one of: path (a page), event (a panel over the page you are on; `detail` goes with it).
// Plain data on purpose: scripts/generate-project-facts.mjs reads it too.
export const PAGES = [
  { id: 'paths', label: 'Learning Paths', emoji: '🛤️', color: 'emerald', path: '/paths',
    desc: 'Courses and labs put in order, from zero to a goal, with checkpoints on the way.', tags: ['start', 'where to begin', 'roadmap'] },
  { id: 'calendar', label: 'Calendar', emoji: '📅', color: 'cyan', path: '/calendar',
    desc: 'Plan study sessions and deadlines with reminders, and see the lessons you finished each day.', tags: ['schedule', 'planner', 'reminder', 'date'] },
  { id: 'health', label: 'Health Tracker', emoji: '❤️', color: 'rose', path: '/health',
    desc: 'Log food, supplements and how you feel, with nutrition looked up for you, and set health goals.', tags: ['nutrition', 'food', 'diet', 'wellness'] },
  { id: 'rpg-workout', label: 'RPG Workout', emoji: '⚔️', color: 'red', path: '/rpg-workout',
    desc: 'Log workouts and level up a character: sets, streaks and stats that follow your training.', tags: ['fitness', 'gym', 'exercise'] },
  { id: 'brain', label: 'Brain Training', emoji: '🧠', color: 'violet', path: '/brain',
    desc: 'Short exercises for memory, attention and mental arithmetic, with your progress over time.', tags: ['memory', 'focus', 'cognitive'] },
  { id: 'compass', label: 'Compass', emoji: '🧭', color: 'sky', path: '/compass',
    desc: 'Set a goal made of real lessons, get the next one each study day, and see when you will finish.', tags: ['goals', 'plan', 'flashcards', 'monty'] },
  { id: 'profile', label: 'Your Progress', emoji: '📈', color: 'emerald', path: '/profile',
    desc: 'What you have finished in every course, and where to pick up again.', tags: ['profile', 'account', 'stats'] },
  { id: 'notes', label: 'Notes', emoji: '📝', color: 'amber', event: 'oc-open-panel', detail: { panel: 'notes' },
    desc: 'Write notes in a window beside whatever you are studying.', tags: ['write', 'markdown', 'sticky'] },
  { id: 'concepts', label: 'Concept Explorer', emoji: '💡', color: 'amber', event: 'oc-open-panel', detail: { panel: 'concepts' },
    desc: 'Programming ideas one at a time, each explained with an example you can run.', tags: ['programming', 'explain', 'definition'] },
  { id: 'practice', label: 'Practice', emoji: '🏋️', color: 'emerald', event: 'oc-open-panel', detail: { panel: 'practice' },
    desc: 'Coding exercises by topic, to try what a concept taught you.', tags: ['exercises', 'problems', 'coding'] },
  { id: 'tutor', label: 'Delta, your AI Tutor', emoji: '🎓', color: 'sky', event: 'oc-toggle-tutor',
    desc: 'Ask about the lesson you are on, with an AI model on your computer or your own API key.', tags: ['ai', 'help', 'ask', 'chat'] },
  { id: 'chat', label: 'Study Chat', emoji: '💬', color: 'fuchsia', event: 'oc-toggle-chat',
    desc: 'Talk to other people who are learning here right now.', tags: ['community', 'people', 'message'] },
  { id: 'video', label: 'Video Player', emoji: '📺', color: 'red', event: 'oc-toggle-video',
    desc: 'Watch a lesson’s video in a small window while you read or code.', tags: ['youtube', 'watch', 'lecture'] },
  { id: 'studio', label: 'Studio / Docs', emoji: '✏️', color: 'fuchsia', path: '/studio',
    desc: 'Read the project’s guides and tutorials, and write your own Markdown documents.', tags: ['markdown', 'documents', 'tutorials'] },
  { id: 'blog', label: 'Blog', emoji: '📰', color: 'indigo', path: '/blog',
    desc: 'Longer articles and lesson series on maths, code and engineering.', tags: ['articles', 'posts', 'read'] },
  { id: 'playground', label: 'JavaScript Playground', emoji: '🟨', color: 'amber', path: '/playground',
    desc: 'A full page to write JavaScript and see it run.', tags: ['js', 'code', 'sandbox', 'editor'] },
  { id: 'svg-gallery', label: 'SVG Gallery', emoji: '🖼️', color: 'teal', path: '/svg-gallery',
    desc: 'The diagrams drawn for the geometry and calculus lessons, to browse and search.', tags: ['pictures', 'diagrams', 'images'] },
  { id: 'concept-preview', label: 'Concept Lookup', emoji: '🔎', color: 'slate', path: '/concept-preview',
    desc: 'Type a topic such as string-slicing and read its card in Python or JavaScript.', tags: ['python', 'javascript', 'search'] },
  { id: 'whats-new', label: 'What’s New', emoji: '✨', color: 'amber', event: 'oc-open-explore', detail: { tab: 'new' },
    desc: 'What was added to the app lately, newest first.', tags: ['updates', 'changes', 'release notes', 'recent'] },
  { id: 'help', label: 'Help and Feedback', emoji: '❓', color: 'indigo', event: 'oc-toggle-help',
    desc: 'Fix a common problem, report a bug, suggest an idea or learn how to contribute.', tags: ['bug', 'support', 'report', 'suggestion'] },
  { id: 'desktop-app', label: 'Desktop App', emoji: '⬇️', color: 'sky', event: 'oc-ask-desktop-app',
    desc: 'Get the Windows or Mac app, which runs Python, C++ and C# on your own computer, or check its version.', tags: ['download', 'exe', 'install', 'update', 'windows', 'mac'] },
  { id: 'about', label: 'About', emoji: 'ℹ️', color: 'indigo', path: '/about',
    desc: 'What UpSkillOS is, why it is free and who makes it.', tags: ['mission', 'author', 'license'] },
]

/** Pages with an address that are left out of the lists, each with the reason. */
export const UNLISTED_ROUTES = {
  'blog/new': 'for writing a blog post: the Blog page links to it',
  'dev/scenes': 'for building scenes, not for learners',
  'dev/scene-editor': 'for building scenes, not for learners',
  'dev/canvas-tutorials': 'for building the canvas course, not for learners',
}
