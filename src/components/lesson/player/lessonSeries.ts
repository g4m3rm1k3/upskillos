import { filesOf, type Files, type Language, type Segment } from './playerLogic.ts'

export interface SeriesLesson { id: string; title: string; series: { id: string; title: string }; language?: Language; segments: Segment[]; checkpoints: { id: string; label: string }[] }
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

/** A page challenge's checks and help, kept beside the lessons: see the `challenges` folder of each lab. */
export interface ChallengeHelp extends Pick<Segment, 'hint' | 'why' | 'checks' | 'checkOptions'> {
  /** The answer, as changes to the starting code: [tab, what to find, what to put there]. */
  answer: [tab: string, find: string, put: string][]
}

/** Makes each change, which must fit in exactly one place. */
export function solve(start: Files, answer: ChallengeHelp['answer']): Files {
  return answer.reduce((files, [tab, find, put]) => {
    const parts = files[tab].split(find)
    if (parts.length !== 2) throw new Error(`“${find}” is in the starting code ${parts.length - 1} times, not once`)
    return { ...files, [tab]: parts.join(put) }
  }, start)
}

/** Adds the checks, hint, answer and reason to each challenge. `help` is keyed by '<lesson id in the URL> <challenge id>'. */
export function withChallenges(series: SeriesEntry[], help: Record<string, ChallengeHelp>): SeriesEntry[] {
  return series.map(entry => ({
    ...entry,
    lesson: {
      ...entry.lesson,
      segments: entry.lesson.segments.map(segment => {
        const found = segment.type === 'challenge' && help[`${entry.id} ${segment.id}`]
        if (!found) return segment
        const { answer, ...rest } = found
        const solved = solve(filesOf(segment, entry.lesson.language) ?? {}, answer)
        const changed = [...new Set(answer.map(([tab]) => tab))]
        const solution = changed.map(tab => (changed.length > 1 ? `${tab.toUpperCase()}\n${solved[tab]}` : solved[tab])).join('\n\n')
        return { ...segment, ...rest, solvedFiles: solved, solution }
      }),
    },
  }))
}
