// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import { EXAMPLES } from './examples.ts'
import { buildRunnableHtml } from './runJavaScript.ts'
import { DEFAULT_PROJECT, transpileProject } from './transpiler.ts'
import type { Project } from './types.ts'

/** Runs the preview page's own script against its own HTML, and returns what it sent to the app. */
function run(project: Project) {
  const { code, diagnostics } = transpileProject({ ...project, target: 'javascript' })
  expect(diagnostics.filter(d => d.level === 'error')).toEqual([])
  const page = new DOMParser().parseFromString(buildRunnableHtml({ html: project.html, code }), 'text/html')
  const sent: { type: string; value: string }[] = []
  const quiet = { log: vi.fn(), warn: vi.fn(), error: vi.fn() }
  new Function('document', 'parent', 'window', 'console', page.querySelector('script')!.textContent!)(
    page, { postMessage: (message: { type: string; value: string }) => sent.push(message) }, window, quiet,
  )
  return { page, sent }
}

const runnable = [DEFAULT_PROJECT, ...EXAMPLES.map(example => example.project)].filter(p => p.target !== 'python')

it.each(runnable.map(p => [p.name, p] as const))('runs "%s" without an error', (_name, project) => {
  expect(run(project).sent.filter(message => message.type === 'error')).toEqual([])
})

it('prints and reacts to clicks in the starter project', () => {
  const { page, sent } = run(DEFAULT_PROJECT)
  expect(sent.map(message => message.value)).toEqual(['Ada (0 pts)'])
  page.querySelector<HTMLButtonElement>('#scoreButton')!.click()
  expect(page.querySelector('#message')!.textContent).toBe('Ada: 1')
})

it('keeps a closing script tag in a string from ending the script', () => {
  expect(buildRunnableHtml({ code: 'console.log("</script>")' }).match(/<\/script>/g)).toHaveLength(1)
})
