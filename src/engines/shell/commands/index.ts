// Every command of the practice terminal. To add one, write it in one of these files: `help` is its
// line in the list that `help` prints, and `manual` is what `man` prints.
import type { ShellCommand } from '../shell'
import { BUILD_COMMANDS } from './build'
import { CHANGE_COMMANDS } from './change'
import { FILTER_COMMANDS } from './filters'
import { LIST_COMMANDS } from './list'
import { SESSION_COMMANDS } from './session'
import { TEXT_COMMANDS } from './text'

export const COMMANDS = new Map<string, ShellCommand>(
  [LIST_COMMANDS, CHANGE_COMMANDS, TEXT_COMMANDS, FILTER_COMMANDS, SESSION_COMMANDS, BUILD_COMMANDS].flatMap((table) => Object.entries(table)),
)
