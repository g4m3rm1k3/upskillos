// Each mission's starting program and its answer, in the three languages. The starting program runs but
// does not finish the mission: the learner replaces each TODO. missions.test.js proves both halves.

const program = (starter, solution) => ({ starter, solution })

export const PROGRAMS_1_TO_5 = {
  1: {
    js: program(`// MISSION: Visit 3 waypoints in sequence.
// Drone starts at [100, 240].
// For each waypoint: work out the displacement from where the drone is, then move by it.

const waypoints = [[300, 140], [500, 240], [300, 340]];
let currentPos = [100, 240];

for (const wp of waypoints) {
  // TODO: the displacement d = wp - currentPos, one component at a time
  const d = [0, 0];

  drone.move(d[0], d[1]);

  // TODO: the drone is now at wp, so currentPos has to change
}`, `const waypoints = [[300, 140], [500, 240], [300, 340]];
let currentPos = [100, 240];

for (const wp of waypoints) {
  const d = [wp[0] - currentPos[0], wp[1] - currentPos[1]];
  drone.move(d[0], d[1]);
  currentPos = wp;   // the next displacement starts from here
}`),
    python: program(`# MISSION: Visit 3 waypoints in sequence.
# Drone starts at [100, 240].

waypoints = [[300, 140], [500, 240], [300, 340]]
current_pos = [100, 240]

for wp in waypoints:
    # TODO: the displacement d = wp - current_pos, one component at a time
    d = [0, 0]

    drone.move(d[0], d[1])

    # TODO: the drone is now at wp, so current_pos has to change`, `waypoints = [[300, 140], [500, 240], [300, 340]]
current_pos = [100, 240]

for wp in waypoints:
    d = [wp[0] - current_pos[0], wp[1] - current_pos[1]]
    drone.move(d[0], d[1])
    current_pos = wp   # the next displacement starts from here`),
    matlab: program(`% MISSION: Visit 3 waypoints in sequence.
% Drone starts at [100, 240].

waypoints = {[300,140], [500,240], [300,340]};
current_pos = [100, 240];

for i = 1:3
  wp = waypoints{i};
  % TODO: the displacement from current_pos to wp
  d = [0, 0];

  drone_move(d(1), d(2));

  % TODO: the drone is now at wp, so current_pos has to change
end`, `waypoints = {[300,140], [500,240], [300,340]};
current_pos = [100, 240];

for i = 1:3
  wp = waypoints{i};
  d = wp - current_pos;
  drone_move(d(1), d(2));
  current_pos = wp;   % the next displacement starts from here
end`),
  },

  2: {
    js: program(`// MISSION: Fly exactly 200 units toward the target — not all the way there.

const start  = [100, 240];
const target = [480, 380];
const SPEED  = 200;

const displacement = [target[0]-start[0], target[1]-start[1]];

// TODO: the direction alone, with length 1
const direction = [0, 0];

// TODO: that direction, SPEED units long
const moveVec = [0, 0];

drone.move(moveVec[0], moveVec[1]);`, `const start  = [100, 240];
const target = [480, 380];
const SPEED  = 200;

const displacement = [target[0]-start[0], target[1]-start[1]];
const direction = math.normalize(displacement);
const moveVec = [direction[0]*SPEED, direction[1]*SPEED];

drone.move(moveVec[0], moveVec[1]);`),
    python: program(`# MISSION: Fly exactly 200 units toward the target — not all the way there.
start  = [100, 240]
target = [480, 380]
SPEED  = 200

displacement = [target[0]-start[0], target[1]-start[1]]

# TODO: the direction alone, with length 1
direction = [0, 0]

# TODO: that direction, SPEED units long
move_vec = [0, 0]

drone.move(move_vec[0], move_vec[1])`, `start  = [100, 240]
target = [480, 380]
SPEED  = 200

displacement = [target[0]-start[0], target[1]-start[1]]
direction = math.normalize(displacement)
move_vec = [direction[0]*SPEED, direction[1]*SPEED]

drone.move(move_vec[0], move_vec[1])`),
    matlab: program(`% MISSION: Fly exactly 200 units toward the target — not all the way there.
start  = [100, 240];
target = [480, 380];
SPEED  = 200;

displacement = target - start;

% TODO: the direction alone, with length 1 (norm gives a vector's length)
direction = [0, 0];

% TODO: that direction, SPEED units long
move_vec = [0, 0];

drone_move(move_vec(1), move_vec(2));`, `start  = [100, 240];
target = [480, 380];
SPEED  = 200;

displacement = target - start;
direction = displacement / norm(displacement);
move_vec = direction * SPEED;

drone_move(move_vec(1), move_vec(2));`),
  },

  3: {
    js: program(`// MISSION: Land on two pads — each with a required approach direction.
// PAD-A: approach from the left  (required heading: [1, 0])
// PAD-B: approach from below     (required heading: [0, -1])

const padA = { pos: [320, 160], reqHeading: [1, 0]  };
const padB = { pos: [500, 340], reqHeading: [0, -1] };

// Wait to the left of PAD-A, and face it
drone.moveTo(100, 160);
const unitToA = math.normalize([padA.pos[0]-100, padA.pos[1]-160]);

// TODO: how well unitToA lines up with the required heading (1 = exactly)
const alignmentA = 0;

// The drone lands only when it is lined up
if (alignmentA > 0.95) drone.moveTo(padA.pos[0], padA.pos[1]);

// Wait below PAD-B, and face it
drone.moveTo(500, 440);
const unitToB = math.normalize([padB.pos[0]-500, padB.pos[1]-440]);

// TODO: the same for PAD-B
const alignmentB = 0;

if (alignmentB > 0.95) drone.moveTo(padB.pos[0], padB.pos[1]);`, `const padA = { pos: [320, 160], reqHeading: [1, 0]  };
const padB = { pos: [500, 340], reqHeading: [0, -1] };

drone.moveTo(100, 160);
const unitToA = math.normalize([padA.pos[0]-100, padA.pos[1]-160]);
const alignmentA = math.dot(unitToA, padA.reqHeading);
if (alignmentA > 0.95) drone.moveTo(padA.pos[0], padA.pos[1]);

drone.moveTo(500, 440);
const unitToB = math.normalize([padB.pos[0]-500, padB.pos[1]-440]);
const alignmentB = math.dot(unitToB, padB.reqHeading);
if (alignmentB > 0.95) drone.moveTo(padB.pos[0], padB.pos[1]);`),
    python: program(`# MISSION: Land on two pads — each with a required approach direction.
pad_a = {'pos': [320, 160], 'req_heading': [1, 0]}
pad_b = {'pos': [500, 340], 'req_heading': [0, -1]}

# Wait to the left of PAD-A, and face it
drone.move_to(100, 160)
unit_to_a = math.normalize([pad_a['pos'][0]-100, pad_a['pos'][1]-160])

# TODO: how well unit_to_a lines up with the required heading (1 = exactly)
alignment_a = 0

# The drone lands only when it is lined up
if alignment_a > 0.95:
    drone.move_to(pad_a['pos'][0], pad_a['pos'][1])

# Wait below PAD-B, and face it
drone.move_to(500, 440)
unit_to_b = math.normalize([pad_b['pos'][0]-500, pad_b['pos'][1]-440])

# TODO: the same for PAD-B
alignment_b = 0

if alignment_b > 0.95:
    drone.move_to(pad_b['pos'][0], pad_b['pos'][1])`, `pad_a = {'pos': [320, 160], 'req_heading': [1, 0]}
pad_b = {'pos': [500, 340], 'req_heading': [0, -1]}

drone.move_to(100, 160)
unit_to_a = math.normalize([pad_a['pos'][0]-100, pad_a['pos'][1]-160])
alignment_a = math.dot(unit_to_a, pad_a['req_heading'])
if alignment_a > 0.95:
    drone.move_to(pad_a['pos'][0], pad_a['pos'][1])

drone.move_to(500, 440)
unit_to_b = math.normalize([pad_b['pos'][0]-500, pad_b['pos'][1]-440])
alignment_b = math.dot(unit_to_b, pad_b['req_heading'])
if alignment_b > 0.95:
    drone.move_to(pad_b['pos'][0], pad_b['pos'][1])`),
    matlab: program(`% MISSION: Land on two pads — each with a required approach direction.
pad_a = [320, 160];  req_a = [1, 0];
pad_b = [500, 340];  req_b = [0, -1];

% Wait to the left of PAD-A, and face it
drone_move_to(100, 160);
to_a = pad_a - [100, 160];
unit_a = to_a / norm(to_a);

% TODO: how well unit_a lines up with req_a (1 = exactly)
alignment_a = 0;

% The drone lands only when it is lined up
if alignment_a > 0.95
  drone_move_to(pad_a(1), pad_a(2));
end

% Wait below PAD-B, and face it
drone_move_to(500, 440);
to_b = pad_b - [500, 440];
unit_b = to_b / norm(to_b);

% TODO: the same for PAD-B
alignment_b = 0;

if alignment_b > 0.95
  drone_move_to(pad_b(1), pad_b(2));
end`, `pad_a = [320, 160];  req_a = [1, 0];
pad_b = [500, 340];  req_b = [0, -1];

drone_move_to(100, 160);
to_a = pad_a - [100, 160];
unit_a = to_a / norm(to_a);
alignment_a = dot(unit_a, req_a);
if alignment_a > 0.95
  drone_move_to(pad_a(1), pad_a(2));
end

drone_move_to(500, 440);
to_b = pad_b - [500, 440];
unit_b = to_b / norm(to_b);
alignment_b = dot(unit_b, req_b);
if alignment_b > 0.95
  drone_move_to(pad_b(1), pad_b(2));
end`),
  },

  4: {
    js: program(`// MISSION: Fly to 4 targets. At each one, turn to face the next, then fly the way you face.

let heading = [0, -1]; // pointing up
let pos     = [330, 380];
const targets = [[200, 200], [480, 140], [540, 360], [160, 360]];

for (const tgt of targets) {
  const diff  = [tgt[0]-pos[0], tgt[1]-pos[1]];
  const dist  = math.magnitude(diff);
  const toTgt = math.normalize(diff);

  // TODO: the signed angle from heading to toTgt, from their cross and dot products
  const angle = 0;

  drone.rotate(angle);
  heading = math.matMul(math.rotationMatrix(angle), heading); // the way the drone faces now
  drone.move(heading[0]*dist, heading[1]*dist);
  pos = tgt;
}`, `let heading = [0, -1];
let pos     = [330, 380];
const targets = [[200, 200], [480, 140], [540, 360], [160, 360]];

for (const tgt of targets) {
  const diff  = [tgt[0]-pos[0], tgt[1]-pos[1]];
  const dist  = math.magnitude(diff);
  const toTgt = math.normalize(diff);

  // cross is |a||b|sin and dot is |a||b|cos, so atan2 of the two is the angle, with its sign
  const angle = Math.atan2(math.cross2d(heading, toTgt), math.dot(heading, toTgt));

  drone.rotate(angle);
  heading = math.matMul(math.rotationMatrix(angle), heading);
  drone.move(heading[0]*dist, heading[1]*dist);
  pos = tgt;
}`),
    python: program(`# MISSION: Fly to 4 targets. At each one, turn to face the next, then fly the way you face.
import math as m

heading = [0, -1]   # pointing up
pos     = [330, 380]
targets = [[200, 200], [480, 140], [540, 360], [160, 360]]

for tgt in targets:
    diff   = [tgt[0]-pos[0], tgt[1]-pos[1]]
    dist   = math.magnitude(diff)
    to_tgt = math.normalize(diff)

    # TODO: the signed angle from heading to to_tgt, from their cross and dot products (m.atan2)
    angle = 0

    drone.rotate(angle)
    heading = math.mat_mul(math.rotation_matrix(angle), heading)   # the way the drone faces now
    drone.move(heading[0]*dist, heading[1]*dist)
    pos = tgt`, `import math as m

heading = [0, -1]
pos     = [330, 380]
targets = [[200, 200], [480, 140], [540, 360], [160, 360]]

for tgt in targets:
    diff   = [tgt[0]-pos[0], tgt[1]-pos[1]]
    dist   = math.magnitude(diff)
    to_tgt = math.normalize(diff)

    # cross is |a||b|sin and dot is |a||b|cos, so atan2 of the two is the angle, with its sign
    angle = m.atan2(math.cross2d(heading, to_tgt), math.dot(heading, to_tgt))

    drone.rotate(angle)
    heading = math.mat_mul(math.rotation_matrix(angle), heading)
    drone.move(heading[0]*dist, heading[1]*dist)
    pos = tgt`),
    matlab: program(`% MISSION: Fly to 4 targets. At each one, turn to face the next, then fly the way you face.
heading = [0, -1];   % pointing up
pos = [330, 380];
targets = {[200,200],[480,140],[540,360],[160,360]};

for i = 1:4
  tgt = targets{i};
  diffv = tgt - pos;
  dist = norm(diffv);
  to_tgt = diffv / dist;
  crossz = heading(1)*to_tgt(2) - heading(2)*to_tgt(1);

  % TODO: the signed angle from heading to to_tgt, from crossz and their dot product
  angle = 0;

  drone_rotate(angle);
  R = [cos(angle) -sin(angle); sin(angle) cos(angle)];
  heading = (R * heading')';   % the way the drone faces now
  drone_move(heading(1)*dist, heading(2)*dist);
  pos = tgt;
end`, `heading = [0, -1];
pos = [330, 380];
targets = {[200,200],[480,140],[540,360],[160,360]};

for i = 1:4
  tgt = targets{i};
  diffv = tgt - pos;
  dist = norm(diffv);
  to_tgt = diffv / dist;
  crossz = heading(1)*to_tgt(2) - heading(2)*to_tgt(1);

  % the cross product holds sin and the dot product cos, so atan2 gives the angle with its sign
  angle = atan2(crossz, dot(heading, to_tgt));

  drone_rotate(angle);
  R = [cos(angle) -sin(angle); sin(angle) cos(angle)];
  heading = (R * heading')';
  drone_move(heading(1)*dist, heading(2)*dist);
  pos = tgt;
end`),
  },

  5: {
    js: program(`// MISSION: Navigate 4 waypoints by turning your heading with a rotation matrix.

const waypoints = [[340,120],[540,240],[340,360],[140,240]];
let currentPos  = [140, 240];
let heading     = [0, -1]; // pointing up

for (const wp of waypoints) {
  const toWp = [wp[0]-currentPos[0], wp[1]-currentPos[1]];
  const dist = math.magnitude(toWp);

  const targetAngle  = Math.atan2(toWp[1], toWp[0]);
  const currentAngle = Math.atan2(heading[1], heading[0]);

  // TODO: how far to turn
  const dTheta = 0;

  // TODO: the 2×2 rotation matrix for dTheta
  const R = [
    [0, 0],
    [0, 0],
  ];

  // TODO: the heading after the turn
  const newHeading = [0, 0];

  drone.rotate(dTheta);
  drone.move(newHeading[0]*dist, newHeading[1]*dist); // forward, the way it now faces
  heading    = newHeading;
  currentPos = wp;
}`, `const waypoints = [[340,120],[540,240],[340,360],[140,240]];
let currentPos  = [140, 240];
let heading     = [0, -1];

for (const wp of waypoints) {
  const toWp = [wp[0]-currentPos[0], wp[1]-currentPos[1]];
  const dist = math.magnitude(toWp);

  const targetAngle  = Math.atan2(toWp[1], toWp[0]);
  const currentAngle = Math.atan2(heading[1], heading[0]);
  const dTheta = targetAngle - currentAngle;

  const R = [
    [Math.cos(dTheta), -Math.sin(dTheta)],
    [Math.sin(dTheta),  Math.cos(dTheta)],
  ];
  const newHeading = math.matMul(R, heading);

  drone.rotate(dTheta);
  drone.move(newHeading[0]*dist, newHeading[1]*dist);
  heading    = newHeading;
  currentPos = wp;
}`),
    python: program(`# MISSION: Navigate 4 waypoints by turning your heading with a rotation matrix.
import math as m

waypoints = [[340,120],[540,240],[340,360],[140,240]]
current_pos = [140, 240]
heading = [0, -1]   # pointing up

for wp in waypoints:
    to_wp = [wp[0]-current_pos[0], wp[1]-current_pos[1]]
    dist  = math.magnitude(to_wp)

    target_angle  = m.atan2(to_wp[1], to_wp[0])
    current_angle = m.atan2(heading[1], heading[0])

    # TODO: how far to turn
    d_theta = 0

    # TODO: the 2×2 rotation matrix for d_theta (m.cos, m.sin)
    R = [[0, 0],
         [0, 0]]

    # TODO: the heading after the turn
    new_heading = [0, 0]

    drone.rotate(d_theta)
    drone.move(new_heading[0]*dist, new_heading[1]*dist)   # forward, the way it now faces
    heading     = new_heading
    current_pos = wp`, `import math as m

waypoints = [[340,120],[540,240],[340,360],[140,240]]
current_pos = [140, 240]
heading = [0, -1]

for wp in waypoints:
    to_wp = [wp[0]-current_pos[0], wp[1]-current_pos[1]]
    dist  = math.magnitude(to_wp)

    target_angle  = m.atan2(to_wp[1], to_wp[0])
    current_angle = m.atan2(heading[1], heading[0])
    d_theta = target_angle - current_angle

    R = [[m.cos(d_theta), -m.sin(d_theta)],
         [m.sin(d_theta),  m.cos(d_theta)]]
    new_heading = math.mat_mul(R, heading)

    drone.rotate(d_theta)
    drone.move(new_heading[0]*dist, new_heading[1]*dist)
    heading     = new_heading
    current_pos = wp`),
    matlab: program(`% MISSION: Navigate 4 waypoints by turning your heading with a rotation matrix.
waypoints = {[340,120],[540,240],[340,360],[140,240]};
current_pos = [140, 240];
heading = [0; -1];   % a column, pointing up

for i = 1:4
  wp = waypoints{i};
  to_wp = wp - current_pos;
  dist  = norm(to_wp);

  target_angle  = atan2(to_wp(2), to_wp(1));
  current_angle = atan2(heading(2), heading(1));

  % TODO: how far to turn
  d_theta = 0;

  % TODO: the 2x2 rotation matrix for d_theta
  R = zeros(2);

  % TODO: the heading after the turn
  new_heading = [0; 0];

  drone_rotate(d_theta);
  drone_move(new_heading(1)*dist, new_heading(2)*dist);   % forward, the way it now faces
  heading = new_heading;
  current_pos = wp;
end`, `waypoints = {[340,120],[540,240],[340,360],[140,240]};
current_pos = [140, 240];
heading = [0; -1];

for i = 1:4
  wp = waypoints{i};
  to_wp = wp - current_pos;
  dist  = norm(to_wp);

  target_angle  = atan2(to_wp(2), to_wp(1));
  current_angle = atan2(heading(2), heading(1));
  d_theta = target_angle - current_angle;

  R = [cos(d_theta) -sin(d_theta); sin(d_theta) cos(d_theta)];
  new_heading = R * heading;

  drone_rotate(d_theta);
  drone_move(new_heading(1)*dist, new_heading(2)*dist);
  heading = new_heading;
  current_pos = wp;
end`),
  },
}
