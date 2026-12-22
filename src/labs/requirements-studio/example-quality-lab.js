// A second example: the requirements for UpSkillOS's Quality Lab, written for a machine shop
// (the Machined part template). It is the spec the lab is built to, and a worked example in a
// field the reader may know. The shop, its people and every figure are invented for teaching.
import { docOf } from './model.js'

const scenario = (name, given, when, then) => ({ name, given, when, then })
const steps = list => list.map(text => ({ text, data: '', attrs: '', touches: [] }))

export function qualityLabDoc() {
  return docOf({
    header: { title: 'Quality Lab', product: 'UpSkillOS Quality Lab', version: '0.1', status: 'Draft', owner: 'Process lead', approver: 'Plant manager', date: '2026-12-22', related: 'Design (UML Studio): Quality Lab design', team: 'One developer with a coding agent' },
    revisions: [
      { version: '0.1', date: '2026-12-22', by: 'Process lead', change: 'First draft, Machined part template as the worked sample' },
    ],
    stakeholders: [
      { name: 'Plant manager', type: 'owner', goal: 'Less scrap, fewer customer complaints, no new licence costs', data: 'Reads the dashboard and monthly scrap figures', power: 'H', interest: 'M', raci: 'A', contact: 'Monthly review' },
      { name: 'Process lead', type: 'user', goal: 'Catch drift early; answer customer capability requests quickly', data: 'Sets up parts, reviews charts, runs studies', power: 'M', interest: 'H', raci: 'R', contact: 'Daily' },
      { name: 'Operators', type: 'user', goal: 'Record checks quickly and know when to stop the machine', data: 'Enter readings, add notes', power: 'L', interest: 'M', raci: 'C', contact: 'Shift start talk' },
      { name: 'Quality engineers', type: 'user', goal: 'Customer reports, gauge studies', data: 'Read capability and gauge studies', power: 'M', interest: 'M', raci: 'C', contact: 'Weekly quality meeting' },
      { name: 'Customers', type: 'indirect', goal: 'Parts in tolerance; capability evidence on request', data: 'Receive capability reports', power: 'H', interest: 'L', raci: 'I', contact: 'Through quality engineers' },
      { name: 'Learners', type: 'user', goal: 'Understand SPC, capability and experiments well enough to use them', data: 'Use the examples and their own data', power: 'L', interest: 'H', raci: 'C', contact: 'UpSkillOS feedback' },
    ],
    glossary: [
      { term: 'Item', meaning: 'Anything whose quality is tracked: a part, a batch, a service. In the Machined part template an item is a part.', aka: 'Part, product' },
      { term: 'Characteristic', meaning: 'One measurable requirement of an item, with a target and limits. On a drawing: one ballooned dimension.', aka: 'Feature, balloon, dimension, CTQ' },
      { term: 'Balloon', meaning: 'The number on the drawing that identifies a characteristic.', aka: 'Feature number' },
      { term: 'Measurement', meaning: 'One measured value of one characteristic on one piece, with when, who, which machine and which gauge.', aka: 'Reading' },
      { term: 'Subgroup', meaning: 'The pieces measured together at one check, usually 3 to 5 made one after another. A single reading is a subgroup of one.', aka: 'Sample' },
      { term: 'Specification limits', meaning: 'The tolerance: the lowest and highest values the customer accepts (LSL, USL). They come from the drawing.', aka: 'Spec limits, tolerance limits' },
      { term: 'Control limits', meaning: 'Limits calculated from the process’s own variation: where it lands when nothing has changed (LCL, UCL). Not the tolerance.', aka: 'UCL, LCL' },
      { term: 'Signal', meaning: 'A point or pattern on a control chart that a stable process rarely makes: evidence that something changed.', aka: 'Out of control, rule violation' },
      { term: 'Stage', meaning: 'A stretch of a characteristic’s history with one set of held control limits. A deliberate change starts a new stage.', aka: 'Phase' },
      { term: 'Capability', meaning: 'How well a stable process fits its specification limits: Cp and Cpk (within subgroups), Pp and Ppk (overall).', aka: 'Cpk' },
      { term: 'Gauge', meaning: 'The instrument a measurement is taken with: caliper, micrometer, bore gauge, CMM.', aka: 'Gage, instrument' },
      { term: 'Template', meaning: 'A starting setup for one kind of item: its words and the tags each measurement carries.', aka: '' },
      { term: 'Note', meaning: 'What happened at a point, written by the person who saw it: “insert changed”, “new bar stock”.', aka: 'Comment, annotation' },
      { term: 'Column matching', meaning: 'Which columns of an imported file hold the balloon, the value and the time. Remembered for the next file with the same columns.', aka: 'Import mapping' },
      { term: 'Selection', meaning: 'The rows picked in any chart or the table, and the rows excluded from every chart and analysis.', aka: 'Brushing, filter' },
    ],
    brd: {
      summary: {
        decision: 'We ask the plant manager to approve building a quality tracking lab in UpSkillOS and piloting it on five parts, with a decision by January 15, 2027.',
        problem: 'Today, measurements are written down but not charted, so drift is found at final inspection or by the customer, and a capability report takes half a day.',
        proposal: 'A browser lab where operators enter readings at the machine, every characteristic is charted as readings arrive, and capability is one click away, with every result explained.',
        cost: 'It costs developer time and no licences.',
        benefit: 'It should catch most drift before parts are out of tolerance and cut scrap on tracked parts from 3.5% to 2%.',
      },
      problem: {
        today: 'Operators record checks on paper sheets; some are typed into spreadsheets later. CMM reports are printed and filed. Statistics software sits on one computer in the quality office, and nobody else is trained on it.',
        pain: 'On tracked parts 3.5% are scrapped or reworked. Out-of-tolerance parts are found on average two shifts after the drift began. A capability report for a customer takes about 4 hours to assemble.',
        cause: 'The data exists but is not plotted as it is collected, so a slow drift looks like normal readings until one is out of tolerance; and the analysis needs software and training only one person has.',
      },
      purpose: 'Every tracked characteristic charted as it is measured, judged against its own history, and explained in plain words.',
      objectives: [
        { text: 'Find drift before parts are out of tolerance', baseline: 'Found at final inspection, ~2 shifts late', target: '80% of out-of-tolerance events preceded by a chart signal', by: '3 months after the pilot starts', source: 'Nonconformance log against chart history' },
        { text: 'Reduce scrap and rework on tracked parts', baseline: '3.5% of parts', target: '2% of parts', by: '12 months after the pilot starts', source: 'Scrap tickets' },
        { text: 'Speed up capability reports', baseline: '4 hours', target: 'Under 10 minutes', by: 'First customer request after launch', source: 'Quality engineer’s log' },
        { text: 'Teach the methods well enough to use them', baseline: 'One trained person', target: 'Three people at the shop read a capability report correctly', by: '6 months after launch', source: 'The lab’s explanation checks' },
      ],
      scopeIn: [
        { text: 'Items, their characteristics and their measurements, from templates: Machined part, Batch process, Service times, Blank' },
        { text: 'Readings entered by hand, and imported from any CMM or gauge software’s CSV export' },
        { text: 'Control charts with signals, and capability' },
        { text: 'Gauge studies, comparisons between groups, regression and small designed experiments' },
        { text: 'Plain-language explanations of every result' },
        { text: 'Learners’ example data sets in several fields' },
      ],
      scopeOut: [
        { text: 'Validated software for regulated records', why: 'Needs a formal validation the shop cannot fund; Minitab stays for official submissions' },
        { text: 'Live connection to machines or CMMs', why: 'Files are enough for the pilot; each machine connection is its own project' },
        { text: 'Several users sharing one database over a network', why: 'Local first; sharing is by file until the pilot proves the need' },
        { text: 'Machine-learning models', why: 'Not needed to find drift or report capability' },
      ],
      needs: [
        { kind: 'BR', type: 'F', text: 'The business needs measurements judged against the process’s history as they are taken, so drift is seen before parts are out of tolerance', stakeholder: 'Plant manager', priority: 'Must', serves: 'BO-01, BO-02', check: 'A drifting example raises a signal before any reading leaves tolerance' },
        { kind: 'BR', type: 'F', text: 'The business needs capability figures for any characteristic when a customer asks', stakeholder: 'Plant manager', priority: 'Must', serves: 'BO-03', check: 'A capability report for one part in under 10 minutes' },
        { kind: 'BR', type: 'F', text: 'The business needs to know a gauge can tell good parts from bad before trusting its readings', stakeholder: 'Quality engineers', priority: 'Should', serves: 'BO-01', check: 'A gauge study gives a verdict by the AIAG thresholds' },
        { kind: 'SR', type: 'F', text: 'The process lead needs to set up a part’s characteristics from its drawing in one sitting', stakeholder: 'Process lead', priority: 'Must', serves: 'BO-03', check: '30 characteristics set up in under 15 minutes' },
        { kind: 'SR', type: 'F', text: 'Operators need to record a check at the machine with no training in statistics', stakeholder: 'Operators', priority: 'Must', serves: 'BO-01', check: 'An operator records a subgroup unaided after 5 minutes’ instruction' },
        { kind: 'SR', type: 'F', text: 'The process lead needs to bring in CMM results from whatever software produced them', stakeholder: 'Process lead', priority: 'Must', serves: 'BO-03', check: 'Exports from two different CMM programs import' },
        { kind: 'SR', type: 'F', text: 'The process lead needs to see which characteristics of a part need attention', stakeholder: 'Process lead', priority: 'Must', serves: 'BO-01', check: 'The worst characteristic of 40 is found in under 10 seconds' },
        { kind: 'SR', type: 'F', text: 'Learners need every result explained in plain words, with what to do next', stakeholder: 'Learners', priority: 'Must', serves: 'BO-04', check: 'Every result has an explanation' },
        { kind: 'SR', type: 'F', text: 'Quality engineers need to compare machines, shifts and lots to find causes', stakeholder: 'Quality engineers', priority: 'Should', serves: 'BO-02', check: 'Two machines’ readings compared with the right test' },
        { kind: 'SR', type: 'F', text: 'The process lead needs to plan and analyse small experiments when setting up a process', stakeholder: 'Process lead', priority: 'Could', serves: 'BO-02', check: 'A 2³ experiment planned, run and analysed' },
      ],
      rules: [
        { text: 'Cp and Cpk are reported only when the data used shows no control-chart signals; otherwise only Pp and Ppk, with a warning', type: 'Validation', where: 'Application', owner: 'Quality engineers' },
        { text: 'Control limits are calculated from a baseline and held until someone deliberately recalculates them; new readings are judged against the held limits', type: 'Validation', where: 'Application', owner: 'Process lead' },
        { text: 'Specification limits come from the drawing at its stated revision; a new revision starts a new history', type: 'Validation', where: 'Application', owner: 'Engineering' },
        { text: 'Nelson rules 1 (a point beyond the control limits) and 2 (9 points in a row on one side of the centre line) are always on; the others can be turned on per characteristic', type: 'Validation', where: 'Application', owner: 'Process lead' },
        { text: 'A recorded reading is never changed silently: a correction keeps the original, who changed it, when and why', type: 'Validation', where: 'Application', owner: 'Plant manager' },
        { text: 'Capability from fewer than 25 subgroups (or 100 single readings) is marked preliminary', type: 'Validation', where: 'Application', owner: 'Quality engineers' },
        { text: 'A gauge with %Study Var under 10% is acceptable, 10% to 30% acceptable with caution, over 30% not acceptable', type: 'Validation', where: 'Application', owner: 'Quality engineers' },
      ],
      processes: [
        { name: 'Run a production check', steps: steps(['Measure the subgroup', 'Enter the readings', 'See the chart update', 'If there is a signal, stop and note the cause', 'Process lead reviews signals at shift end']) },
        { name: 'Set up a new part', steps: steps(['Enter the part number and revision', 'Paste the characteristics from the drawing', 'Mark the critical ones', 'Choose single readings or a subgroup size', 'Record the first-article readings']) },
        { name: 'Answer a capability request', steps: steps(['Open the part', 'Pick the characteristics asked for', 'Check each is stable', 'Export the capability report', 'Send it with the gauge study']) },
      ],
      transition: [
        { text: 'Enter the last 3 months of paper and spreadsheet readings for the five highest-scrap parts', done: 'Counts match the sheets and 30 sampled readings are correct' },
        { text: 'Cross-check the lab’s results against Minitab on three data sets', done: 'Every figure agrees to the precision shown' },
        { text: 'Show operators on the pilot machines how to record a check', done: 'Each records a subgroup unaided' },
        { text: 'Run paper sheets alongside for two weeks', done: 'The process lead signs off the switch' },
      ],
      raid: [
        { type: 'Assumption', text: 'The pilot machines have a computer or tablet with a current browser nearby', likelihood: '', impact: '', owner: 'Plant manager', response: 'Check each machine before the pilot' },
        { type: 'Constraint', text: 'No licence budget, and no software install by IT on shop computers', likelihood: '', impact: '', owner: 'Plant manager', response: 'Runs in the browser, or as the UpSkillOS desktop app' },
        { type: 'Dependency', text: 'The CMM software can export results as CSV', likelihood: '', impact: '', owner: 'Quality engineers', response: 'Confirm with one export before the pilot' },
        { type: 'Risk', text: 'Operators stop entering readings because it is slower than paper', likelihood: 'M', impact: 'H', owner: 'Process lead', response: 'Make entry keyboard-only and show the chart at once' },
        { type: 'Risk', text: 'A result differs from Minitab and people stop trusting the lab', likelihood: 'L', impact: 'H', owner: 'Process lead', response: 'Every method is tested against published reference data' },
      ],
      options: [
        { name: 'Do nothing', cost: '$0', benefit: '$0', net: '$0', note: 'Drift keeps being found late', chosen: '' },
        { name: 'Minitab seats for the floor (5 seats, about $1,800 a year each, plus training)', cost: '$30,000', benefit: '$48,000', net: '$18,000', note: 'Needs training each person; still no entry at the machine', chosen: '' },
        { name: 'Commercial SPC system ($12,000 setup, $6,000 a year)', cost: '$30,000', benefit: '$54,000', net: '$24,000', note: 'Best fit, but no budget', chosen: '' },
        { name: 'Build the Quality Lab in UpSkillOS', cost: '$0 licences; developer time', benefit: '$54,000', net: '$54,000 less developer time', note: 'Must be checked against reference data', chosen: 'Yes' },
      ],
      costNote: 'Over three years. All figures are illustrative: replace them with your own. The benefit assumes 1.5% fewer scrapped parts on 60,000 parts a year at $20 each, or $18,000 a year.',
    },
    prd: {
      overview: 'Quality Lab is a lab in UpSkillOS for tracking the measurements of anything made or done against its limits, finding out why it varies, and learning the methods while doing it. This document specifies it with the Machined part template as the worked sample: parts, their ballooned characteristics, and readings from hand gauges and CMMs.',
      serves: 'BO-01, BO-02, BO-03, BO-04',
      personas: [
        { name: 'Sam, process lead', primary: 'Yes', context: 'Programs and sets up CNC machines; in practice owns quality on the floor', job: 'Catch drift early and answer capability requests', pain: 'The data is on paper; the software is in the office', evidence: 'Own experience' },
        { name: 'Rosa, operator', primary: '', context: 'At the machine between cycles, often in gloves', job: 'Record a check and get back to work', pain: 'Fills in sheets nobody reads', evidence: 'Shop-floor observation' },
        { name: 'Priya, quality engineer', primary: '', context: 'Office; customer reports and audits', job: 'Send capability and gauge studies', pain: 'Assembles data from sheets by hand', evidence: 'Interview' },
        { name: 'Theo, learner', primary: '', context: 'Studying quality or statistics', job: 'Understand when a Cpk can be trusted', pain: 'Books give formulas, not decisions', evidence: 'UpSkillOS feedback' },
      ],
      metrics: [
        { kind: 'Main', metric: 'Out-of-tolerance events preceded by a chart signal', baseline: 'Not measured', target: '80%', by: '3 months after the pilot starts' },
        { kind: 'Supporting', metric: 'Time to produce a capability report', baseline: '4 hours', target: 'Under 10 minutes', by: 'First request after launch' },
        { kind: 'Supporting', metric: 'Scheduled checks recorded on time', baseline: 'Paper: unknown', target: '95% of checks per shift', by: '1 month after the pilot starts' },
        { kind: 'Guardrail', metric: 'Results that disagree with the reference data', baseline: '-', target: 'None', by: 'Always' },
      ],
      nonGoals: [
        { text: 'A validated system for regulated records', why: 'Out of scope in the BRD' },
        { text: 'Live machine or CMM connections', why: 'Out of scope in the BRD; files only' },
        { text: 'Attribute charts (p, np, c, u) for pass/fail counts', why: 'Release 2 at the earliest; the pilot tracks measured characteristics' },
      ],
      stories: [
        { role: 'process lead', action: 'to set up a part by pasting its characteristics from the drawing', benefit: 'tracking starts the day the part does', priority: 'Must', traces: 'SR-01, RULE-03', scenarios: [
          scenario('Balloon list pasted', 'a table of 30 rows with balloon, description, nominal and tolerance', 'the process lead pastes it into a new part', '30 characteristics are created\neach has its lower and upper specification limits'),
          scenario('Unequal tolerance', 'a characteristic with nominal 10.000 and tolerance +0.000 / -0.020', 'it is set up', 'its lower limit is 9.980 and its upper limit is 10.000'),
          scenario('One-sided limit', 'a surface finish of Ra 1.6 maximum', 'it is set up', 'it has an upper limit of 1.6 and no lower limit\nits capability is reported as Cpu only'),
        ] },
        { role: 'operator', action: 'to record a check in one row with the keyboard', benefit: 'it takes less time than the paper sheet', priority: 'Must', traces: 'SR-02, RULE-05', scenarios: [
          scenario('Subgroup recorded', 'a characteristic checked in subgroups of 5', 'the operator types 5 readings and presses Enter', 'the subgroup is saved with the time, operator and machine\nthe chart shows its point'),
          scenario('Reading out of tolerance', 'a characteristic with an upper limit of 10.000', 'the operator enters 10.004', 'the reading is saved and marked out of tolerance'),
          scenario('Likely typing slip', 'a characteristic with nominal 10.000 and a tolerance of ±0.010', 'the operator enters 100.02', 'nothing is saved until the operator confirms the value'),
        ] },
        { role: 'process lead', action: 'each characteristic’s control chart to flag signals as readings arrive', benefit: 'I can act before parts are out of tolerance', priority: 'Must', traces: 'BR-01, RULE-02, RULE-04', scenarios: [
          scenario('Point beyond a limit', 'held limits with an upper control limit of 10.012', 'a subgroup with mean 10.014 is recorded', 'the point is flagged with rule 1'),
          scenario('A run on one side', '8 points in a row above the centre line', 'a ninth point above it is recorded', 'the ninth point is flagged with rule 2'),
          scenario('Chart chosen by sampling', 'a characteristic with single readings, and one with subgroups of 5', 'their charts are shown', 'the first is an Individuals and Moving Range chart\nthe second is an X-bar and R chart'),
        ] },
        { role: 'quality engineer', action: 'a characteristic’s capability with an explanation', benefit: 'I can answer the customer and know whether to trust it', priority: 'Must', traces: 'BR-02, RULE-01, RULE-06', scenarios: [
          scenario('Stable process', '25 subgroups and no signals', 'capability is shown', 'Cp, Cpk, Pp and Ppk are shown with a confidence interval for Cpk\nthe histogram shows the specification limits\nthe expected parts per million out of tolerance are shown'),
          scenario('Unstable process', '25 subgroups, two of them flagged', 'capability is shown', 'only Pp and Ppk are shown\na warning says the process is not stable, so Cpk would not predict future parts'),
          scenario('Too little data', '12 subgroups', 'capability is shown', 'every figure is marked preliminary'),
          scenario('Not normal', 'readings an Anderson-Darling test rejects as normal at 0.05', 'capability is shown', 'a warning says the figures assume a normal distribution'),
        ] },
        { role: 'process lead', action: 'to see every characteristic of a part as a status tile, worst first', benefit: 'I know where to look', priority: 'Must', traces: 'SR-04', scenarios: [
          scenario('Part overview', 'a part with 40 characteristics', 'the process lead opens it', 'each characteristic shows red (signal, out of tolerance or Cpk under 1.0), amber (Cpk 1.0 to 1.33, or preliminary), green (stable, Cpk 1.33 or more) or grey (no data)\nred tiles come first'),
        ] },
        { role: 'process lead', action: 'to import a CMM export by matching its columns once', benefit: 'any CMM’s results come in', priority: 'Must', traces: 'SR-03', scenarios: [
          scenario('One row per reading', 'a file with columns Feature ID, Actual, Date/Time', 'the process lead matches them to balloon, value and time', 'each row becomes a reading of the characteristic with that balloon\nthe matching is remembered for the next file with the same columns'),
          scenario('One row per piece', 'a file with one row per piece and one column per balloon', 'the process lead matches the columns to balloons', 'each cell becomes a reading'),
          scenario('Unknown balloon', 'a file with rows for balloon 41, which the part does not have', 'it is imported', 'those rows are listed and not imported'),
        ] },
        { role: 'process lead', action: 'to note what happened at a point and start a new stage after a deliberate change', benefit: 'the history explains itself and the limits stay honest', priority: 'Should', traces: 'RULE-02', scenarios: [
          scenario('Note on a point', 'a flagged subgroup', 'the operator notes “insert changed”', 'the note shows on the chart at that point'),
          scenario('New stage', 'a new fixture fitted on March 3', 'the process lead starts a new stage there', 'readings from March 3 are judged against limits from the new stage only'),
        ] },
        { role: 'quality engineer', action: 'a crossed gauge study by the ANOVA method', benefit: 'I know whether the gauge can tell good parts from bad', priority: 'Should', traces: 'BR-03, RULE-07', scenarios: [
          scenario('Gauge study', '10 parts each measured twice by 3 operators', 'the study is run', '%Study Var, %Tolerance and the number of distinct categories are shown\nthe verdict follows the 10% and 30% thresholds'),
        ] },
        { role: 'quality engineer', action: 'to compare machines, shifts or lots with the right test', benefit: 'I can find what causes the variation', priority: 'Should', traces: 'SR-06', scenarios: [
          scenario('Two machines', 'readings from two machines', 'they are compared', 'a two-sample t-test that does not assume equal variances is shown, with its explanation'),
          scenario('Three or more', 'readings from three shifts', 'they are compared', 'a one-way ANOVA is shown with Tukey’s pairwise comparisons'),
        ] },
        { role: 'learner', action: 'every result explained in plain words, with what to do next', benefit: 'I learn to read the output, not only produce it', priority: 'Must', traces: 'SR-05', scenarios: [
          scenario('Low Cpk explained', 'a stable characteristic with Cp 1.5 and Cpk 0.9', 'the learner opens the explanation', 'it says the spread would fit but the process is off centre, and which way\nit suggests re-centring before anything else'),
        ] },
        { role: 'quality engineer', action: 'points selected in one chart to light up in every chart and the table', benefit: 'I can see what unusual points have in common', priority: 'Should', traces: 'SR-06', scenarios: [
          scenario('Linked selection', 'a scatter plot, a histogram and the table of the same readings', 'points are selected on the scatter plot', 'the same rows are highlighted in the histogram and the table'),
          scenario('Excluded rows', 'selected rows', 'they are excluded', 'every chart and open analysis is recalculated without them, and says how many rows it left out'),
        ] },
        { role: 'process lead', action: 'to plan a two-level factorial experiment and see the predicted result as I move each factor', benefit: 'I set up a process from evidence instead of trial and error', priority: 'Could', traces: 'SR-07', scenarios: [
          scenario('Plan', 'three factors, each with a low and a high level, and 2 replicates', 'the experiment is planned', 'a table of 16 runs in random order is created to fill in'),
          scenario('Predict', 'the results entered', 'the process lead moves one factor in the profiler', 'the predicted result and its confidence interval change at once'),
        ] },
        { role: 'learner', action: 'to start from a template for my field', benefit: 'the words and tags fit what I measure', priority: 'Should', traces: 'SR-05', scenarios: [
          scenario('Templates offered', 'a new item', 'the learner creates it', 'Machined part, Batch process, Service times and Blank are offered'),
        ] },
        { role: 'process lead', action: 'to save a part with its whole history as one file', benefit: 'I can back it up, and send it to a quality engineer', priority: 'Must', traces: 'BR-02, RULE-05', scenarios: [
          scenario('Saved and reopened', 'a part with 40 characteristics, 3 stages and 2 corrected readings', 'it is saved as a file and opened on another computer', 'every characteristic, reading, note, stage and correction is there as it was'),
          scenario('Not a Quality Lab file', 'a file from another program', 'it is opened', 'nothing is changed and the lab says what the file is not'),
        ] },
      ],
      functional: [
        { text: 'The system shall create an item from a template, with the template’s words and measurement tags', priority: 'Should', traces: 'SR-05', story: 'US-13' },
        { text: 'When a table of characteristics is pasted, the system shall create one characteristic per row with its balloon, description, nominal and limits', priority: 'Must', traces: 'SR-01', story: 'US-01' },
        { text: 'The system shall accept equal, unequal and one-sided tolerances', priority: 'Must', traces: 'SR-01', story: 'US-01' },
        { text: 'The system shall record a subgroup of readings with its time, operator, machine, gauge and lot', priority: 'Must', traces: 'SR-02', story: 'US-02' },
        { text: 'When a reading is outside its specification limits, the system shall mark it out of tolerance', priority: 'Must', traces: 'SR-02', story: 'US-02' },
        { text: 'When a reading is more than 10 tolerance widths from nominal, the system shall ask for confirmation before saving it', priority: 'Should', traces: 'SR-02', story: 'US-02' },
        { text: 'If a reading is corrected, the system shall keep the original value, who changed it, when and why', priority: 'Must', traces: 'RULE-05', story: 'US-02' },
        { text: 'The system shall chart single readings as Individuals and Moving Range, subgroups of 2 to 9 as X-bar and R, and of 10 or more as X-bar and S', priority: 'Must', traces: 'BR-01', story: 'US-03' },
        { text: 'The system shall judge new readings against held control limits and flag Nelson rules 1 and 2, and the other rules where turned on', priority: 'Must', traces: 'BR-01, RULE-02, RULE-04', story: 'US-03' },
        { text: 'The system shall show Cp, Cpk, Pp, Ppk, a 95% confidence interval for Cpk and the expected parts per million out of tolerance', priority: 'Must', traces: 'BR-02', story: 'US-04' },
        { text: 'If the data used has signals, the system shall show only Pp and Ppk, with a warning', priority: 'Must', traces: 'RULE-01', story: 'US-04' },
        { text: 'If fewer than 25 subgroups (or 100 single readings) are used, the system shall mark capability preliminary', priority: 'Must', traces: 'RULE-06', story: 'US-04' },
        { text: 'The system shall test readings for normality (Anderson-Darling) and warn when capability’s normal assumption fails', priority: 'Must', traces: 'BR-02', story: 'US-04' },
        { text: 'The system shall show a part’s characteristics as status tiles, worst first', priority: 'Must', traces: 'SR-04', story: 'US-05' },
        { text: 'The system shall import CSV files in long (one row per reading) and wide (one row per piece) form through a column matching that it remembers per set of columns', priority: 'Must', traces: 'SR-03', story: 'US-06' },
        { text: 'If imported rows name an unknown characteristic, the system shall list them and not import them', priority: 'Must', traces: 'SR-03', story: 'US-06' },
        { text: 'The system shall attach notes to subgroups and show them on the chart', priority: 'Should', traces: 'RULE-02', story: 'US-07' },
        { text: 'The system shall start a new stage at a chosen subgroup, with its own control limits', priority: 'Should', traces: 'RULE-02', story: 'US-07' },
        { text: 'The system shall run a crossed gauge study by the ANOVA method and give its verdict', priority: 'Should', traces: 'BR-03, RULE-07', story: 'US-08' },
        { text: 'The system shall compare two groups with a Welch t-test, and three or more with one-way ANOVA and Tukey comparisons', priority: 'Should', traces: 'SR-06', story: 'US-09' },
        { text: 'The system shall explain every result in plain words with a suggested next step', priority: 'Must', traces: 'SR-05', story: 'US-10' },
        { text: 'When rows are selected in any chart or the table, the system shall highlight the same rows everywhere', priority: 'Should', traces: 'SR-06', story: 'US-11' },
        { text: 'When rows are excluded, the system shall recalculate every open chart and analysis without them', priority: 'Should', traces: 'SR-06', story: 'US-11' },
        { text: 'The system shall plan full and fractional two-level factorial experiments in random run order', priority: 'Could', traces: 'SR-07', story: 'US-12' },
        { text: 'The system shall fit a model to an experiment’s results and show a prediction profiler', priority: 'Could', traces: 'SR-07', story: 'US-12' },
        { text: 'The system shall save and open a whole item, with its history, as a file', priority: 'Must', traces: 'BR-02', story: 'US-14' },
      ],
      nfr: [
        { characteristic: 'Functional suitability', text: 'Every figure agrees with published reference values (NIST, AIAG manuals, Montgomery’s examples) to the precision shown', test: 'Reference test suite' },
        { characteristic: 'Performance efficiency', text: 'A part with 50 characteristics opens in under 1 second; a table of 5,000 readings scrolls without stutter; an analysis of 5,000 readings returns in under half a second', test: 'Timed test on a shop computer' },
        { characteristic: 'Compatibility', text: 'Imports CSV with comma or semicolon separators and decimal points or commas; runs in current Chrome, Edge and Firefox and the desktop app', test: 'Import test files; browser matrix' },
        { characteristic: 'Interaction capability (usability, accessibility)', text: 'An operator records a subgroup with the keyboard only; status is never shown by colour alone; WCAG 2.2 AA', test: 'Observed trial, accessibility audit' },
        { characteristic: 'Reliability', text: 'No reading is lost when the browser closes; the lab warns before its storage is full', test: 'Close mid-entry and reopen; fill storage' },
        { characteristic: 'Security (and privacy)', text: 'Measurement data never leaves the computer unless the user saves or sends a file', test: 'Network monitor during a session' },
        { characteristic: 'Maintainability', text: 'Each analysis is its own module with its own reference tests', test: 'Code review' },
        { characteristic: 'Flexibility', text: 'A new template needs no code change', test: 'Add a template as data' },
        { characteristic: 'Safety', text: 'Every report says the lab is not validated software, so its figures support decisions but are not official records', test: 'Review' },
      ],
      flows: [
        { name: 'Operator records a check', steps: 'Open the part at the machine → pick the characteristic (or the next one due) → type the readings → Enter → see the chart.', failure: 'On a signal, the screen says which rule and asks for a note. A value far from nominal asks for confirmation first.' },
        { name: 'Process lead imports a CMM file', steps: 'Drop the file → the lab shows its columns → match balloon, value and time (remembered next time) → preview → import.', failure: 'Unknown balloons are listed and left out; rows with no value are listed and left out.' },
      ],
      releases: [
        { name: 'Release 1: track and chart', contents: 'FR-01 to FR-16, FR-21, FR-26', date: 'Pilot on five parts', ready: 'Every Must scenario passes and TR-02 is done' },
        { name: 'Release 2: find causes', contents: 'FR-17 to FR-20, FR-22, FR-23', date: 'After the pilot', ready: 'Gauge study agrees with the AIAG manual example' },
        { name: 'Release 3: improve', contents: 'FR-24, FR-25', date: 'When release 2 is in use', ready: 'A 2³ experiment matches a textbook example' },
      ],
      questions: [
        { text: 'How are parts measured?', owner: 'Process lead', by: 'December 22, 2026', answer: 'Both hand gauges (calipers, micrometers, bore gauges) and CMM exports, so import must match columns from any CMM software' },
        { text: 'Single readings or subgroups?', owner: 'Process lead', by: 'December 22, 2026', answer: 'Both: single readings (I-MR) for setup, first article and low volume; subgroups of 3 to 5 (X-bar and R) for production' },
        { text: 'How much data?', owner: 'Process lead', by: 'December 22, 2026', answer: '20 to 50 characteristics per part, dozens of parts, a few thousand readings per part at most' },
        { text: 'Which Nelson rules should be on by default beyond 1 and 2?', owner: 'Process lead', by: 'Before the pilot', answer: '' },
        { text: 'Does any customer require a specific capability report form?', owner: 'Quality engineers', by: 'Before the pilot', answer: '' },
      ],
    },
    models: {
      sequences: [{ name: 'Record a subgroup', story: 'US-02', text: `sequenceDiagram
  actor Operator
  participant Lab as Quality Lab
  Operator->>Lab: type the readings, press Enter
  alt a reading is far from nominal
    Lab-->>Operator: confirm this value?
    Operator->>Lab: confirm
  end
  Lab->>Lab: save the subgroup with time, operator, machine
  Lab->>Lab: judge it against the held limits
  alt a rule is broken
    Lab-->>Operator: signal, which rule, add a note
    Operator->>Lab: note what happened
  else
    Lab-->>Operator: the chart with the new point
  end` }],
      states: [{ name: 'A characteristic’s status', entity: 'Characteristic', text: `stateDiagram-v2
  state "No data" as NoData
  state "Signal" as Flagged
  [*] --> NoData
  NoData --> Preliminary : first readings
  Preliminary --> Stable : 25 subgroups, no signals
  Preliminary --> Flagged : a rule is broken
  Stable --> Flagged : a rule is broken
  Flagged --> Stable : cause found and noted
  Flagged --> Preliminary : deliberate change, new stage` }],
    },
    approvals: [
      { name: 'Plant manager', role: 'Approver', decision: 'Pending', date: '' },
      { name: 'Process lead', role: 'Author', decision: '', date: '' },
    ],
  })
}
