export default {
  label: 'Project Studio',
  emoji: '🛠️',
  color: '#2dd4bf',
  kind: 'lab',
  subject: 'Software Engineering',
  desc: 'Build a real multi-file project step by step — real files on disk, real interpreter, diffs that show exactly what each step adds. Read it anywhere; build and check in the desktop app.',
  path: '/lab/project-studio',
  tags: ['pyside6', 'pygame', 'python', 'cpp', 'game-development', 'frontend', 'html', 'css', 'javascript', 'react', 'ui-ux', 'ide', 'project', 'desktop'],
  desktopApp: {
    feature: 'Building projects in Project Studio',
    why: 'Project Studio works with real files in a real folder on your computer, runs your program and checks it. A web page isn’t allowed to do that.',
    here: 'Here you can read every lesson and follow it in your own editor.',
  },
  cover: {
    grad: 'linear-gradient(135deg, #0f766e 0%, #1e293b 100%)',
    mark: '🛠️',
    sub: 'Build it for real',
  },
  order: 5,
  // Labs open as floating desktop windows sized from here (EntryShell →
  // openWindow). Three panels plus an output pane needs considerably more
  // room than the ~1280x860 the widest existing lab asks for.
  width: 1500,
  height: 950,
}
