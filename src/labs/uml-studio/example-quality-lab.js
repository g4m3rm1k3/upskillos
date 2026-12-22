// The Quality Lab's design: the classes it keeps track of, its analyses, and its components.
// Built to Requirements Studio's Quality Lab example (qualityLabDoc), whose stories (US) and
// requirements (FR) each element serves. Positions are set by hand, for reading.
import { docOf } from './model.js'

const a = (vis, name, type) => ({ vis, name, type })
const o = (vis, name, params, ret) => ({ vis, name, params, ret })
const v = name => ({ vis: '', name, type: '' })
const cls = (id, name, rest) => ({ id, name, stereo: '', attrs: [], ops: [], serves: '', note: '', x: 0, y: 0, ...rest })
const rel = (id, from, to, kind, label = '', fromMult = '', toMult = '') => ({ id, from, to, kind, label, fromMult, toMult })

export function qualityLabDesign() {
  const data = {
    id: 'd1', kind: 'class', name: 'Quality data: classes',
    nodes: [
      cls('n1', 'Template', { serves: 'US-13, FR-01', attrs: [a('-', 'name', 'Text'), a('-', 'itemWord', 'Text'), a('-', 'tags', 'Text[*]')], note: 'Machined part: item word “part”, tags operator, machine, gauge, lot.' }),
      cls('n2', 'Item', { serves: 'US-01, US-05, US-14, FR-14, FR-26', attrs: [a('-', 'number', 'Text'), a('-', 'name', 'Text'), a('-', 'revision', 'Text')], ops: [o('+', 'worstFirst', '', 'Characteristic[*]')] }),
      cls('n3', 'Characteristic', { serves: 'US-01, US-03, FR-02, FR-08', attrs: [a('-', 'balloon', 'Text'), a('-', 'description', 'Text'), a('-', 'nominal', 'Number'), a('-', 'critical', 'Boolean'), a('-', 'subgroupSize', 'Integer'), a('-', 'rules', 'NelsonRule[*]')], ops: [o('+', 'chartKind', '', 'ChartKind'), o('+', 'status', '', 'Status')], note: 'chartKind: size 1 → Individuals and Moving Range; 2–9 → X-bar and R; 10 or more → X-bar and S.' }),
      cls('n4', 'SpecificationLimits', { serves: 'FR-03, FR-05', attrs: [a('-', 'lower', 'Number [0..1]'), a('-', 'upper', 'Number [0..1]'), a('-', 'drawingRevision', 'Text')], ops: [o('+', 'contains', 'value: Number', 'Boolean')], note: 'Either limit may be missing: a one-sided tolerance (RULE-03).' }),
      cls('n5', 'Stage', { serves: 'US-07, FR-18', attrs: [a('-', 'startsAt', 'DateTime'), a('-', 'reason', 'Text')], ops: [] }),
      cls('n6', 'ControlLimits', { serves: 'FR-09', attrs: [a('-', 'centre', 'Number'), a('-', 'lower', 'Number'), a('-', 'upper', 'Number'), a('-', 'spreadCentre', 'Number'), a('-', 'spreadUpper', 'Number'), a('-', 'heldOn', 'Date')], ops: [], note: 'Held, not recalculated as readings arrive (RULE-02).' }),
      cls('n7', 'Subgroup', { serves: 'US-02, FR-04', attrs: [a('-', 'takenAt', 'DateTime'), a('-', 'operator', 'Text'), a('-', 'machine', 'Text'), a('-', 'gauge', 'Text'), a('-', 'lot', 'Text')], ops: [o('+', 'mean', '', 'Number'), o('+', 'range', '', 'Number')] }),
      cls('n8', 'Measurement', { serves: 'FR-04, FR-05, FR-06', attrs: [a('-', 'value', 'Number'), a('-', 'outOfTolerance', 'Boolean')], ops: [o('+', 'correct', 'value: Number, by: Text, why: Text', 'Correction')] }),
      cls('n9', 'Correction', { serves: 'FR-07', attrs: [a('-', 'originalValue', 'Number'), a('-', 'by', 'Text'), a('-', 'at', 'DateTime'), a('-', 'why', 'Text')], ops: [], note: 'A reading is never changed silently (RULE-05).' }),
      cls('n10', 'Note', { serves: 'US-07, FR-17', attrs: [a('-', 'text', 'Text'), a('-', 'by', 'Text'), a('-', 'at', 'DateTime')], ops: [] }),
      cls('n11', 'Signal', { serves: 'US-03, FR-09', attrs: [a('-', 'rule', 'NelsonRule')], ops: [o('+', 'describe', '', 'Text')] }),
      cls('n12', 'ColumnMatching', { serves: 'US-06, FR-15, FR-16', attrs: [a('-', 'columns', 'Text[*]'), a('-', 'shape', 'FileShape'), a('-', 'balloonColumn', 'Text'), a('-', 'valueColumn', 'Text'), a('-', 'timeColumn', 'Text')], ops: [o('+', 'fits', 'header: Text[*]', 'Boolean')] }),
      cls('n13', 'NelsonRule', { stereo: 'enumeration', attrs: ['BeyondLimits', 'NineOnOneSide', 'SixTrending', 'FourteenAlternating', 'TwoOfThreeBeyondTwoSigma', 'FourOfFiveBeyondOneSigma', 'FifteenWithinOneSigma', 'EightBeyondOneSigma'].map(v) }),
      cls('n14', 'ChartKind', { stereo: 'enumeration', attrs: ['IndividualsMovingRange', 'XbarR', 'XbarS'].map(v) }),
      cls('n15', 'Status', { stereo: 'enumeration', attrs: ['NoData', 'Preliminary', 'Stable', 'Signal'].map(v) }),
      cls('n16', 'FileShape', { stereo: 'enumeration', attrs: ['Long', 'Wide'].map(v) }),
    ],
    edges: [
      rel('e1', 'n2', 'n1', 'association', 'is made from', '0..*', '1'),
      rel('e2', 'n2', 'n3', 'composition', '', '1', '1..*'),
      rel('e3', 'n3', 'n4', 'composition', '', '1', '1'),
      rel('e4', 'n3', 'n5', 'composition', '', '1', '1..*'),
      rel('e5', 'n5', 'n6', 'composition', '', '1', '0..1'),
      rel('e6', 'n3', 'n7', 'composition', '', '1', '0..*'),
      rel('e7', 'n7', 'n8', 'composition', '', '1', '1..*'),
      rel('e8', 'n8', 'n9', 'composition', '', '1', '0..*'),
      rel('e9', 'n7', 'n10', 'composition', '', '1', '0..*'),
      rel('e10', 'n7', 'n11', 'composition', '', '1', '0..*'),
      rel('e11', 'n5', 'n7', 'association', 'starts at', '0..1', '1'),
      rel('e12', 'n2', 'n12', 'association', 'remembers', '1', '0..*'),
      rel('e13', 'n11', 'n13', 'dependency', 'name the rule broken'),
      rel('e14', 'n3', 'n14', 'dependency', 'pick its chart'),
      rel('e15', 'n3', 'n15', 'dependency', 'report its state'),
      rel('e16', 'n12', 'n16', 'dependency', 'read the file'),
    ],
  }

  const analyses = {
    id: 'd2', kind: 'class', name: 'Analyses: classes',
    nodes: [
      cls('n20', 'Analysis', { stereo: 'interface', serves: 'FR-21, FR-23', ops: [o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')], note: 'Every analysis can be re-run without the excluded rows, and explains its own result.' }),
      cls('n21', 'ControlChart', { serves: 'US-03, FR-08, FR-09', attrs: [a('-', 'kind', 'ChartKind'), a('-', 'rules', 'NelsonRule[*]')], ops: [o('+', 'limits', 'baseline: Subgroup[*]', 'ControlLimits'), o('+', 'signals', 'limits: ControlLimits', 'Signal[*]'), o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')] }),
      cls('n22', 'CapabilityStudy', { serves: 'US-04, FR-10, FR-11, FR-12, FR-13', attrs: [a('-', 'limits', 'SpecificationLimits')], ops: [o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')] }),
      cls('n23', 'Capability', { serves: 'US-04, FR-10', attrs: [a('-', 'cp', 'Number [0..1]'), a('-', 'cpk', 'Number [0..1]'), a('-', 'pp', 'Number'), a('-', 'ppk', 'Number'), a('-', 'cpkInterval', 'Range'), a('-', 'ppm', 'Number'), a('-', 'preliminary', 'Boolean'), a('-', 'normalityP', 'Number')], ops: [], note: 'cp and cpk are empty when the data has signals (RULE-01).' }),
      cls('n24', 'GaugeStudy', { serves: 'US-08, FR-19', attrs: [a('-', 'parts', 'Integer'), a('-', 'operators', 'Integer'), a('-', 'trials', 'Integer')], ops: [o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')] }),
      cls('n25', 'GroupComparison', { serves: 'US-09, FR-20', attrs: [a('-', 'response', 'Text'), a('-', 'groupBy', 'Text')], ops: [o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')], note: 'Two groups: Welch t-test. Three or more: one-way ANOVA with Tukey.' }),
      cls('n26', 'FactorialExperiment', { serves: 'US-12, FR-24, FR-25', attrs: [a('-', 'factors', 'Factor[*]'), a('-', 'replicates', 'Integer'), a('-', 'fraction', 'Integer')], ops: [o('+', 'plan', '', 'Run[*]'), o('+', 'run', 'rows: Row[*]', 'Result'), o('+', 'explain', 'result: Result', 'Text')] }),
      cls('n27', 'Selection', { serves: 'US-11, FR-22, FR-23', attrs: [a('-', 'selected', 'Row[*]'), a('-', 'excluded', 'Row[*]')], ops: [o('+', 'select', 'rows: Row[*]', ''), o('+', 'exclude', 'rows: Row[*]', '')], note: 'One per open table; every chart and the table follow it.' }),
    ],
    edges: [
      rel('e20', 'n21', 'n20', 'realization'),
      rel('e21', 'n22', 'n20', 'realization'),
      rel('e22', 'n24', 'n20', 'realization'),
      rel('e23', 'n25', 'n20', 'realization'),
      rel('e24', 'n26', 'n20', 'realization'),
      rel('e25', 'n22', 'n23', 'association', 'produces', '1', '1'),
      rel('e26', 'n22', 'n21', 'dependency', 'check the data is stable'),
      rel('e27', 'n20', 'n27', 'dependency', 'leave out excluded rows'),
    ],
  }

  const parts = {
    id: 'd3', kind: 'component', name: 'Quality Lab: components',
    nodes: [
      { id: 'n30', name: 'Part workspace', stereo: 'component', x: 40, y: 60, does: 'Parts, their characteristics and status tiles; records checks at the machine.', tech: 'React', serves: 'US-01, US-02, US-05, FR-02, FR-04, FR-14' },
      { id: 'n31', name: 'Chart workspace', stereo: 'component', x: 40, y: 330, does: 'Control charts, capability, linked charts and the table, all following one selection.', tech: 'React, SVG', serves: 'US-03, US-04, US-11, FR-08, FR-22' },
      { id: 'n32', name: 'Statistics engine', stereo: 'component', x: 420, y: 200, does: 'Computes limits, signals, capability, tests and gauge studies; each method tested against reference data.', tech: 'JavaScript, shared with the Statistics Lab', serves: 'FR-09, FR-10, FR-11, FR-12, FR-13, FR-19, FR-20', note: 'Why JavaScript: a reading is judged the moment it is typed, and Python takes seconds to load. Python re-checks these results.' },
      { id: 'n33', name: 'Python worker', stereo: 'component', x: 800, y: 330, does: 'Fits regression and experiment models, and re-checks the engine’s results.', tech: 'Pyodide: SciPy, statsmodels', serves: 'FR-24, FR-25' },
      { id: 'n34', name: 'Explainer', stereo: 'component', x: 420, y: 470, does: 'Turns each result into plain words and a next step.', tech: 'JavaScript', serves: 'US-10, FR-21' },
      { id: 'n35', name: 'Selection store', stereo: 'component', x: 420, y: 650, does: 'Holds the selected and excluded rows; every chart and analysis reads it.', tech: 'One flag per row', serves: 'FR-22, FR-23' },
      { id: 'n36', name: 'Importer', stereo: 'component', x: 800, y: 60, does: 'Reads CSV files through a remembered column matching, and lists rows it cannot place.', tech: 'JavaScript', serves: 'US-06, FR-15, FR-16' },
      { id: 'n37', name: 'Local store', stereo: 'store', x: 420, y: 0, does: 'Items, readings, notes, stages and corrections, saved as each check is entered.', tech: 'IndexedDB', serves: 'FR-07' },
      { id: 'n38', name: 'CMM software', stereo: 'external', x: 1160, y: 60, does: 'Exports measurement results as CSV.', tech: '', serves: '' },
      { id: 'n39', name: 'Report export', stereo: 'component', x: 800, y: 560, does: 'Writes capability reports and whole-item files.', tech: 'Word, JSON', serves: 'US-14, FR-26' },
    ],
    edges: [
      rel('e30', 'n38', 'n36', 'dataflow', 'CSV export'),
      rel('e31', 'n36', 'n37', 'dataflow', 'readings'),
      rel('e32', 'n30', 'n37', 'dataflow', 'checks, notes, corrections'),
      rel('e33', 'n30', 'n32', 'uses', 'status of each characteristic'),
      rel('e34', 'n31', 'n32', 'uses', 'limits, signals, capability'),
      rel('e35', 'n31', 'n33', 'uses', 'models, cross-checks'),
      rel('e36', 'n31', 'n34', 'uses', 'explain this result'),
      rel('e37', 'n31', 'n35', 'uses', 'select, exclude'),
      rel('e38', 'n32', 'n35', 'uses', 'excluded rows'),
      rel('e39', 'n37', 'n31', 'dataflow', 'readings'),
      rel('e40', 'n31', 'n39', 'uses', 'capability report, item file'),
    ],
  }

  // A tree from Item down to Measurement, each enumeration beside the class that uses it.
  const place = (g, at) => ({ ...g, nodes: g.nodes.map(n => ({ ...n, x: at[n.name][0], y: at[n.name][1] })) })
  const dataAt = {
    Template: [40, 40], Item: [330, 40], ColumnMatching: [700, 40], FileShape: [1030, 40],
    SpecificationLimits: [40, 300], Characteristic: [360, 280], ChartKind: [720, 290], Status: [980, 290],
    Stage: [40, 590], Subgroup: [400, 590], Note: [760, 560], Signal: [760, 760], NelsonRule: [1010, 740],
    ControlLimits: [40, 840], Measurement: [330, 860], Correction: [330, 1060],
  }
  const analysesAt = {
    Analysis: [560, 40], Selection: [990, 40],
    ControlChart: [40, 300], CapabilityStudy: [560, 300], GaugeStudy: [860, 300], GroupComparison: [1130, 300], FactorialExperiment: [1400, 300],
    Capability: [560, 520],
  }
  return docOf({ version: 1, title: 'Quality Lab', reqProjectId: '', diagrams: [place(data, dataAt), place(analyses, analysesAt), parts] })
}
