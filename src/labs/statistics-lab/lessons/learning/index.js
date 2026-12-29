// The machine-learning module: each lesson's file holds its text, hand work, maths steps and drills.
import { holdoutDrills, holdoutLesson, holdoutTurn, holdoutWhy } from './holdout.js'
import { crossvalDrills, crossvalLesson, crossvalTurn, crossvalWhy } from './crossval.js'
import { verdictDrills, verdictLesson, verdictTurn, verdictWhy } from './verdict.js'
import { forestDrills, forestLesson, forestTurn, forestWhy } from './forest.js'
import { clustersDrills, clustersLesson, clustersTurn, clustersWhy } from './clusters.js'

export const LEARNING = [holdoutLesson, crossvalLesson, verdictLesson, forestLesson, clustersLesson]
export const learningTurns = { 'stat-holdout': holdoutTurn, 'stat-crossval': crossvalTurn, 'stat-verdict': verdictTurn, 'stat-forest': forestTurn, 'stat-clusters': clustersTurn }
export const learningWhys = { 'stat-holdout': holdoutWhy, 'stat-crossval': crossvalWhy, 'stat-verdict': verdictWhy, 'stat-forest': forestWhy, 'stat-clusters': clustersWhy }
export const learningDrills = { 'stat-holdout': holdoutDrills, 'stat-crossval': crossvalDrills, 'stat-verdict': verdictDrills, 'stat-forest': forestDrills, 'stat-clusters': clustersDrills }
