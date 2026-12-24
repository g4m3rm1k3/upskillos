// The learner's project is a folder of JavaScript files, one job per file. HOME says which file each
// top-level name lives in; a step's code goes to the file of the first name it defines, unless the
// step says otherwise with `file`. New names must be added here (curriculum.test.js checks).

export const FILES = [
  ['calculator.js', 'The front door: text goes in, answers come out (calculate, run, makeFunction).'],
  ['tokens.js', 'Reading text: digits, names and symbols become tokens.'],
  ['parse.js', 'Tokens become a tree that knows the order of operations.'],
  ['evaluate.js', 'Working out a tree: names, constants and functions.'],
  ['plot.js', 'The screen: world and pixel coordinates, axes, grid and curves.'],
  ['calculus.js', 'Numerical calculus: roots, slopes, areas.'],
  ['symbolic.js', 'Exact calculus on trees: derivatives, simplifying and integrating.'],
  ['curves.js', 'Parametric, polar and implicit curves.'],
  ['series.js', 'Sequences, series and their convergence tests, Taylor polynomials.'],
  ['matrix.js', 'Linear algebra: vectors, matrices, solving systems, eigenvalues.'],
  ['vectors.js', 'Vectors: dot and cross products, lengths.'],
  ['space.js', '3D points and the camera.'],
  ['surfaces.js', 'Surfaces z = f(x, y): grids, shading, contours.'],
  ['multi.js', 'Multivariable calculus: partial derivatives, optimization, multiple integrals, vector fields.'],
  ['ode.js', 'Differential equations: slope fields, solvers, exact solutions, phase portraits.'],
  ['complex.js', 'Complex numbers, Euler\'s formula and Fourier series.'],
  ['physics.js', 'Motion: bodies, forces, simulations and experiments.'],
  ['geometry.js', 'Geometry: where lines and circles meet.'],
  ['logic.js', 'Logic: a second small language, truth tables and valid arguments.'],
  ['sets.js', 'Sets, relations and functions on finite sets.'],
  ['integers.js', 'Whole numbers: remainders, gcd, primes, modular arithmetic and RSA.'],
  ['recursion.js', 'Induction checks and recursive algorithms.'],
  ['counting.js', 'Counting: choices, arrangements, groups and overlaps.'],
  ['probability.js', 'Probability: outcomes, distributions, Bayes and simulation.'],
  ['recurrences.js', 'Recurrences: closed forms, matrix powers, divide and conquer and generating functions.'],
  ['graphs.js', 'Graphs and trees: search, shortest paths, spanning trees and colouring.'],
  ['commands.js', 'Calculator commands such as zeros, integral and solve.'],
]

const GROUPS = {
  'calculator.js': 'calculate run makeFunction makeFunction2 makeEquation',
  'tokens.js': 'isDigit readNumber tokenize isLetter readName',
  'parse.js': 'num bin makeReader peek next isOp parsePrimary parseSum parseProduct parsePower parseUnary parse',
  'evaluate.js': 'evaluate CONSTANTS lookup FUNCTIONS callFunction',
  'plot.js': 'dot toScreenX toScreenY line drawAxes niceStep ticks drawGrid drawLabels toWorldX toWorldY sample plotFunction drawGraph pan dragView zoom traceAt drawTrace drawHole',
  'calculus.js': 'table signChanges bisect roots slope drawLineThrough derivative derivativeOf drawTangent newton extrema intersections riemann drawRiemann trapezoid simpson areaFunction areaBetween approach leftLimit rightLimit limit limitAtInfinity isContinuousAt discontinuity findDelta isDifferentiableAt secondDerivative concavity inflections meanValuePoints maxOn minOn lhopital sketch improperTable toInfinity settle fromSingular volumeOfRevolution shellVolume arcLength surfaceArea averageValue centroid',
  'symbolic.js': 'toText diff call hasVariable DERIVATIVES simplify derive implicitSlope implicitSlopeAt relatedRate normalSlopeAt isAntiderivative integ integrate monomial powerRule INTEGRALS antiOuter constantValue hasCall byParts definite',
  'curves.js': 'sampleParametric drawPath plotParametric polarPoint plotPolar crossing cellSegments plotImplicit parametricSlope parametricTangent parametricLength enclosedArea polarSlope polarArea polarLength',
  'vectors.js': 'sub3 cross normalize faceNormal dot3',
  'space.js': 'project rotate2 rotateZ rotateX toCamera line3 drawAxes3 dragCamera',
  'surfaces.js': 'surfaceGrid drawWireframe gridFaces faceDepth drawSurface heightColor drawContours gradient drawGraph3D',
  'commands.js': 'splitArgs COMMANDS readCommand',
  'physics.js': 'body drift simulate gravity series drawSeries velocityAt landing averageVelocity peak range displacement distance motion launch circling ladderTop kinematics finalSpeed work kinetic escapeSpeed pathSpeed acceleration bounceTime pendulum period netForce secondLaw incline placeShape tensions collide noise experiment measureG measureCooling normalModes body3 gravity3 drawTrail3 forceFrom equilibrium inertia rollingAcceleration pullTowards springEnergy cromer dragForce rk4Motion gravityOf angularMomentum stringWave pluck forceFromText STEPPERS runSetup fitView',
  'geometry.js': 'lineMeet circleLineMeet circlesMeet circleThrough',
  'logic.js': 'truthRows logicTokens parseNot parseLevel parseAnd parseOr parseImplies parseIff parseLogic evalLogic logicNames truthTable logicKind equivalent counterexample',
  'sets.js': 'setOf union intersect minus isSubset sameSet powerSet cartesian relationFrom holds isReflexive isSymmetric isTransitive classesOf isOneToOne isOnto',
  'integers.js': 'quotient mod gcd lcm bezout sieve primeFactors isPrime powMod modInverse rsaKeys encrypt decrypt',
  'recursion.js': 'firstFailure samePolynomial induction fibSlow countCalls memoize fib hanoi stamps treeCounts',
  'counting.js': 'allChoices nPr arrangements nCr pascal binomialRow sharedHole divisibleByAny sharings',
  'probability.js': 'chance distribution expectation variance given bayes binomialDist birthday estimate',
  'recurrences.js': 'linearRecurrence recurrenceRoots closedForm matrixPower divideAndConquer seriesProduct coinWays',
  'graphs.js': 'graphFrom degrees adjacencyMatrix walks bfs components eulerKind dijkstra kruskal colourGraph',
  'ode.js': 'drawSlopeField eulerStep solveODE errorOf orderOf heunStep rk4Step drawSolution equilibria isSolution separable separableIVP linearSolution exponentialModel halfLife coolingModel coolingRate logistic rk4System spring charRoots amplitude trajectory classifyLinear linearize',
  'complex.js': 'cmul ctext cabs carg fromPolar expSeries cexp complexEigen2 fourierCoefficients fourierSum harmonicResponse cdiv polyRoots',
  'multi.js': 'partials partialAt sliceX sliceY tangentPlane differential directionalDerivative rateAlong hessian jacobian newtonSystem criticalPoint classify gradientDescent lagrange doubleIntegral regionIntegral regionIntegralY polarIntegral changeOfVariables tripleIntegral sphericalIntegral drawField velocity lineIntegral curl2 potentialAt greenCircle flux divergence2 divergence3 curl3',
  'matrix.js': 'add scale combine drawArrow dotProduct norm angleBetween projectOnto cross2 coordinates matVec column drawTransformed rotation stretch shear matMul transpose identity plotTransformed augment swapRows scaleRow addRowMultiple rowEchelon backSubstitute solveSystem rref rank nullSpace det2 determinant minor detByCofactors inverse cramer isInvertible unit isOrthonormal gramSchmidt qr leastSquares fitLine fitPolynomial eigenvalueOf powerIteration characteristic eigenvalues eigenvectorsFor diagonalize matPower singularValues pivotOn reduceSteps',
  'series.js': 'sequence drawSequence partialSums geometricSum termTest integralTest factorial ratioTest alternatingSum powerSeries radiusOfConvergence taylorCoefficients taylorPolynomial lagrangeBound taylorTable taylorText sumOf toFraction toBase',
}

export const HOME = Object.fromEntries(Object.entries(GROUPS).flatMap(([file, names]) => names.split(' ').map(name => [name, file])))
export const PURPOSE = Object.fromEntries(FILES)
export const FILE_ORDER = FILES.map(([file]) => file)
