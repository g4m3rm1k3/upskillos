import { describe, expect, it } from 'vitest'
import { guessMain, isFunctionFile, isProjectFile, stripCommonRoot } from './files'

describe('project files from disk', () => {
  it('keeps MATLAB and data files, skips the rest', () => {
    expect(['a.m', 'd/loads.CSV', 'r.mat', 'pic.png', 'model.slx'].filter(isProjectFile)).toEqual(['a.m', 'd/loads.CSV', 'r.mat'])
  })

  it('drops the picked folder name so paths are relative to the project', () => {
    const m = stripCommonRoot(['bracket/main.m', 'bracket/lib/f.m'])
    expect([...m.values()]).toEqual(['main.m', 'lib/f.m'])
    expect([...stripCommonRoot(['main.m', 'f.m']).values()]).toEqual(['main.m', 'f.m'])
  })

  it('tells function files from scripts, past leading comments', () => {
    expect(isFunctionFile('% beam deflection\n\nfunction d = f(x)\nd = x;\nend')).toBe(true)
    expect(isFunctionFile('% analysis\nclear; clc;\nx = 1;')).toBe(false)
  })

  it('picks the main script: main*.m first, then run*.m, never a function file', () => {
    const script = 'x = 1;'
    const fn = 'function y = f(x)\ny = x;\nend'
    expect(guessMain({ 'lib/f.m': fn, 'analysis.m': script, 'main_analysis.m': script })).toBe('main_analysis.m')
    expect(guessMain({ 'run_all.m': script, 'plot_it.m': script })).toBe('run_all.m')
    expect(guessMain({ 'lib/f.m': fn, 'data/x.csv': '1,2' })).toBeNull()
  })
})
