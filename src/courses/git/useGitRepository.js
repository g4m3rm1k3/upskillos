// Gives a Git view (terminal, editor panel, graph) its practice repository. Views with the same
// instanceId share one, so a lesson can continue the project from the lesson before it, and a
// change made in one view shows in the others. Without an instanceId a view has its own.
// With `practice` they open one of PRACTICES, which the views of that practice share.
import { useCallback, useEffect, useState } from 'react'
import { runCommandLine } from '../../engines/git/commands'
import { GitError, GitRepository } from '../../engines/git/repository'
import { PRACTICES } from './practices/index.js'

const DEFAULT_FILES = { 'game-design.txt': 'Dungeon Explorer\n\nA top-down adventure game.' }

const shared = new Map()   // instanceId -> project

/** A repository with these files in its working folder, after running the setup commands. */
export function createRepository(files, setup = []) {
  const git = new GitRepository()
  for (const [name, content] of Object.entries(files)) git.writeFile(name, content)
  for (const command of setup) runCommandLine(git, command)
  return git
}

function projectFor({ instanceId, initialFiles = DEFAULT_FILES, practice: practiceId }) {
  const practice = PRACTICES[practiceId], key = practice ? practiceId : instanceId
  if (shared.has(key)) return shared.get(key)
  const create = () => createRepository(practice?.files ?? initialFiles, practice?.setup)
  const project = { git: create(), create, views: new Set() }
  if (key) shared.set(key, project)
  return project
}

export function useGitRepository(params) {
  const [project] = useState(() => projectFor(params))
  const [, setVersion] = useState(0)

  useEffect(() => {
    const redraw = () => setVersion(version => version + 1)
    project.views.add(redraw)
    return () => project.views.delete(redraw)
  }, [project])

  /** Call after changing the repository, to redraw every view of it. */
  const refresh = useCallback(() => project.views.forEach(redraw => redraw()), [project])

  /** Does something to the repository and redraws. Returns Git's message if Git refuses, else null. */
  const attempt = useCallback((action) => {
    try {
      action()
      return null
    } catch (error) {
      if (!(error instanceof GitError)) throw error
      return error.message
    } finally {
      refresh()
    }
  }, [refresh])

  /** Puts the repository back as it was when the view first opened. */
  const restart = useCallback(() => {
    project.git = project.create()
    refresh()
  }, [project, refresh])

  return { git: project.git, refresh, attempt, restart }
}
