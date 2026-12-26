// Every lesson's coding drills, by lesson id. What a drill holds: describe.js.
import { describeDrills } from './describe.js'
import { probabilityDrills } from './probability.js'
import { inferenceDrills } from './inference.js'
import { anovaDrills, regressionDrills, twoGroupsDrills } from './groups.js'
import { assumptionsDrills } from './assumptions.js'

export const DRILLS = { ...describeDrills, ...probabilityDrills, ...inferenceDrills, ...twoGroupsDrills, ...regressionDrills, ...anovaDrills, ...assumptionsDrills }
