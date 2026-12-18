import { describe, expect, it } from 'vitest'
import { COMMANDS } from './commands'
import { Shell } from './shell'

const FILES = {
  '/home/user/notes.txt': 'milk\nEggs\nbread\nmilk',
  '/home/user/numbers.txt': '10\n9\n100',
  '/home/user/log.txt': '10:01 ERROR disk full\n10:02 INFO ok\n10:03 error again',
  '/home/user/src/app.js': 'let a = 1\n// TODO: tidy',
  '/home/user/src/lib/util.js': '// TODO: test',
  '/home/user/.hidden': 'secret',
  '/home/user/empty/': null,
}

/** Runs lines in a new shell, and gives what the last one shows. */
function shellWith(files: Record<string, string | null> = FILES) {
  const shell = new Shell({ files })
  const type = (...lines: string[]) => {
    let shown = ''
    for (const line of lines) shown = shell.run(line).lines.map((parts) => parts.map(({ text }) => text).join('')).join('\n')
    return shown
  }
  return { shell, type }
}
const run = (...lines: string[]) => shellWith().type(...lines)

describe('moving around', () => {
  it('knows where it is, and the way back', () => {
    expect(run('cd src/lib', 'pwd')).toBe('/home/user/src/lib')
    expect(run('cd src/lib', 'cd ../..', 'pwd')).toBe('/home/user')
    expect(run('cd /etc', 'cd -')).toBe('/home/user')
    expect(run('cd /etc', 'cd', 'pwd')).toBe('/home/user')
    expect(run('cd /etc', 'cd ~/src', 'pwd')).toBe('/home/user/src')
  })
  it('says what is wrong', () => {
    expect(run('cd nowhere')).toBe('cd: nowhere: No such file or directory')
    expect(run('cd notes.txt')).toBe('cd: notes.txt: Not a directory')
    expect(run('cd src lib')).toBe('cd: too many arguments')
  })
  it('shows the folder in the prompt', () => {
    const { shell, type } = shellWith()
    type('cd src')
    expect(shell.prompt).toBe('user@upskill:~/src$')
  })
})

describe('ls', () => {
  it('lists names, with the hidden ones on request', () => {
    expect(run('ls')).toBe('empty/  log.txt  notes.txt  numbers.txt  src/')
    expect(run('ls -a')).toContain('.hidden')
    expect(run('ls -la')).toMatch(/^drwxr-xr-x user user 4096 .* \.$/m)
    expect(run('ls nothing')).toBe("ls: cannot access 'nothing': No such file or directory")
    expect(run('ls -z')).toBe("ls: invalid option -- 'z'")
  })
  it('writes one name per line into a pipe', () => {
    expect(run('ls | wc -l')).toBe('5')
    expect(run('ls src > list.txt', 'cat list.txt')).toBe('app.js\nlib')
  })
  it('names the folders if there are several', () => {
    expect(run('ls src empty')).toBe('src:\napp.js  lib/\n\nempty:')
    expect(run('ls -R src')).toBe('src:\napp.js  lib/\n\nsrc/lib:\nutil.js')
  })
})

describe('making and removing', () => {
  it('makes folders, and the ones on the way only with -p', () => {
    expect(run('mkdir a/b')).toBe("mkdir: cannot create directory 'a/b': No such file or directory")
    expect(run('mkdir -p a/b/c', 'find a')).toBe('a\na/b\na/b/c')
    expect(run('mkdir src')).toBe("mkdir: cannot create directory 'src': File exists")
    expect(run('mkdir -p site/{css,js}', 'ls site')).toBe('css/  js/')
    expect(run('mkdir My Projects', 'ls -d My Projects')).toBe('My/  Projects/')
    expect(run("mkdir 'My Projects'", 'cd My\\ Projects', 'pwd')).toBe('/home/user/My Projects')
  })
  it('removes only an empty folder with rmdir', () => {
    expect(run('rmdir src')).toBe("rmdir: failed to remove 'src': Directory not empty")
    expect(run('rmdir empty', 'ls -d empty')).toContain('No such file')
  })
  it('rm needs -r for a folder and goes on after an error', () => {
    expect(run('rm src')).toBe("rm: cannot remove 'src': Is a directory")
    expect(run('rm nothing notes.txt', 'ls notes.txt')).toContain('No such file')
    expect(run('rm -r src', 'ls src')).toContain('No such file')
    expect(run('rm -f nothing')).toBe('')
    expect(run('rm -rf /')).toContain('dangerous')
    expect(run('cd src', 'rm -r ../src')).toContain('you are in it')
  })
  it('rm -i waits for an answer', () => {
    const { shell, type } = shellWith()
    type('rm -i notes.txt')
    expect(shell.prompt).toBe("rm: remove file 'notes.txt'? (y/n)")
    type('n')
    expect(shell.files.has('/home/user/notes.txt')).toBe(true)
    type('rm -i notes.txt', 'y')
    expect(shell.files.has('/home/user/notes.txt')).toBe(false)
    expect(shell.prompt).toBe('user@upskill:~$')
  })
})

describe('copying and moving', () => {
  it('takes several sources, if the target is a folder', () => {
    expect(run('cp *.txt empty', 'ls empty')).toBe('log.txt  notes.txt  numbers.txt')
    expect(run('mv notes.txt log.txt empty/', 'ls')).toBe('empty/  numbers.txt  src/')
    expect(run('mv *.txt nowhere')).toBe("mv: target 'nowhere': No such file or directory")
  })
  it('renames, and copies a folder with -r', () => {
    expect(run('mv notes.txt list.txt', 'cat list.txt')).toContain('milk')
    expect(run('cp src copy')).toBe("cp: -r not specified; omitting directory 'src'")
    expect(run('cp -r src copy', 'find copy -type f')).toBe('copy/app.js\ncopy/lib/util.js')
    expect(run('cp -r src src/inner')).toContain('into itself')
    expect(run('cp notes.txt notes.txt')).toContain('are the same file')
  })
  it('asks with -i before it overwrites', () => {
    const { shell, type } = shellWith()
    type('cp -i notes.txt numbers.txt')
    expect(shell.prompt).toBe("cp: overwrite 'numbers.txt'? (y/n)")
    type('n')
    expect(shell.files.text('/home/user/numbers.txt')).toBe('10\n9\n100\n')
  })
  it('makes a link that leads to the file', () => {
    expect(run('ln -s src/app.js app', 'cat app')).toContain('let a')
    expect(run('ln -s src/app.js app', 'ls -l app')).toContain('app -> src/app.js')
  })
})

describe('quotes, variables and patterns', () => {
  it('keeps operators inside quotes as text', () => {
    expect(run('echo "a && b | c > d"')).toBe('a && b | c > d')
    expect(run("echo 'it costs $5'")).toBe('it costs $5')
    expect(run('echo a    b "c    d"')).toBe('a b c    d')
  })
  it('replaces variables, but not in single quotes', () => {
    expect(run('NAME="Ada L"', 'echo "Hi $NAME"')).toBe('Hi Ada L')
    expect(run('NAME=Ada', "echo '$NAME'")).toBe('$NAME')
    expect(run('NAME=Ada', 'echo ${NAME}s')).toBe('Adas')
    expect(run('echo $HOME ~')).toBe('/home/user /home/user')
  })
  it('puts in what a command prints, and sums', () => {
    expect(run('echo "there are $(ls | wc -l) things"')).toBe('there are 5 things')
    expect(run('echo $((2 + 3 * 4)) $((7 / 2))')).toBe('14 3')
    expect(run("echo '10 / 4' | bc -l")).toBe('2.5')
  })
  it('fits patterns to names, and leaves one that fits nothing', () => {
    expect(run('echo *.txt')).toBe('log.txt notes.txt numbers.txt')
    expect(run('echo n?t*')).toBe('notes.txt')
    expect(run('echo src/*.js')).toBe('src/app.js')
    expect(run('echo *.png')).toBe('*.png')
    expect(run('echo "*.txt"')).toBe('*.txt')
  })
  it('names a quote that is not closed', () => {
    expect(run('echo "oops')).toContain('has no partner')
  })
})

describe('joining commands', () => {
  it('goes on only if the one before worked, or failed', () => {
    expect(run('mkdir a && cd a && pwd')).toBe('/home/user/a')
    expect(run('cd nowhere && echo yes')).not.toContain('yes')
    expect(run('cd nowhere || echo no')).toContain('\nno')
    expect(run('false ; echo $?')).toBe('1')
  })
  it('sends output to files', () => {
    expect(run('echo one > a', 'echo two >> a', 'cat a')).toBe('one\ntwo')
    expect(run('sort < numbers.txt')).toBe('10\n100\n9')
    expect(run('cat nothing 2> errors', 'cat errors')).toBe('cat: nothing: No such file or directory')
    expect(run('cat nothing notes.txt 2> /dev/null | head -1')).toBe('milk')
    expect(run('cat nothing > all 2>&1', 'cat all')).toContain('No such file')
  })
  it('empties the file before the command reads it', () => {
    expect(run('sort notes.txt > notes.txt', 'cat notes.txt')).toBe('')
  })
  it('explains a line it cannot read', () => {
    expect(run('| ls')).toBe("bash: syntax error near unexpected token `|'")
    expect(run('ls >')).toBe("bash: syntax error near unexpected token `newline'")
  })
  it('keeps the exit code of every command', () => {
    expect(run('pwd', 'echo $?')).toBe('0')
    expect(run('ls nothing', 'echo $?')).toBe('2')
  })
  it('tells a missing command from a missing file', () => {
    expect(run('lss')).toContain('lss: command not found')
    expect(run('lss', 'echo $?')).toBe('127')
    expect(run('./run.sh')).toBe('bash: ./run.sh: No such file or directory')
  })
})

describe('reading and searching', () => {
  it('prints parts of files', () => {
    expect(run('head -n 2 notes.txt')).toBe('milk\nEggs')
    expect(run('tail -1 log.txt')).toBe('10:03 error again')
    expect(run('tail -n +3 notes.txt')).toBe('bread\nmilk')
    expect(run('head -1 notes.txt numbers.txt')).toBe('==> notes.txt <==\nmilk\n\n==> numbers.txt <==\n10')
    expect(run('head --lines=1 notes.txt')).toBe('milk')
    expect(run('cat -n numbers.txt')).toBe('     1  10\n     2  9\n     3  100')
    expect(run('cat src')).toBe('cat: src: Is a directory')
  })
  it('counts', () => {
    expect(run('wc -l notes.txt')).toBe('4 notes.txt')
    expect(run('wc notes.txt numbers.txt')).toBe(' 4  4 21 notes.txt\n 3  3  9 numbers.txt\n 7  7 30 total')
  })
  it('greps files, folders and pipes', () => {
    expect(run('grep error log.txt')).toBe('10:03 error again')
    expect(run('grep -in error log.txt')).toBe('1:10:01 ERROR disk full\n3:10:03 error again')
    expect(run('grep -r TODO src')).toBe('src/app.js:// TODO: tidy\nsrc/lib/util.js:// TODO: test')
    expect(run('grep -rl TODO .')).toBe('./src/app.js\n./src/lib/util.js')
    expect(run('cat log.txt | grep -v -i error')).toBe('10:02 INFO ok')
    expect(run('grep -c milk notes.txt')).toBe('2')
    expect(run("grep -E 'milk|bread' notes.txt | wc -l")).toBe('3')
    expect(run("grep -oE '[0-9]+:[0-9]+' log.txt | head -1")).toBe('10:01')
    expect(run('grep nothing notes.txt', 'echo $?')).toBe('1')
    expect(run('grep TODO src')).toBe('grep: src: Is a directory')
  })
  it('finds by name and type', () => {
    expect(run("find . -name '*.js'")).toBe('./src/app.js\n./src/lib/util.js')
    expect(run('find src -type d')).toBe('src\nsrc/lib')
    expect(run('find . -empty')).toBe('./empty')
    expect(run("find . -name '*.js' -not -path '*lib*'")).toBe('./src/app.js')
    expect(run("find src -name '*.js' -exec wc -l {} \\;")).toBe('2 src/app.js\n1 src/lib/util.js')
    expect(run("find src -name '*.js' -exec wc -l {} + | tail -1")).toBe('3 total')
    expect(run("find . -name '*.txt' -delete", 'ls')).toBe('empty/  src/')
  })
})

describe('filters', () => {
  it('sorts and counts repeats', () => {
    expect(run('sort -n numbers.txt')).toBe('9\n10\n100')
    expect(run('sort -rn numbers.txt | head -1')).toBe('100')
    expect(run('sort notes.txt | uniq -c | sort -rn | head -1')).toBe('      2 milk')
    expect(run('uniq notes.txt | wc -l')).toBe('4')
  })
  it('takes columns and changes letters', () => {
    expect(run("cut -d ' ' -f 1,2 log.txt")).toBe('10:01 ERROR\n10:02 INFO\n10:03 error')
    expect(run('cut -c 1-2 notes.txt | head -1')).toBe('mi')
    expect(run("echo hello | tr 'a-z' 'A-Z'")).toBe('HELLO')
    expect(run("echo 'a   b' | tr -s ' '")).toBe('a b')
    expect(run('echo 1-2-3 | tr -d -- -')).toBe('123')
  })
  it('edits lines with sed', () => {
    expect(run("echo 'a a' | sed 's/a/b/'")).toBe('b a')
    expect(run("echo 'a a' | sed 's/a/[&]/g'")).toBe('[a] [a]')
    expect(run("echo 'ab' | sed -E 's/(a)(b)/\\2\\1/'")).toBe('ba')
    expect(run("sed -n '2,3p' notes.txt")).toBe('Eggs\nbread')
    expect(run("sed '$d' numbers.txt")).toBe('10\n9')
    expect(run("sed -i 's/milk/tea/' notes.txt", 'head -1 notes.txt')).toBe('tea')
  })
  it('writes on the way, compares, and passes words on', () => {
    expect(run('echo hi | tee a b', 'cat a b')).toBe('hi\nhi')
    expect(run('cp notes.txt b.txt', "sed -i 's/Eggs/Ham/' b.txt", 'diff notes.txt b.txt')).toBe('2c2\n< Eggs\n---\n> Ham')
    expect(run('diff notes.txt notes.txt')).toBe('')
    expect(run("find . -name '*.js' | xargs grep -l tidy")).toBe('./src/app.js')
    expect(run('echo a b | xargs -n 1 echo x')).toBe('x a\nx b')
  })
})

describe('rights', () => {
  it('keeps what nobody may read or change', () => {
    expect(run('chmod u-w notes.txt', 'echo x > notes.txt')).toBe('bash: notes.txt: Permission denied')
    expect(run('chmod 000 notes.txt', 'cat notes.txt')).toBe('cat: notes.txt: Permission denied')
    expect(run('chmod 754 notes.txt', 'ls -l notes.txt')).toMatch(/^-rwxr-xr--/)
    expect(run('touch /etc/x')).toContain('Permission denied')
  })
})

describe('scripts', () => {
  const SCRIPT = 'echo "echo Hi \\$1" > hi.sh'
  it('needs the right to run', () => {
    expect(run(SCRIPT, './hi.sh')).toBe('bash: ./hi.sh: Permission denied')
    expect(run(SCRIPT, './hi.sh', 'echo $?')).toBe('126')
    expect(run(SCRIPT, 'chmod +x hi.sh', './hi.sh Ada')).toBe('Hi Ada')
    expect(run(SCRIPT, 'bash hi.sh Ada')).toBe('Hi Ada')
  })
  it('runs in its own shell, except with source', () => {
    const files = { '/home/user/go.sh': 'X=1\ncd /etc' }
    expect(shellWith(files).type('bash go.sh', 'echo "$X $(pwd)"')).toBe(' /home/user')
    expect(shellWith(files).type('source go.sh', 'echo "$X $(pwd)"')).toBe('1 /etc')
  })
  it('gets only the exported variables', () => {
    const files = { '/home/user/show.sh': 'echo "[$A][$B]"' }
    expect(shellWith(files).type('A=1', 'export B=2', 'bash show.sh')).toBe('[][2]')
  })
  it('stops at exit', () => {
    const { shell, type } = shellWith({ '/home/user/stop.sh': 'echo one\nexit 3\necho two' })
    expect(type('bash stop.sh')).toBe('one')
    expect(shell.status).toBe(3)
    expect(type('echo still here')).toBe('still here')
  })
})

describe('the shell itself', () => {
  it('uses aliases', () => {
    expect(run("alias ll='ls -a'", 'll src')).toBe('./  ../  app.js  lib/')
    expect(run("alias ls='ls -a'", 'ls src')).toContain('app.js')
    expect(run("alias ll='ls -a'", 'type ll cd ls')).toBe("ll is aliased to `ls -a'\ncd is a shell builtin\nls is /usr/bin/ls")
  })
  it('finds programs through PATH', () => {
    expect(run('which ls')).toBe('/usr/bin/ls')
    expect(run('PATH=/nowhere', 'ls')).toContain('command not found')
    expect(run('PATH=/nowhere', 'echo fine')).toBe('fine')
  })
  it('tests conditions', () => {
    expect(run('[ -f notes.txt ] && echo yes')).toBe('yes')
    expect(run('test -d notes.txt || echo no')).toBe('no')
    expect(run('[ ! -e nothing ] && echo free')).toBe('free')
    expect(run('[ 3 -gt 2 ] && echo more')).toBe('more')
  })
  it('compiles and runs the C++ course\'s programs', () => {
    const files = { '/home/user/main.cpp': '// __OUTPUT__: Hello\\nWorld\nint main() {}', '/home/user/Makefile': 'game: main.cpp\n\tg++ -Wall main.cpp -o game\nclean:\n\trm game' }
    expect(shellWith(files).type('g++ -std=c++20 main.cpp -o game && ./game')).toBe('Hello\nWorld')
    expect(shellWith(files).type('make', './game')).toBe('Hello\nWorld')
    expect(shellWith(files).type('make clean')).toContain('Error 1')
  })
  it('completes names', () => {
    const { shell } = shellWith()
    expect(shell.complete('cat no').line).toBe('cat notes.txt ')
    expect(shell.complete('cat n')).toEqual({ line: 'cat n', choices: ['notes.txt', 'numbers.txt'] })
    expect(shell.complete('cd sr').line).toBe('cd src/')
    expect(shell.complete('cat ~/src/a').line).toBe('cat ~/src/app.js ')
    expect(shell.complete('mkd').line).toBe('mkdir ')
  })
  it('explains every command', () => {
    for (const [name, { help, manual }] of COMMANDS) {
      expect(help, name).toBeTruthy()
      expect(manual, name).toBeTruthy()
    }
    expect(run('man ls')).toContain('-a')
    expect(run('ls --help')).toContain('-a')
    expect(run('man nothing')).toBe('man: No manual entry for nothing')
  })
})
