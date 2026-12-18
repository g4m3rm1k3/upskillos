import type { Segment } from './playerLogic.ts'

export interface SeriesLesson { id: string; title: string; segments: Segment[]; checkpoints: { id: string; label: string }[] }
export interface SeriesEntry { id: string; lesson: SeriesLesson }

/**
 * A series from the files `import.meta.glob` found, in file-name order.
 * The part of the name that `pattern` captures is the lesson's id in the URL, so a published file keeps its name.
 */
export function seriesFrom(found: Record<string, SeriesLesson>, pattern: RegExp): SeriesEntry[] {
  return Object.keys(found).sort().map(file => {
    const id = file.match(pattern)?.[1]
    if (!id) throw new Error(`${file} does not fit the series' file names (${pattern})`)
    return { id, lesson: found[file] }
  })
}
