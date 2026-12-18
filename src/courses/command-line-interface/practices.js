// Hands-on practices for the command-line lessons. A lesson names one in its ShellTerminal block:
//   props: { practice: 'navigating-files' }
// Each goal is checked after every command, against the files where that is possible, so any way of
// getting there counts. `solution` is one way; practices.test.js runs it to prove that every goal
// can be reached, and in order.
import { HOME } from '../../engines/shell/files'

const PROJECT = `${HOME}/project`

/** What the last line showed, without the line break at the end. */
const shown = (shell) => shell.last.output.trimEnd()
const shownLines = (shell) => shown(shell).split('\n')
const inHome = (shell, path) => shell.files.has(`${HOME}/${path}`)
const inProject = (shell, path) => shell.files.has(`${PROJECT}/${path}`)
const homeText = (shell, path) => shell.files.text(`${HOME}/${path}`) ?? ''
const projectText = (shell, path) => shell.files.text(`${PROJECT}/${path}`)

const SERVER_LOG = `[2026-05-20 09:01:02] INFO  Server started on port 3000
[2026-05-20 09:01:05] INFO  GET / 200 3ms
[2026-05-20 09:01:07] INFO  GET /style.css 200 1ms
[2026-05-20 09:02:11] WARN  GET /favicon.ico 404 0ms
[2026-05-20 09:15:30] INFO  GET / 200 2ms
[2026-05-20 10:00:00] ERROR Database connection failed
[2026-05-20 10:00:01] WARN  Retrying connection (attempt 1/3)
[2026-05-20 10:00:03] WARN  Retrying connection (attempt 2/3)
[2026-05-20 10:00:05] WARN  Retrying connection (attempt 3/3)
[2026-05-20 10:00:05] ERROR Max retries exceeded. Shutting down.`

const SERVER_JS = `const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  const name = req.url === '/' ? 'index.html' : req.url;
  fs.readFile(path.join(__dirname, 'public', name), (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200);
    res.end(data);
  });
});

server.listen(PORT, () => console.log('Server running on port ' + PORT));`

export const PRACTICES = {
  'what-is-the-terminal': {
    files: { 'README.md': '# Welcome to the terminal\n\nYou are in your home directory.' },
    goals: [
      {
        text: 'Find out which directory you are in.',
        hint: 'The name of the command is short for "print working directory".',
        done: (shell) => shown(shell) === shell.cwd,
      },
      {
        text: 'Find out your user name.',
        hint: 'Ask the terminal "who am I", written as one word.',
        done: (shell) => shown(shell) === 'user',
      },
      {
        text: 'Make the terminal print a sentence of your own, with at least three words.',
        hint: 'echo prints every word that you type after it.',
        done: (shell) => /^echo\s/.test(shell.last.line) && shown(shell).split(/\s+/).length >= 3,
      },
      {
        text: 'Type a word that is not a command, such as hello, and read what the shell answers.',
        hint: 'The shell looks for a program with that name. Nothing can break: it finds none and says so.',
        done: (shell) => /command not found/.test(shown(shell)),
      },
      {
        text: 'Read in the manual what the command wc does.',
        hint: 'man, then a space, then the name of the command.',
        done: (shell) => shown(shell).startsWith('wc:'),
      },
    ],
    solution: [['pwd'], ['whoami'], ['echo this is me'], ['hello'], ['man wc']],
  },

  'first-commands': {
    files: {
      'README.md': '# My terminal notes\n\nCommands so far:\n- pwd\n- echo\n- ls',
      '.hidden-config': '# The name starts with a dot, so ls leaves it out.',
      'notes.txt': 'Meeting notes\nShip by Friday\nFix login bug\nWrite tests',
      'projects/': null,
    },
    goals: [
      {
        text: 'One file here is hidden. Make ls show it.',
        hint: 'ls has a flag for "all". The manual of ls lists it.',
        done: (shell) => shown(shell).includes('.hidden-config'),
      },
      {
        text: 'Show the size of notes.txt in bytes.',
        hint: 'The long form of ls has a column with the size.',
        done: (shell) => /^-rw\S+ .*\d+ .*notes\.txt$/m.test(shown(shell)),
      },
      {
        text: 'Print A and B with exactly four spaces between them.',
        hint: 'Without quotes, the shell cuts the line at the spaces, and echo gets two words.',
        done: (shell) => shell.last.output === 'A    B\n',
      },
      {
        text: 'Run a command that fails, then print its exit code.',
        hint: 'List a file that does not exist. Then echo $? prints the exit code of the command before it.',
        done: (shell) => shell.last.line.includes('$?') && /^[1-9]\d*$/.test(shownLines(shell).pop()),
      },
      {
        text: 'Find the flag of ls that puts the newest first, and use it.',
        hint: 'man ls lists every flag. This one is the first letter of "time".',
        done: (shell) => /^ls\s+-\w*t/.test(shell.last.line),
      },
    ],
    solution: [['ls -a'], ['ls -l'], ["echo 'A    B'"], ['ls nothing', 'echo $?'], ['man ls', 'ls -lt']],
  },

  'navigating-files': {
    files: {
      'projects/website/index.html': '<h1>Hello World</h1>',
      'projects/website/style.css': 'body { margin: 0; }',
      'projects/api/server.js': SERVER_JS,
      'documents/notes.txt': 'Meeting notes\n- Ship by Friday\n- Fix the login bug',
      '.bashrc': "# The shell runs these lines when it starts\nalias ll='ls -la'",
    },
    goals: [
      {
        text: 'Go to the directory website, which is inside projects.',
        hint: 'One cd is enough: write both names with a / between them.',
        done: (shell) => shell.cwd === `${HOME}/projects/website`,
      },
      {
        text: 'Go to the directory api, which is beside website.',
        hint: 'One level up is .. and from there you can go on, in the same path.',
        done: (shell) => shell.cwd === `${HOME}/projects/api`,
      },
      {
        text: 'Go back to website without writing its name.',
        hint: 'cd takes a single character that means "the directory before this one".',
        done: (shell) => shell.cwd === `${HOME}/projects/website` && /^cd\s+-$/.test(shell.last.line),
      },
      {
        text: 'Stay in website, and print notes.txt, which is in documents.',
        hint: 'cat prints a file, and takes any path. ~ is your home directory, from everywhere.',
        done: (shell) => shell.cwd === `${HOME}/projects/website` && shown(shell).startsWith('Meeting notes'),
      },
      {
        text: 'Go home with a command of two letters.',
        hint: 'What does cd do if you give it no argument?',
        done: (shell) => shell.cwd === HOME && shell.last.line === 'cd',
      },
    ],
    solution: [['cd projects/website'], ['cd ../api'], ['cd -'], ['cat ~/documents/notes.txt'], ['cd']],
  },

  directories: {
    files: {},
    goals: [
      {
        text: 'Make a directory shop with a directory src in it. One command is enough.',
        hint: 'mkdir shop/src fails, because shop does not exist yet. One flag makes the parents too.',
        done: (shell) => inHome(shell, 'shop/src'),
      },
      {
        text: 'In shop/src, make the directories css, js and img. One command is enough here too.',
        hint: 'mkdir takes several names. Go to shop/src first, or write the path each time.',
        done: (shell) => ['css', 'js', 'img'].every((name) => inHome(shell, `shop/src/${name}`)),
      },
      {
        text: 'In your home directory, make one directory called: old photos',
        hint: 'A space ends a word, so without quotes mkdir makes two directories.',
        done: (shell) => inHome(shell, 'old photos'),
      },
      {
        text: 'Try to remove shop with rmdir, and read why it refuses.',
        hint: 'rmdir, then the name. The message is the goal here.',
        done: (shell) => /^rmdir\s/.test(shell.last.line) && shown(shell).includes('Directory not empty'),
      },
      {
        text: 'Remove img, and leave css and js where they are.',
        hint: 'img is empty, so rmdir takes it. Give the path from where you are.',
        done: (shell) => !inHome(shell, 'shop/src/img') && inHome(shell, 'shop/src/css') && inHome(shell, 'shop/src/js'),
      },
    ],
    solution: [['mkdir -p shop/src'], ['cd shop/src', 'mkdir css js img'], ['cd', "mkdir 'old photos'"], ['rmdir shop'], ['rmdir shop/src/img']],
  },

  'reading-files': {
    cwd: PROJECT,
    files: {
      'project/README.md': '# Dungeon Game\n\nA terminal dungeon crawler built in Node.js.\n\n## Controls\n\n- WASD or arrow keys to move\n- E to interact\n- Esc to pause',
      'project/server.js': SERVER_JS,
      'project/package.json': '{\n  "name": "dungeon-game",\n  "version": "1.0.0",\n  "main": "server.js",\n  "scripts": {\n    "start": "node server.js"\n  }\n}',
      'project/app.log': SERVER_LOG,
    },
    goals: [
      {
        text: 'Find out how many lines server.js has, without printing the file.',
        hint: 'wc counts. Without a flag it prints three numbers; the first is the lines.',
        done: (shell) => new RegExp(`^\\s*${SERVER_JS.split('\n').length}\\b[ \\d]*(server\\.js)?$`).test(shown(shell)),
      },
      {
        text: 'Print only the first 3 lines of package.json.',
        hint: 'head prints 10 lines, unless -n gives another number.',
        done: (shell) => shown(shell) === '{\n  "name": "dungeon-game",\n  "version": "1.0.0",',
      },
      {
        text: 'Print only the newest line of app.log.',
        hint: 'A log grows at the bottom, so you want its last line.',
        done: (shell) => shown(shell) === SERVER_LOG.split('\n').pop(),
      },
      {
        text: 'Print only line 6 of app.log: the first error.',
        hint: 'Take the first 6 lines, and pass them on with | to a command that keeps the last one.',
        done: (shell) => shown(shell) === SERVER_LOG.split('\n')[5],
      },
      {
        text: 'Make an empty file called todo.txt.',
        hint: 'The command that updates the date of a file makes the file if there is none.',
        done: (shell) => projectText(shell, 'todo.txt') === '',
      },
    ],
    solution: [['wc -l server.js'], ['head -n 3 package.json'], ['tail -n 1 app.log'], ['head -n 6 app.log | tail -n 1'], ['touch todo.txt']],
  },

  'writing-files': {
    files: {
      'notes.txt': '# Project notes\n\n- Write tests\n- Update README',
      'app.log': '[ERROR] Database timeout\n[INFO] Server started\n[ERROR] Auth failed\n[INFO] Request complete',
    },
    goals: [
      {
        text: 'Make a file shopping.txt with one line in it: milk',
        hint: 'echo prints the word. > sends what it prints to a file.',
        done: (shell) => homeText(shell, 'shopping.txt') === 'milk\n',
      },
      {
        text: 'Add a second line to shopping.txt: bread. The first line must stay.',
        hint: 'One > starts the file again from nothing. Two add to its end.',
        done: (shell) => homeText(shell, 'shopping.txt') === 'milk\nbread\n',
      },
      {
        text: 'Write the ERROR lines of app.log, and only these, to errors.txt.',
        hint: 'grep ERROR app.log prints them. Send that to the file.',
        done: (shell) => homeText(shell, 'errors.txt') === '[ERROR] Database timeout\n[ERROR] Auth failed\n',
      },
      {
        text: 'Add the whole of shopping.txt to the end of notes.txt.',
        hint: 'cat prints shopping.txt; this time the output must be added, not replace what is there.',
        done: (shell) => /^# Project notes[^]*README\nmilk\nbread\n$/.test(homeText(shell, 'notes.txt')),
      },
      {
        text: 'Run ls nothing.txt so that the error message goes to problems.txt, not to the screen.',
        hint: 'Errors leave through a stream of their own, number 2. The number goes right before the >.',
        done: (shell) => homeText(shell, 'problems.txt').includes('No such file'),
      },
    ],
    solution: [['echo milk > shopping.txt'], ['echo bread >> shopping.txt'], ['grep ERROR app.log > errors.txt'], ['cat shopping.txt >> notes.txt'], ['ls nothing.txt 2> problems.txt']],
  },

  'copy-and-move': {
    cwd: PROJECT,
    files: {
      'project/game-design.txt': '# Dungeon Game Design\n\nReach level 10 and defeat the boss.',
      'project/controls.txt': '# Controls\n\nWASD  move\nE     interact',
      'project/src/game.js': 'function tick() {\n  updateWorld();\n  render();\n}',
      'project/src/player.js': 'const player = { x: 0, y: 0, hp: 100 };',
    },
    goals: [
      {
        text: 'Make a copy of game-design.txt with the name backup.txt.',
        hint: 'cp, then the file that exists, then the new name.',
        done: (shell) => inProject(shell, 'game-design.txt') && projectText(shell, 'backup.txt') === projectText(shell, 'game-design.txt'),
      },
      {
        text: 'Rename controls.txt to keys.txt.',
        hint: 'To the computer, a new name in the same directory is a move.',
        done: (shell) => !inProject(shell, 'controls.txt') && Boolean(projectText(shell, 'keys.txt')?.startsWith('# Controls')),
      },
      {
        text: 'Make a directory docs, and move all .txt files into it with one mv.',
        hint: 'Let the shell write the names for you: *.txt fits them all.',
        done: (shell) => ['game-design.txt', 'backup.txt', 'keys.txt'].every((name) => inProject(shell, `docs/${name}`) && !inProject(shell, name)),
      },
      {
        text: 'Copy the directory src, with the files in it, to src-old.',
        hint: 'cp leaves directories out unless you tell it to go into them, with -r.',
        done: (shell) => ['src', 'src-old'].every((folder) => inProject(shell, `${folder}/game.js`) && inProject(shell, `${folder}/player.js`)),
      },
      {
        text: 'Copy docs/keys.txt over docs/backup.txt, but have cp ask you first. Answer n.',
        hint: 'The flag is the first letter of "interactive". It goes right after cp.',
        done: (shell) => /^cp\s+-i\s.*backup\.txt$/.test(shell.last.line) && !shell.isAsking && projectText(shell, 'docs/backup.txt') === projectText(shell, 'docs/game-design.txt'),
      },
    ],
    solution: [
      ['cp game-design.txt backup.txt'], ['mv controls.txt keys.txt'], ['mkdir docs', 'mv *.txt docs/'], ['cp -r src src-old'],
      ['cp -i docs/keys.txt docs/backup.txt', 'n'],
    ],
  },

  deleting: {
    cwd: PROJECT,
    files: {
      'project/temp.txt': 'Safe to delete.',
      'project/important.txt': 'Keep this.',
      'project/monday.log': 'INFO ok',
      'project/tuesday.log': 'INFO ok',
      'project/log-format.md': 'How our logs are written. Keep this.',
      'project/old-build/app.min.js': '(function(){var a=1})()',
      'project/old-build/style.min.css': 'body{margin:0}',
      'project/src/game.js': '// Keep this.',
    },
    goals: [
      {
        text: 'Delete temp.txt, and nothing else.',
        hint: 'rm, then the name. Use ls before and after to see what happened.',
        done: (shell) => !inProject(shell, 'temp.txt') && inProject(shell, 'important.txt'),
      },
      {
        text: 'Delete both .log files with one pattern. log-format.md must stay, so look first at what the pattern fits.',
        hint: 'Run ls with the pattern. If the list is right, press ↑ and change ls to rm.',
        done: (shell) => !inProject(shell, 'monday.log') && !inProject(shell, 'tuesday.log') && inProject(shell, 'log-format.md'),
      },
      {
        text: 'Delete the directory old-build with everything in it.',
        hint: 'rm refuses a directory until you add the flag that goes into it.',
        done: (shell) => !inProject(shell, 'old-build') && inProject(shell, 'src/game.js'),
      },
      {
        text: 'Delete important.txt in the way that asks first, and answer n, so that it stays.',
        hint: 'The flag is -i. The terminal then waits for y or n.',
        done: (shell) => /^rm\s+-i\s/.test(shell.last.line) && !shell.isAsking && inProject(shell, 'important.txt'),
      },
      {
        text: 'Delete the directory dist, which does not exist, without an error message.',
        hint: 'A build script does this: it wants dist gone and does not mind if it already is. Add -f to -r.',
        done: (shell) => /^rm\s.*dist/.test(shell.last.line) && shell.status === 0,
      },
    ],
    solution: [['rm temp.txt'], ['ls *.log', 'rm *.log'], ['rm -r old-build'], ['rm -i important.txt', 'n'], ['rm -rf dist']],
  },

  'grep-and-find': {
    cwd: PROJECT,
    files: {
      'project/app.js': "const express = require('express');\nconst db = require('./db');\n\n// TODO: add authentication\n\nconst app = express();\n\napp.get('/users', async (req, res) => {\n  // TODO: add pagination\n  res.json(await db.getAll());\n});\n\napp.listen(3000);",
      'project/db.js': "const { Pool } = require('pg');\n\n// TODO: read the address from the environment\nconst pool = new Pool({ connectionString: 'postgres://localhost/myapp' });\n\nmodule.exports = { getAll: () => pool.query('SELECT * FROM users') };",
      'project/app.log': '[ERROR] 2026-05-20 DB connection timeout\n[INFO]  2026-05-20 Server started on port 3000\n[WARN]  2026-05-20 Retry after an error\n[ERROR] 2026-05-20 User not found: id=42\n[INFO]  2026-05-20 Request completed in 3ms',
      'project/config.json': '{\n  "port": 3000,\n  "debug": true\n}',
      'project/README.md': '# My app\n\nSee config.json for the settings.',
      'project/src/utils.js': "function formatDate(d) {\n  // TODO: time zones\n  return new Date(d).toISOString();\n}\n\nfunction slugify(text) {\n  return text.toLowerCase().replace(/\\s+/g, '-');\n}\n\nmodule.exports = { formatDate, slugify };",
      'project/src/auth.js': 'function validateToken(token) {\n  // TODO: verify the signature\n  return Boolean(token);\n}\n\nmodule.exports = { validateToken };',
    },
    goals: [
      {
        text: 'Show the TODO lines of app.js, with their line numbers.',
        hint: 'grep, the flag for numbers, the word, then the file.',
        done: (shell) => /^4:.*TODO.*\n9:.*TODO.*$/.test(shown(shell)),
      },
      {
        text: 'Find the file in which the function slugify is written, without knowing where to look.',
        hint: 'Search every file, from this directory (.) down. -r goes into directories.',
        done: (shell) => /(^|\/)src\/utils\.js:.*function slugify/m.test(shown(shell)),
      },
      {
        text: 'Count the lines of app.log that contain "error", with or without capitals.',
        hint: 'One flag ignores capitals, another counts. They can be written together.',
        done: (shell) => shown(shell) === '3',
      },
      {
        text: 'List only the names of the files that contain TODO, in all directories.',
        hint: 'To -r, add the flag for "list the files".',
        done: (shell) => shownLines(shell).map((name) => name.replace(/^\.\//, '')).sort().join() === 'app.js,db.js,src/auth.js,src/utils.js',
      },
      {
        text: 'Find every file whose name ends in .js, in all directories. Nothing else.',
        hint: 'This asks for names, not for what is in the files. Put quotes around the pattern, or the shell replaces it first.',
        done: (shell) => /^find\s/.test(shell.last.line) && shownLines(shell).length === 4 && shownLines(shell).every((name) => name.endsWith('.js')),
      },
    ],
    solution: [["grep -n 'TODO' app.js"], ["grep -rn 'function slugify' ."], ["grep -ic 'error' app.log"], ["grep -rl 'TODO' ."], ["find . -name '*.js'"]],
  },

  'pipes-and-redirection': {
    cwd: PROJECT,
    files: {
      'project/app.log': '[ERROR] 09:00:01 DB connection timeout\n[INFO] 09:00:02 Server started on port 3000\n[INFO] 09:01:15 GET /api/users 200 12ms\n[WARN] 09:15:30 Auth token expiring in 5min\n[ERROR] 09:15:55 JWT validation failed\n[INFO] 09:16:00 Token refreshed for user 42\n[ERROR] 10:00:00 Unhandled promise rejection\n[INFO] 10:00:01 Process crashed, restarting\n[INFO] 10:00:03 Server started on port 3000',
      'project/data.csv': 'name,age,city\nAlice,30,New York\nBob,25,London\nCarol,35,Tokyo\nDave,28,Berlin\nEve,32,Sydney',
      'project/src/app.js': 'app.listen(process.env.PORT || 3000);',
      'project/src/config.js': 'module.exports = { apiKey: process.env.API_KEY };',
    },
    goals: [
      {
        text: 'Print how many ERROR lines app.log has: only the number.',
        hint: 'First the lines with grep, then | and a command that counts lines.',
        done: (shell) => shown(shell) === '3',
      },
      {
        text: 'Print the cities of data.csv in alphabetical order, without the word city.',
        hint: 'Three steps: tail -n +2 starts at line 2, cut takes column 3 (the columns end at a comma), sort puts them in order.',
        done: (shell) => shown(shell) === 'Berlin\nLondon\nNew York\nSydney\nTokyo',
      },
      {
        text: 'Count how often each level ([ERROR], [INFO], [WARN]) is in app.log.',
        hint: "The level is column 1, and the columns end at a space: cut -d ' ' -f 1. Then sort, so that uniq -c finds equal lines side by side.",
        done: (shell) => shownLines(shell).map((line) => line.trim()).sort().join() === '1 [WARN],3 [ERROR],5 [INFO]',
      },
      {
        text: 'Set API_KEY to secret123, so that programs started from here get it.',
        hint: 'Without export, only the shell itself knows the variable. No spaces around the =.',
        done: (shell) => shell.valueOf('API_KEY') === 'secret123' && Boolean(shell.variables.get('API_KEY')?.isExported),
      },
      {
        text: 'Make an alias errors that shows the ERROR lines of app.log, and use it.',
        hint: "The command has spaces, so it needs quotes: alias errors='...'. Then type errors.",
        done: (shell) => shell.last.line === 'errors' && shownLines(shell).length === 3 && shownLines(shell).every((line) => line.includes('[ERROR]')),
      },
    ],
    solution: [
      ['grep ERROR app.log | wc -l'], ['tail -n +2 data.csv | cut -d , -f 3 | sort'], ["cut -d ' ' -f 1 app.log | sort | uniq -c"],
      ['export API_KEY=secret123'], ["alias errors='grep ERROR app.log'", 'errors'],
    ],
  },
}
