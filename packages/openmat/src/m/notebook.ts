// Notebook cells: the same interpreter, returning lines and variable names.
import { executeScript } from './run.js'
import type { EngineExtension } from '../types.js'

export function runOpenMatScript(source: string, options: { sliderOverrides?: Record<string, number>; extensions?: EngineExtension[]; preludes?: string[] } = {}): {
  logs: string[]
  figureJson: string | null
  variables: string[]
} {
  const result = executeScript(source, {
    controlValues: options.sliderOverrides ?? {},
    extensions: options.extensions ?? [],
    preludes: options.preludes ?? [],
  })
  return {
    logs: result.output ? result.output.split('\n') : [],
    figureJson: result.figureJson,
    variables: (result.workspace ?? []).map(w => w.name),
  }
}
