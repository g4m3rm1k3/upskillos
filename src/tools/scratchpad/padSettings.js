// Settings the scratchpad and its hooks share: where diagram files live, the
// localStorage keys, the window's size limits, and safe localStorage access.

export const DEV_FS_API = '/api/dev-fs'
export const DEFAULT_DIAGRAMS_DIR = 'src/courses/geometry/diagrams'

export const LINES_KEY  = 'oc-pad-lines'
export const SHAPES_KEY = 'oc-pad-shapes'
export const SELECTED_SHAPE_KEY = 'oc-pad-selected-shape-id'
export const SIZE_KEY   = 'oc-pad-size'
export const GRID_KEY   = 'oc-pad-grid'
// Bumped from the old quick-doodle defaults (680x520) — Scratchpad now also
// has to fit a file bar, shape panel, and an optional code pane, none of
// which existed when those numbers were picked.
export const MIN_W = 300, MIN_H = 220, DEFAULT_W = 960, DEFAULT_H = 680
export const SNAP_MARGIN = 80

// ─── Storage ────────────────────────────────────────────────────────────────

export const load=(k,fb)=>{try{return JSON.parse(localStorage.getItem(k)??'null')??fb}catch{return fb}}
export const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
