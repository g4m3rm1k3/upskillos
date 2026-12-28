// Where a ```figure fence's name is found (see ../figures.js). Modules load only when a step
// that shows one of their figures is opened.
//
//   aml/<Export>                     this folder's aml.jsx (Applied Machine Learning series)
//   frontier/<Export>                this folder's frontier.jsx (Frontier series)
//   git/<Export>                     this folder's git.jsx (commits, branches, merging, undoing)
//   react/<Export>                   this folder's react.jsx (which components are described again)
//   sheet/<Export>                   this folder's sheet.jsx (cells, the arrows between them, an order for them)
//   shell/<Export>                   this folder's shell.jsx (terminal, folders, PATH, environment)
//   swe/<Export>                     this folder's swe.jsx (Software Engineering series)
//   uml/<Export>                     this folder's uml.jsx (class and sequence diagrams)
//   web/<Export>                     this folder's web.jsx (boxes, rows, grids, colours, which rule wins)
//   ml-lab/<lab folder>/<Export>     a Machine Learning Lab figure, e.g. ml-lab/l01-foundations/WeightedSum
const OWN = {
  aml: () => import('./aml.jsx'),
  dice: () => import('./dice.jsx'),
  'dice-start': () => import('./dicePreview.jsx'),
  frontier: () => import('./frontier.jsx'),
  git: () => import('./git.jsx'),
  react: () => import('./react.jsx'),
  sheet: () => import('./sheet.jsx'),
  shell: () => import('./shell.jsx'),
  swe: () => import('./swe.jsx'),
  uml: () => import('./uml.jsx'),
  web: () => import('./web.jsx'),
};
const ML_LAB = import.meta.glob('../../ml-lab/labs/*/figures.jsx');

// name → { load, exportName }, or null when the name points nowhere.
export function resolveFigure(name) {
  const parts = String(name).split('/');
  if (parts[0] === 'ml-lab' && parts.length === 3) {
    const load = ML_LAB[`../../ml-lab/labs/${parts[1]}/figures.jsx`];
    return load ? { load, exportName: parts[2] } : null;
  }
  if (parts.length === 2 && OWN[parts[0]]) return { load: OWN[parts[0]], exportName: parts[1] };
  return null;
}
