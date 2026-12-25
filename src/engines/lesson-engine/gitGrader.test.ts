import { describe, expect, it } from 'vitest'
import { commandLines, gitTranscript, parseGitSpec, runGitTests } from './gitGrader'
import { parseLesson } from './parser'

const SETUP = `echo "hello" > readme.md
git add readme.md
git commit -m "Add readme"`

describe('parseGitSpec', () => {
  it('splits setup, then and compare lines', () => {
    const spec = parseGitSpec(`${SETUP}\n# note\ncompare: branches files\nthen: git switch main`)
    expect(spec.setup).toHaveLength(3)
    expect(spec.compare).toEqual(['branches', 'files'])
    expect(spec.then).toEqual(['git switch main'])
  })
  it('skips blank lines and comments in commands', () => {
    expect(commandLines('# hi\n\ngit status\n  ')).toEqual(['git status'])
  })
})

describe('runGitTests', () => {
  const ANSWER = 'git switch -c feature\necho "more" >> readme.md\ngit commit -am "Extend readme"'
  it('passes the same result reached another way', async () => {
    const r = await runGitTests('git checkout -b feature\necho "more" >> readme.md\ngit add .\ngit commit -m "Extend readme"', SETUP, ANSWER)
    expect(r.filter(x => !x.passed)).toEqual([])
  })
  it('names a missing branch and a wrong commit message', async () => {
    const r = await runGitTests('echo "more" >> readme.md\ngit commit -am "stuff"', SETUP, ANSWER)
    const detail = r.filter(x => !x.passed).map(x => x.detail).join('\n')
    expect(detail).toContain('branch feature is missing')
    expect(detail).toContain('branch main has commits "stuff", "Add readme"; the answer has "Add readme"')
  })
  it('reports a command Git refuses', async () => {
    const r = await runGitTests('git switch nowhere', SETUP, ANSWER)
    expect(r[0]).toMatchObject({ label: 'Every command runs', passed: false })
    expect(r[0].detail).toContain('git switch nowhere')
  })
  it('tells merge from rebase by the merge commit', async () => {
    const setup = `${SETUP}\ngit switch -c side\necho "s" > s.txt\ngit add s.txt\ngit commit -m "Side"\ngit switch main\necho "m" > m.txt\ngit add m.txt\ngit commit -m "Main"\ncompare: branches`
    const r = await runGitTests('git merge side -m "Merge side"', setup, 'git rebase side')
    expect(r.find(x => !x.passed)?.detail).toContain('(merging "Side")')
  })
  it('compares the staging area', async () => {
    const r = await runGitTests('echo "x" > a.txt', `${SETUP}\ncompare: staged`, 'echo "x" > a.txt\ngit add a.txt')
    expect(r.find(x => !x.passed)?.detail).toContain('missing staged new file: a.txt')
  })
})

describe('remote and tags', () => {
  it('needs -u for an upstream, as in Git: naming the branch pushes without setting one', async () => {
    const setup = `${SETUP}\ngit switch -c f\ncompare: remote`
    const r = await runGitTests('git push origin f', setup, 'git push -u origin f')
    expect(r.find(x => !x.passed)?.detail).toContain('branches tracking the server: missing f')
  })
  it('tells an annotated tag from a lightweight one', async () => {
    const r = await runGitTests('git tag v1', `${SETUP}\ncompare: tags`, 'git tag -a v1 -m "One"')
    expect(r.find(x => !x.passed)?.detail).toContain('lightweight')
  })
})

describe('hashes', () => {
  it('are the same on every build, so a hash read in the transcript can be typed', async () => {
    const setup = `${SETUP}\necho "2" > two.txt\ngit add two.txt\ngit commit -m "Two"`
    const shown = gitTranscript('git log --oneline', setup).text
    const hash = shown.match(/([0-9a-f]{7}) Add readme/)![1]
    const r = await runGitTests(`git revert ${hash} --no-edit`, setup, 'git revert HEAD~1 --no-edit')
    expect(r.filter(x => !x.passed)).toEqual([])
  })
})

describe('parser: ```test git', () => {
  it('sets testKind git', () => {
    const md = '---\nseries: s\nlevel: 0\ntitle: T\nlang: bash\n---\n\n## Challenge: c\n\nDo it.\n\n```challenge bash\n# commands\n```\n\n```test git\ngit status\n```\n\n```solution\ngit status\n```\n'
    const step = parseLesson(md).steps.find(s => s.challenge)!
    expect(step.testKind).toBe('git')
    expect(step.solution).toContain('git status')
  })
})
