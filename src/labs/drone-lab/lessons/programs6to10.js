// Each mission's starting program and its answer, in the three languages. The starting program runs but
// does not finish the mission: the learner replaces each TODO. missions.test.js proves both halves.

const program = (starter, solution) => ({ starter, solution })

export const PROGRAMS_6_TO_10 = {
  6: {
    js: program(`// MISSION: Fly 3 legs. Each leg is in the drone's own frame: turn, then fly forward.
// One matrix, pose, holds where the drone is and which way it faces.

function makeT(theta, tx, ty) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [[c,-s,tx],[s,c,ty],[0,0,1]];
}
function mulT(A, B) {
  const C = [[0,0,0],[0,0,0],[0,0,0]];
  for (let i=0;i<3;i++) for (let j=0;j<3;j++)
    C[i][j] = A[i].reduce((sum,v,k) => sum + v*B[k][j], 0);
  return C;
}

const legs = [[0, 180], [-Math.PI/2, 160], [Math.PI/2, 180]]; // [turn, forward]
let pose = makeT(0, 100, 300); // at (100, 300), facing right

for (const [turn, forward] of legs) {
  const turnT    = makeT(turn, 0, 0);
  const forwardT = makeT(0, forward, 0);

  // TODO: the pose after this leg. The turn happens first, in the drone's own frame,
  // so its matrix goes on the right of pose, and the forward move goes on the right of that.
  pose = pose;

  drone.rotate(turn);
  drone.moveTo(pose[0][2], pose[1][2]); // the last column is the position
}`, `function makeT(theta, tx, ty) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [[c,-s,tx],[s,c,ty],[0,0,1]];
}
function mulT(A, B) {
  const C = [[0,0,0],[0,0,0],[0,0,0]];
  for (let i=0;i<3;i++) for (let j=0;j<3;j++)
    C[i][j] = A[i].reduce((sum,v,k) => sum + v*B[k][j], 0);
  return C;
}

const legs = [[0, 180], [-Math.PI/2, 160], [Math.PI/2, 180]];
let pose = makeT(0, 100, 300);

for (const [turn, forward] of legs) {
  const turnT    = makeT(turn, 0, 0);
  const forwardT = makeT(0, forward, 0);
  pose = mulT(mulT(pose, turnT), forwardT);   // pose · turn · forward

  drone.rotate(turn);
  drone.moveTo(pose[0][2], pose[1][2]);
}`),
    python: program(`# MISSION: Fly 3 legs. Each leg is in the drone's own frame: turn, then fly forward.
# One matrix, pose, holds where the drone is and which way it faces.
import math as m

def make_T(theta, tx, ty):
    c, s = m.cos(theta), m.sin(theta)
    return [[c,-s,tx],[s,c,ty],[0,0,1]]

def mul_T(A, B):
    return [[sum(A[i][k]*B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

legs = [(0, 180), (-m.pi/2, 160), (m.pi/2, 180)]   # (turn, forward)
pose = make_T(0, 100, 300)   # at (100, 300), facing right

for turn, forward in legs:
    turn_T    = make_T(turn, 0, 0)
    forward_T = make_T(0, forward, 0)

    # TODO: the pose after this leg. The turn happens first, in the drone's own frame,
    # so its matrix goes on the right of pose, and the forward move goes on the right of that.
    pose = pose

    drone.rotate(turn)
    drone.move_to(pose[0][2], pose[1][2])   # the last column is the position`, `import math as m

def make_T(theta, tx, ty):
    c, s = m.cos(theta), m.sin(theta)
    return [[c,-s,tx],[s,c,ty],[0,0,1]]

def mul_T(A, B):
    return [[sum(A[i][k]*B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

legs = [(0, 180), (-m.pi/2, 160), (m.pi/2, 180)]
pose = make_T(0, 100, 300)

for turn, forward in legs:
    turn_T    = make_T(turn, 0, 0)
    forward_T = make_T(0, forward, 0)
    pose = mul_T(mul_T(pose, turn_T), forward_T)   # pose · turn · forward

    drone.rotate(turn)
    drone.move_to(pose[0][2], pose[1][2])`),
    matlab: program(`% MISSION: Fly 3 legs. Each leg is in the drone's own frame: turn, then fly forward.
% One matrix, pose, holds where the drone is and which way it faces.
makeT = @(theta, tx, ty) [cos(theta) -sin(theta) tx; sin(theta) cos(theta) ty; 0 0 1];

legs = [0 180; -pi/2 160; pi/2 180];   % turn, forward
pose = makeT(0, 100, 300);             % at (100, 300), facing right

for i = 1:3
  turn_T    = makeT(legs(i,1), 0, 0);
  forward_T = makeT(0, legs(i,2), 0);

  % TODO: the pose after this leg. The turn happens first, in the drone's own frame,
  % so its matrix goes on the right of pose, and the forward move goes on the right of that.
  pose = pose;

  drone_rotate(legs(i,1));
  drone_move_to(pose(1,3), pose(2,3));   % the last column is the position
end`, `makeT = @(theta, tx, ty) [cos(theta) -sin(theta) tx; sin(theta) cos(theta) ty; 0 0 1];

legs = [0 180; -pi/2 160; pi/2 180];
pose = makeT(0, 100, 300);

for i = 1:3
  turn_T    = makeT(legs(i,1), 0, 0);
  forward_T = makeT(0, legs(i,2), 0);
  pose = pose * turn_T * forward_T;

  drone_rotate(legs(i,1));
  drone_move_to(pose(1,3), pose(2,3));
end`),
  },

  7: {
    js: program(`// MISSION: Fly the straight line A→B while the wind pushes you off it.
// After each step, take out the part of the error that is across the path.

const pathStart = [80, 380];
const pathEnd   = [580, 120];
const pathVec   = [pathEnd[0]-pathStart[0], pathEnd[1]-pathStart[1]];

const STEPS = 5;
let currentPos = [...pathStart];

for (let i = 1; i <= STEPS; i++) {
  const wind  = [12 + 6*Math.random(), 22 + 6*Math.random()];
  const blown = [currentPos[0] + pathVec[0]/STEPS + wind[0], currentPos[1] + pathVec[1]/STEPS + wind[1]];
  const ideal = [pathStart[0] + (i/STEPS)*pathVec[0], pathStart[1] + (i/STEPS)*pathVec[1]];
  const error = [blown[0]-ideal[0], blown[1]-ideal[1]];

  // TODO: the part of error that lies along the path (being early or late is fine)
  const parallel = [0, 0];

  // TODO: the rest of error, which is across the path
  const drift = [0, 0];

  currentPos = [blown[0]-drift[0], blown[1]-drift[1]];
  drone.moveTo(currentPos[0], currentPos[1]);
}`, `const pathStart = [80, 380];
const pathEnd   = [580, 120];
const pathVec   = [pathEnd[0]-pathStart[0], pathEnd[1]-pathStart[1]];

const STEPS = 5;
let currentPos = [...pathStart];

for (let i = 1; i <= STEPS; i++) {
  const wind  = [12 + 6*Math.random(), 22 + 6*Math.random()];
  const blown = [currentPos[0] + pathVec[0]/STEPS + wind[0], currentPos[1] + pathVec[1]/STEPS + wind[1]];
  const ideal = [pathStart[0] + (i/STEPS)*pathVec[0], pathStart[1] + (i/STEPS)*pathVec[1]];
  const error = [blown[0]-ideal[0], blown[1]-ideal[1]];

  const parallel = math.project(error, pathVec);
  const drift = [error[0]-parallel[0], error[1]-parallel[1]];

  currentPos = [blown[0]-drift[0], blown[1]-drift[1]];
  drone.moveTo(currentPos[0], currentPos[1]);
}`),
    python: program(`# MISSION: Fly the straight line A→B while the wind pushes you off it.
# After each step, take out the part of the error that is across the path.
import random

path_start = [80, 380]
path_end   = [580, 120]
path_vec   = [path_end[0]-path_start[0], path_end[1]-path_start[1]]

STEPS = 5
current_pos = path_start[:]

for i in range(1, STEPS+1):
    wind  = [12 + 6*random.random(), 22 + 6*random.random()]
    blown = [current_pos[0] + path_vec[0]/STEPS + wind[0], current_pos[1] + path_vec[1]/STEPS + wind[1]]
    ideal = [path_start[0] + (i/STEPS)*path_vec[0], path_start[1] + (i/STEPS)*path_vec[1]]
    error = [blown[0]-ideal[0], blown[1]-ideal[1]]

    # TODO: the part of error that lies along the path (being early or late is fine)
    parallel = [0, 0]

    # TODO: the rest of error, which is across the path
    drift = [0, 0]

    current_pos = [blown[0]-drift[0], blown[1]-drift[1]]
    drone.move_to(current_pos[0], current_pos[1])`, `import random

path_start = [80, 380]
path_end   = [580, 120]
path_vec   = [path_end[0]-path_start[0], path_end[1]-path_start[1]]

STEPS = 5
current_pos = path_start[:]

for i in range(1, STEPS+1):
    wind  = [12 + 6*random.random(), 22 + 6*random.random()]
    blown = [current_pos[0] + path_vec[0]/STEPS + wind[0], current_pos[1] + path_vec[1]/STEPS + wind[1]]
    ideal = [path_start[0] + (i/STEPS)*path_vec[0], path_start[1] + (i/STEPS)*path_vec[1]]
    error = [blown[0]-ideal[0], blown[1]-ideal[1]]

    parallel = math.project(error, path_vec)
    drift = [error[0]-parallel[0], error[1]-parallel[1]]

    current_pos = [blown[0]-drift[0], blown[1]-drift[1]]
    drone.move_to(current_pos[0], current_pos[1])`),
    matlab: program(`% MISSION: Fly the straight line A to B while the wind pushes you off it.
% After each step, take out the part of the error that is across the path.
path_start = [80, 380];
path_end   = [580, 120];
path_vec   = path_end - path_start;

STEPS = 5;
current_pos = path_start;

for i = 1:STEPS
  wind  = [12 + 6*rand, 22 + 6*rand];
  blown = current_pos + path_vec/STEPS + wind;
  ideal = path_start + (i/STEPS)*path_vec;
  err   = blown - ideal;

  % TODO: the part of err that lies along the path: (err·path / path·path) times path
  parallel = [0, 0];

  % TODO: the rest of err, which is across the path
  drift = [0, 0];

  current_pos = blown - drift;
  drone_move_to(current_pos(1), current_pos(2));
end`, `path_start = [80, 380];
path_end   = [580, 120];
path_vec   = path_end - path_start;

STEPS = 5;
current_pos = path_start;

for i = 1:STEPS
  wind  = [12 + 6*rand, 22 + 6*rand];
  blown = current_pos + path_vec/STEPS + wind;
  ideal = path_start + (i/STEPS)*path_vec;
  err   = blown - ideal;

  parallel = (dot(err, path_vec) / dot(path_vec, path_vec)) * path_vec;
  drift = err - parallel;

  current_pos = blown - drift;
  drone_move_to(current_pos(1), current_pos(2));
end`),
  },

  8: {
    js: program(`// MISSION: Fly one smooth curve to the target without touching either wall.

function bezier2(P0, P1, P2, t) {
  const u = 1 - t;
  // TODO: u²·P0 + 2ut·P1 + t²·P2, for x and then for y
  return [
    P0[0],
    P0[1],
  ];
}

const P0 = [100, 400];  // start
const P2 = [560, 120];  // target

// TODO: the curve is pulled toward P1. With P1 halfway along it is a straight line, which hits a wall.
const P1 = [330, 260];

const STEPS = 30;
for (let i = 1; i <= STEPS; i++) {
  const pt = bezier2(P0, P1, P2, i / STEPS);
  drone.moveTo(pt[0], pt[1]);
}`, `function bezier2(P0, P1, P2, t) {
  const u = 1 - t;
  return [
    u*u*P0[0] + 2*u*t*P1[0] + t*t*P2[0],
    u*u*P0[1] + 2*u*t*P1[1] + t*t*P2[1],
  ];
}

const P0 = [100, 400];
const P2 = [560, 120];
const P1 = [180, 300];   // well to the left, so the curve climbs before it reaches the lower wall

const STEPS = 30;
for (let i = 1; i <= STEPS; i++) {
  const pt = bezier2(P0, P1, P2, i / STEPS);
  drone.moveTo(pt[0], pt[1]);
}`),
    python: program(`# MISSION: Fly one smooth curve to the target without touching either wall.
def bezier2(P0, P1, P2, t):
    u = 1 - t
    # TODO: u²·P0 + 2ut·P1 + t²·P2, for x and then for y
    return [
        P0[0],
        P0[1],
    ]

P0 = [100, 400]   # start
P2 = [560, 120]   # target

# TODO: the curve is pulled toward P1. With P1 halfway along it is a straight line, which hits a wall.
P1 = [330, 260]

STEPS = 30
for i in range(1, STEPS+1):
    pt = bezier2(P0, P1, P2, i/STEPS)
    drone.move_to(pt[0], pt[1])`, `def bezier2(P0, P1, P2, t):
    u = 1 - t
    return [
        u*u*P0[0] + 2*u*t*P1[0] + t*t*P2[0],
        u*u*P0[1] + 2*u*t*P1[1] + t*t*P2[1],
    ]

P0 = [100, 400]
P2 = [560, 120]
P1 = [180, 300]   # well to the left, so the curve climbs before it reaches the lower wall

STEPS = 30
for i in range(1, STEPS+1):
    pt = bezier2(P0, P1, P2, i/STEPS)
    drone.move_to(pt[0], pt[1])`),
    matlab: program(`% MISSION: Fly one smooth curve to the target without touching either wall.
P0 = [100, 400];   % start
P2 = [560, 120];   % target

% TODO: the curve is pulled toward P1. With P1 halfway along it is a straight line, which hits a wall.
P1 = [330, 260];

STEPS = 30;
for i = 1:STEPS
  t = i/STEPS;
  u = 1 - t;

  % TODO: u^2*P0 + 2ut*P1 + t^2*P2
  pt = P0;

  drone_move_to(pt(1), pt(2));
end`, `P0 = [100, 400];
P2 = [560, 120];
P1 = [180, 300];   % well to the left, so the curve climbs before it reaches the lower wall

STEPS = 30;
for i = 1:STEPS
  t = i/STEPS;
  u = 1 - t;
  pt = u^2*P0 + 2*u*t*P1 + t^2*P2;
  drone_move_to(pt(1), pt(2));
end`),
  },

  9: {
    js: program(`// MISSION: Climb from Y=380 to Y=200 with a PID controller, and stay there.

const TARGET_Y = 200;
const Kp = 0.5, Ki = 0.01, Kd = 0.1;

let measured = 380;
let eI    = 0;   // the errors added up so far
let ePrev = 0;   // the error one step ago

drone.moveTo(300, measured);

for (let step = 0; step < 60; step++) {
  // TODO: the error: how far the target is from the measured height
  const e = 0;

  // TODO: add this error to eI

  // TODO: the output u: Kp times the error, Ki times the sum, Kd times the change since ePrev
  const u = 0;

  measured = measured + u;
  drone.moveTo(300, measured);
  ePrev = e;
}`, `const TARGET_Y = 200;
const Kp = 0.5, Ki = 0.01, Kd = 0.1;

let measured = 380;
let eI    = 0;
let ePrev = 0;

drone.moveTo(300, measured);

for (let step = 0; step < 60; step++) {
  const e = TARGET_Y - measured;
  eI += e;
  const u = Kp*e + Ki*eI + Kd*(e - ePrev);

  measured = measured + u;
  drone.moveTo(300, measured);
  ePrev = e;
}`),
    python: program(`# MISSION: Climb from Y=380 to Y=200 with a PID controller, and stay there.
TARGET_Y = 200
Kp, Ki, Kd = 0.5, 0.01, 0.1

measured = 380
e_I    = 0   # the errors added up so far
e_prev = 0   # the error one step ago

drone.move_to(300, measured)

for step in range(60):
    # TODO: the error: how far the target is from the measured height
    e = 0

    # TODO: add this error to e_I

    # TODO: the output u: Kp times the error, Ki times the sum, Kd times the change since e_prev
    u = 0

    measured = measured + u
    drone.move_to(300, measured)
    e_prev = e`, `TARGET_Y = 200
Kp, Ki, Kd = 0.5, 0.01, 0.1

measured = 380
e_I    = 0
e_prev = 0

drone.move_to(300, measured)

for step in range(60):
    e = TARGET_Y - measured
    e_I += e
    u = Kp*e + Ki*e_I + Kd*(e - e_prev)

    measured = measured + u
    drone.move_to(300, measured)
    e_prev = e`),
    matlab: program(`% MISSION: Climb from Y=380 to Y=200 with a PID controller, and stay there.
TARGET_Y = 200;
Kp = 0.5; Ki = 0.01; Kd = 0.1;

measured = 380;
e_I = 0;      % the errors added up so far
e_prev = 0;   % the error one step ago

drone_move_to(300, measured);

for step = 1:60
  % TODO: the error: how far the target is from the measured height
  e = 0;

  % TODO: add this error to e_I

  % TODO: the output u: Kp times the error, Ki times the sum, Kd times the change since e_prev
  u = 0;

  measured = measured + u;
  drone_move_to(300, measured);
  e_prev = e;
end`, `TARGET_Y = 200;
Kp = 0.5; Ki = 0.01; Kd = 0.1;

measured = 380;
e_I = 0;
e_prev = 0;

drone_move_to(300, measured);

for step = 1:60
  e = TARGET_Y - measured;
  e_I = e_I + e;
  u = Kp*e + Ki*e_I + Kd*(e - e_prev);

  measured = measured + u;
  drone_move_to(300, measured);
  e_prev = e;
end`),
  },

  10: {
    js: program(`// CAPSTONE MISSION — the drone starts at [80, 400].
// 1. Reach Checkpoint A from below.
// 2. Land on Pad B from the left. Flying straight there from A hits the wall.

const checkpointA = [300, 160];
const landingPadB = [520, 360];

// Phase 1: go below the checkpoint, then fly up to it
drone.moveTo(300, 360);
drone.moveTo(checkpointA[0], checkpointA[1]);

// Phase 2
// TODO: first go to a point to the left of Pad B, at the pad's own height

drone.moveTo(landingPadB[0], landingPadB[1]);`, `const checkpointA = [300, 160];
const landingPadB = [520, 360];

drone.moveTo(300, 360);
drone.moveTo(checkpointA[0], checkpointA[1]);

drone.moveTo(280, 360);   // left of the pad, at its height, and clear of the wall
drone.moveTo(landingPadB[0], landingPadB[1]);`),
    python: program(`# CAPSTONE MISSION — the drone starts at [80, 400].
# 1. Reach Checkpoint A from below.
# 2. Land on Pad B from the left. Flying straight there from A hits the wall.

checkpoint_a = [300, 160]
landing_pad_b = [520, 360]

# Phase 1: go below the checkpoint, then fly up to it
drone.move_to(300, 360)
drone.move_to(checkpoint_a[0], checkpoint_a[1])

# Phase 2
# TODO: first go to a point to the left of Pad B, at the pad's own height

drone.move_to(landing_pad_b[0], landing_pad_b[1])`, `checkpoint_a = [300, 160]
landing_pad_b = [520, 360]

drone.move_to(300, 360)
drone.move_to(checkpoint_a[0], checkpoint_a[1])

drone.move_to(280, 360)   # left of the pad, at its height, and clear of the wall
drone.move_to(landing_pad_b[0], landing_pad_b[1])`),
    matlab: program(`% CAPSTONE MISSION — the drone starts at [80, 400].
% 1. Reach Checkpoint A from below.
% 2. Land on Pad B from the left. Flying straight there from A hits the wall.
checkpoint_a = [300, 160];
landing_pad_b = [520, 360];

% Phase 1: go below the checkpoint, then fly up to it
drone_move_to(300, 360);
drone_move_to(checkpoint_a(1), checkpoint_a(2));

% Phase 2
% TODO: first go to a point to the left of Pad B, at the pad's own height

drone_move_to(landing_pad_b(1), landing_pad_b(2));`, `checkpoint_a = [300, 160];
landing_pad_b = [520, 360];

drone_move_to(300, 360);
drone_move_to(checkpoint_a(1), checkpoint_a(2));

drone_move_to(280, 360);   % left of the pad, at its height, and clear of the wall
drone_move_to(landing_pad_b(1), landing_pad_b(2));`),
  },
}
