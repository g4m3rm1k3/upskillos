// The Database Design Lab's sprints, in order. Each is a list of guided stages (see
// guided/GuidedSprint.jsx); guided/guided.test.js proves every answer and claim in them
// against the real SQLite engine.
import sprint1 from './sprint1.js'
import sprint2 from './sprint2.js'
import sprint3 from './sprint3.js'
import sprint4 from './sprint4.js'
import sprint5 from './sprint5.js'
import sprint6 from './sprint6.js'
import sprint7 from './sprint7.js'
import sprint8 from './sprint8.js'
import sprint9 from './sprint9.js'
import sprint10 from './sprint10.js'
import sprint11 from './sprint11.js'
import sprint12 from './sprint12.js'
import sprint13 from './sprint13.js'
import sprint14 from './sprint14.js'
import sprint15 from './sprint15.js'
import sprint16 from './sprint16.js'
import sprint17 from './sprint17.js'

export const GUIDED_SPRINTS = [sprint1, sprint2, sprint3, sprint4, sprint5, sprint6, sprint7, sprint8, sprint9, sprint10, sprint11, sprint12, sprint13, sprint14, sprint15, sprint16, sprint17]

export function getGuidedSprint(id) {
  return GUIDED_SPRINTS.find(s => s.id === id) || GUIDED_SPRINTS[0]
}
