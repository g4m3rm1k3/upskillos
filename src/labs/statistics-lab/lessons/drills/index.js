// Every lesson's coding drills, by lesson id. What a drill holds: describe.js.
import { describeDrills } from './describe.js'
import { probabilityDrills } from './probability.js'
import { inferenceDrills } from './inference.js'
import { anovaDrills, regressionDrills, twoGroupsDrills } from './groups.js'
import { logisticDrills } from '../logistic.js'
import { twoWayDrills } from '../twoWay.js'
import { learningDrills } from '../learning/index.js'
import { assumptionsDrills } from './assumptions.js'

export const DRILLS = { ...describeDrills, ...probabilityDrills, ...inferenceDrills, ...twoGroupsDrills, ...regressionDrills, 'stat-logistic': logisticDrills, ...anovaDrills, 'stat-two-way': twoWayDrills, ...assumptionsDrills, ...learningDrills }
