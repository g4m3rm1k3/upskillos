// The missions: what each teaches, its starting code, target and obstacles.

// ================================================================
//  MISSIONS  (0-4 = beginner, 5-9 = intermediate/advanced)
// ================================================================
export const MISSIONS = [

  // ── CHAPTER 1: FIRST STEPS ─────────────────────────────────────
  {
    id:0, title:"Hello, Robot!", badge:"Hello World", hue:"green",
    chapter:"ch1",
    tagline:"Change one number. Watch the arm move. That's all there is to it.",
    numJoints:1, lengths:[150], targetX:106, targetY:106, targetAngle:null, tolerance:35, scene:"plain",
    starterCode:
`# Welcome to the Robot Arm Simulator!
# This arm has ONE joint (J1) and ONE link (150 mm long).
#
# Change the number below to rotate the arm.
# Positive = counter-clockwise, Negative = clockwise.
# Try: 0, 45, 90, -30 ...

theta1 = 0   # degrees

# Send the angle to the arm:
joint_angles = [theta1]`,
    matlabStarterCode:
`% Welcome to the Robot Arm Simulator!
% This arm has ONE joint (J1) and ONE link (150 mm long).
%
% Change the number below to rotate the arm.
% Positive = counter-clockwise, Negative = clockwise.

theta1 = 0;   % degrees

joint_angles = [theta1];`,
    tutorial:[
      { heading:"What is a Robot Arm?",
        body:`A robot arm is a chain of rigid LINKS
connected by JOINTS.

Each joint has one degree of freedom:
it rotates by some angle θ (theta).

This simulator has a 2D planar arm.
Real industrial robots (UR5, KUKA, ABB)
use the same math — just in 3D.

▶  Press Run (or Ctrl+Enter) and watch
   the arm snap to your chosen angle.` },
      { heading:"Angles and Degrees",
        body:`θ = 0°   → arm points RIGHT   (3 o'clock)
θ = 90°  → arm points UP      (12 o'clock)
θ = 180° → arm points LEFT    (9 o'clock)
θ = -90° → arm points DOWN    (6 o'clock)

The small arrows at each joint show:
  Green → local X-axis
  Red   → local Y-axis

These axes ROTATE with the joint —
that's the local coordinate FRAME.` },
      { heading:"Your Mission",
        body:`The dashed circle is the TARGET.
Get the arm tip (the gripper ⊕) inside it.

1. Read the HUD (top-left) — it shows
   the current tip position x and y.

2. Adjust theta1 until the tip is
   close to (106, 106) mm.

Hint: which angle points at 45°?
  → cos(45°) = sin(45°) = 0.707
  → x = 150 × 0.707 ≈ 106

When you're in the circle: ✓ DONE!` },
    ],
  },

  {
    id:1, title:"Trig Makes Arms Move", badge:"Trig Review", hue:"teal",
    chapter:"ch1",
    tagline:"sin and cos tell you exactly where the tip lands — no guessing needed.",
    numJoints:1, lengths:[150], targetX:120, targetY:90, targetAngle:null, tolerance:10, scene:"plain",
    starterCode:
`# FK Formula for 1 joint:
#   x = L * cos(theta)    ← how far right
#   y = L * sin(theta)    ← how far up
#
# L = 150 mm,  Target ≈ (120, 90)
# Adjust theta1 until x ≈ 120 and y ≈ 90

L = 150
theta1 = 30   # degrees — try adjusting this

x = L * cos(radians(theta1))
y = L * sin(radians(theta1))
print("tip x =", round(x, 1), "mm")
print("tip y =", round(y, 1), "mm")

# Hint: atan2(90, 120) gives the exact angle
joint_angles = [theta1]`,
    matlabStarterCode:
`% FK Formula for 1 joint:
%   x = L * cos(t)    <- how far right
%   y = L * sin(t)    <- how far up
%
% L = 150 mm,  Target ~ (120, 90)

L = 150;
theta1 = 30;   % degrees — adjust this

t = deg2rad(theta1);
x = L * cos(t);
y = L * sin(t);
fprintf('tip x = %.1f mm', x)
fprintf('tip y = %.1f mm', y)

% Hint: rad2deg(atan2(90, 120)) gives the exact angle
joint_angles = [theta1];`,
    tutorial:[
      { heading:"Sine and Cosine",
        body:`Imagine a point moving around a circle
of radius L.  At angle θ from horizontal:

  x = L · cos(θ)
  y = L · sin(θ)

Key values to remember:
  θ =  0° → cos=1,    sin=0    → tip at (L, 0)
  θ = 30° → cos=0.87, sin=0.5  → tip at (130, 75)
  θ = 45° → cos=0.71, sin=0.71 → tip at (106, 106)
  θ = 60° → cos=0.5,  sin=0.87 → tip at (75, 130)
  θ = 90° → cos=0,    sin=1    → tip at (0, 150)` },
      { heading:"Radians vs Degrees",
        body:`Python's cos() and sin() expect RADIANS.
MATLAB's cos() and sin() also expect RADIANS.

Convert:  radians = degrees × π / 180

Python:  radians(30) = 0.5236  ← from math import *
MATLAB:  deg2rad(30) = 0.5236

Going back:
Python:  degrees(0.5236) = 30.0
MATLAB:  rad2deg(0.5236) = 30.0

In the Matrix View (MATLAB tab) you'll
see both radians and degrees side by side.` },
      { heading:"Solve for θ",
        body:`If you KNOW the target (x=120, y=90):
  dist = sqrt(120² + 90²) = 150  ← same as L

Great — the target is exactly on the
circle of radius L=150.

The angle that hits (120, 90):
  θ = atan2(y, x)
    = atan2(90, 120)
    ≈ 36.87°

So theta1 = 36.87 should solve it.
Try it — then go to Mission 2 where
we automate this calculation.` },
    ],
  },

  {
    id:2, title:"Aim Automatically", badge:"atan2", hue:"orange",
    chapter:"ch1",
    tagline:"atan2(y, x) computes the angle you need — the foundation of inverse kinematics.",
    numJoints:1, lengths:[150], targetX:75, targetY:130, targetAngle:null, tolerance:22, scene:"plain",
    starterCode:
`# atan2(y, x) gives the angle pointing at (x, y)
# It's the inverse of cos/sin — crucial for IK.
#
# Target: (75, 130)

L = 150
target_x = 75
target_y = 130

# TODO: the angle that points at (target_x, target_y), in degrees.
# atan2 gives it in radians, and takes y first.
theta1 = 0
print("computed angle:", round(theta1, 2), "deg")

# Check the tip position:
x = L * cos(radians(theta1))
y = L * sin(radians(theta1))
print("tip:", round(x,1), round(y,1))

joint_angles = [theta1]`,
    matlabStarterCode:
`% atan2(y, x) gives the angle pointing at (x, y).
% MATLAB: atan2 returns radians — use rad2deg() to convert.
%
% Target: (75, 130)

L = 150;
target_x = 75;
target_y = 130;

% TODO: the angle that points at (target_x, target_y), in degrees.
% atan2 gives it in radians, and takes y first.
theta1 = 0;
fprintf('computed angle: %.2f deg', theta1)

% Verify:
t = deg2rad(theta1);
x = L * cos(t);
y = L * sin(t);
fprintf('tip: %.1f  %.1f mm', x, y)

joint_angles = [theta1];`,
    tutorial:[
      { heading:"atan2 — The Inverse",
        body:`cos(θ) = x/L   and   sin(θ) = y/L

To go backwards (x,y → θ) use atan2:
  θ = atan2(y, x)

Why atan2 and not just atan(y/x)?
atan(y/x) fails when x ≤ 0 — it
can't tell which quadrant you're in.

atan2(y, x) uses BOTH signs to return
a value in the full range [-180°, +180°].

Example:
  atan2(130, 75)  ≈  60°   ← Q1 ✓
  atan2(130, -75) ≈ 120°   ← Q2 ✓
  atan(130/-75)   ≈ -60°   ← WRONG` },
      { heading:"Reachability Check",
        body:`Before computing the angle, always check:
is the target REACHABLE?

For a 1-link arm of length L:
  dist = sqrt(x² + y²)

  if dist ≤ L → reachable  ✓
  if dist > L → out of reach ✗

For this target:
  dist = sqrt(75² + 130²)
       = sqrt(5625 + 16900)
       = sqrt(22525)
       ≈ 150.1 mm ≈ L

Just barely on the edge!` },
      { heading:"Where This Leads",
        body:`For a SINGLE-LINK arm, atan2 gives the
exact answer in one line of code.

For TWO links, it gets more interesting:
  • There are TWO solutions (elbow up / down)
  • We need the law of cosines

For SIX links (like a UR5 robot):
  • There are up to 16 solutions
  • Solved numerically using the Jacobian

All of this builds on atan2.
You just learned the foundation of
Inverse Kinematics (IK).` },
    ],
  },

  // ── CHAPTER 2: MULTI-LINK ARMS ─────────────────────────────────
  {
    id:3, title:"Add an Elbow", badge:"2-Joint FK", hue:"purple",
    chapter:"ch2",
    tagline:"Chain two links. The tip position adds — that's the heart of forward kinematics.",
    numJoints:2, lengths:[120, 80], targetX:160, targetY:80, targetAngle:null, tolerance:30, scene:"plain",
    starterCode:
`# 2-Joint FK Formula:
#   x = L1*cos(t1) + L2*cos(t1+t2)
#   y = L1*sin(t1) + L2*sin(t1+t2)
#
# Key insight: theta2 is RELATIVE to link 1.
# The second term uses (t1+t2) — the TOTAL rotation.

L1 = 120
L2 = 80
theta1 = 30   # shoulder — moves the WHOLE arm
theta2 = 20   # elbow — moves only link 2

x = L1*cos(radians(theta1)) + L2*cos(radians(theta1 + theta2))
y = L1*sin(radians(theta1)) + L2*sin(radians(theta1 + theta2))
print("tip:", round(x,1), round(y,1), "mm")
print("target: (160, 80)")

joint_angles = [theta1, theta2]`,
    matlabStarterCode:
`% 2-Joint FK Formula:
%   x = L1*cos(t1) + L2*cos(t1+t2)
%   y = L1*sin(t1) + L2*sin(t1+t2)
%
% theta2 is relative to link 1 — total rotation = t1+t2

L1 = 120;  L2 = 80;
theta1 = 30;   % shoulder — moves the whole arm
theta2 = 20;   % elbow — moves only link 2

t1 = deg2rad(theta1);
t2 = deg2rad(theta2);

x = L1*cos(t1) + L2*cos(t1+t2);
y = L1*sin(t1) + L2*sin(t1+t2);
fprintf('tip: %.1f  %.1f mm', x, y)
fprintf('target: (160, 80)')

joint_angles = [theta1, theta2];`,
    tutorial:[
      { heading:"Chaining Two Links",
        body:`Link 1 tip = (L1·cos θ₁,  L1·sin θ₁)
Link 2 ADDS onto link 1's tip:
  x = L1·cos θ₁ + L2·cos(θ₁+θ₂)
  y = L1·sin θ₁ + L2·sin(θ₁+θ₂)

Why θ₁+θ₂ in the second term?
Because θ₂ is defined RELATIVE to link 1.
If link 1 rotated 30° and then the elbow
added 20°, the total world rotation is 50°.

This "relative angles add up" rule is
the foundation of the FK chain.` },
      { heading:"Joint Hierarchy",
        body:`Try this to build intuition:

1. Set theta2 = 0.
   Adjust theta1 → whole arm rotates.

2. Set theta1 = 30 (fixed).
   Adjust theta2 → only link 2 moves.
   Notice: link 1's position doesn't change.

3. Now adjust BOTH.
   They combine to reach any point in
   the reachable workspace.

This hierarchy is exactly how industrial
robots work — each joint only "sees"
the joints downstream from it.` },
      { heading:"Adjust to Reach (160, 80)",
        body:`Start: theta1=30, theta2=20 → too high.

Reducing theta2 pulls the tip DOWN.
Try theta2 = -20 and see what happens.

For the exact solution:
  The target is inside the workspace
  (L1+L2 = 200, distance to target ≈ 178).

  Adjust theta1 upward slightly,
  theta2 more negative, until you're
  inside the dashed circle.

The Matrix View (MATLAB tab) shows
the 4×4 matrix for EACH joint position.` },
    ],
  },

  {
    id:4, title:"Reach Any Point", badge:"Workspace", hue:"orange",
    chapter:"ch2",
    tagline:"The workspace is an annulus. Reach the far-left target by thinking about what theta1 has to be.",
    numJoints:2, lengths:[120, 80], targetX:-90, targetY:150, targetAngle:null, tolerance:35, scene:"plain",
    starterCode:
`# Target: (-90, 150) — left side of the workspace
#
# Insight: to reach NEGATIVE x, theta1 must be > 90°
# (the arm has to swing past vertical into Q2)
#
# Start here and adjust:

L1 = 120
L2 = 80
theta1 = 100  # shoulder — try 100 → 130
theta2 = 0    # elbow — try adjusting this too

x = L1*cos(radians(theta1)) + L2*cos(radians(theta1 + theta2))
y = L1*sin(radians(theta1)) + L2*sin(radians(theta1 + theta2))
print("tip:", round(x,1), round(y,1))
print("target: (-90, 150)")

joint_angles = [theta1, theta2]`,
    matlabStarterCode:
`% Target: (-90, 150) — left side of the workspace
%
% To reach NEGATIVE x, theta1 must be > 90 degrees.

L1 = 120;  L2 = 80;
theta1 = 100;   % try 100 to 130
theta2 = 0;     % elbow — adjust this too

t1 = deg2rad(theta1);
t2 = deg2rad(theta2);

x = L1*cos(t1) + L2*cos(t1+t2);
y = L1*sin(t1) + L2*sin(t1+t2);
fprintf('tip: %.1f  %.1f mm', x, y)
fprintf('target: (-90, 150)')

joint_angles = [theta1, theta2];`,
    tutorial:[
      { heading:"The Workspace",
        body:`For a 2-link arm (L1=120, L2=80):

WORKSPACE = all reachable points.
Shape: an ANNULUS (ring).

  Outer radius = L1 + L2 = 200 mm
    (arm fully extended)
  Inner radius = |L1 - L2| = 40 mm
    (arm fully folded)

Any point where 40 ≤ dist ≤ 200
is reachable. Points outside this
ring cannot be reached — IK would
give you D > 1 or D < −1.` },
      { heading:"Two Solutions",
        body:`Most points in the workspace have
TWO solutions:

  Elbow UP:   theta2 > 0
  Elbow DOWN: theta2 < 0

Both reach the same tip position!
Industrial robots choose based on:
  • Avoiding obstacles
  • Not flipping the wrist
  • Staying near current position

This is called the IK CONFIGURATION
SPACE problem — beyond this mission,
but now you know it exists.` },
      { heading:"What's Next",
        body:`You've mastered:
  ✓ 1-joint arm (trig)
  ✓ atan2 (inverse trig)
  ✓ 2-joint arm (chain formula)
  ✓ Workspace (reachability)

The next chapter introduces 4×4 matrices.
They might seem like overkill for 2D —
but they're what makes 3D robots possible.

In 3D you have:
  3 position values (x, y, z)
  3 orientation values (roll, pitch, yaw)

A 4×4 matrix captures ALL 6 at once.
Mission 5 shows WHY.` },
    ],
  },

  // ── CHAPTER 3: MATRIX MECHANICS (former missions 0-4) ──────────
  {
    id:5, title:"Why 4×4? The Translation Problem", badge:"Foundation", hue:"teal",
    chapter:"ch3",
    tagline:"A 3×3 matrix can rotate. It cannot translate. See why one extra dimension changes everything.",
    numJoints:2, lengths:[120,90], targetX:140, targetY:100, targetAngle:null, tolerance:22, scene:"plain",
    starterCode:
`# Forward kinematics — given angles, where does the arm end up?
# Arm: L1 = 120mm,  L2 = 90mm
# Target: (140, 100)

L1 = 120
L2 = 90

# Set joint angles in degrees:
theta1 = 30    # shoulder — rotates the whole arm
theta2 = -20   # elbow    — rotates only the second link

# FK formula (what the 4x4 matrices compute):
x = L1 * cos(radians(theta1)) + L2 * cos(radians(theta1 + theta2))
y = L1 * sin(radians(theta1)) + L2 * sin(radians(theta1 + theta2))
print("tip x =", round(x, 2), "mm")
print("tip y =", round(y, 2), "mm")

# Adjust until the arm reaches the green target.
joint_angles = [theta1, theta2]`,
    matlabStarterCode:
`%% 4x4 Homogeneous Transforms — Forward Kinematics
%% Arm: L1=120mm, L2=90mm  ->  Target: (140, 100)

L1 = 120;
L2 = 90;
theta1 = 30;   %% shoulder (degrees)
theta2 = -20;  %% elbow (degrees)

t1 = deg2rad(theta1);
t2 = deg2rad(theta2);

x = L1 * cos(t1) + L2 * cos(t1 + t2);
y = L1 * sin(t1) + L2 * sin(t1 + t2);
fprintf('tip x = %.2f mm', x)
fprintf('tip y = %.2f mm', y)

%% Switch to Matrix View to see full 4x4 matrices.
joint_angles = [theta1, theta2];`,
    tutorial:[
      { heading:"Why 3×3 fails",
        body:`A 2×2 rotation matrix R multiplied by
any vector [x, y] always produces a
vector through the ORIGIN.

Translation — moving by (dx, dy) — is
NOT a linear operation. You can't
represent it with R·v alone.

To see why: R·[0,0] = [0,0] always.
So if the arm is at the origin, no
rotation can move it anywhere.` },
      { heading:"The 4×4 fix",
        body:`Append a 1 to every point:
  [x, y]  →  [x, y, 0, 1]

Now one 4×4 matrix does BOTH:

  [ cos t  -sin t  0  dx ] [ x ]
  [ sin t   cos t  0  dy ] [ y ]
  [   0       0    1   0 ] [ 0 ]
  [   0       0    0   1 ] [ 1 ]

Top-left = rotation.  Right col = translation.
Bottom row = always [0,0,0,1].

This is why every robotics library
(ROS, MATLAB, URScript) uses 4×4.` },
      { heading:"Reading the matrix",
        body:`After one joint (angle t₁, length L₁):

T₁ = Rz(t₁) · Txy(L₁, 0)

Right column (col 4) = joint position:
  T₁(1,4) = L₁·cos(t₁)   ← x
  T₁(2,4) = L₁·sin(t₁)   ← y

Columns 1-2 = where local X and Y
point in world coordinates.

Switch to MATLAB tab — watch those
exact numbers change as you Run.` },
    ],
  },

  {
    id:6, title:"Chaining Transforms: Pick Up a Part", badge:"Fwd Kinematics", hue:"orange",
    chapter:"ch3",
    tagline:"Each joint multiplies in a 4×4. The chain gives you the end-effector.",
    numJoints:3, lengths:[100,80,60], targetX:-80, targetY:150, targetAngle:null, tolerance:25, scene:"parts",
    starterCode:
`# 3-joint FK chain: T = Rz(t1)·T(L1) · Rz(t2)·T(L2) · Rz(t3)·T(L3)
# Lengths: L1=100mm, L2=80mm, L3=60mm
# Target: (-80, 150)

# Joint hierarchy:
#   theta1 moves the WHOLE arm
#   theta2 moves joints 2 and 3
#   theta3 moves only the gripper

theta1 = 90    # sweep broadly first
theta2 = -45   # bend the elbow
theta3 = 10    # fine-tune the tip

print("angle sum =", theta1 + theta2 + theta3, "deg")

# Check MATLAB tab to see T_1, T_1..2, T_1..2..3 build up.
joint_angles = [theta1, theta2, theta3]`,
    matlabStarterCode:
`%% 3-Joint FK Chain
%% T = Rz(t1)*Txy(L1) * Rz(t2)*Txy(L2) * Rz(t3)*Txy(L3)
L1 = 100;  L2 = 80;  L3 = 60;

theta1 = 90;
theta2 = -45;
theta3 = 10;

t1 = deg2rad(theta1);
t2 = deg2rad(theta2);
t3 = deg2rad(theta3);

x1 = L1*cos(t1);
y1 = L1*sin(t1);
x2 = x1 + L2*cos(t1+t2);
y2 = y1 + L2*sin(t1+t2);
x  = x2 + L3*cos(t1+t2+t3);
y  = y2 + L3*sin(t1+t2+t3);
fprintf('tip: %.2f %.2f', x, y)
fprintf('angle sum = %.2f deg', theta1+theta2+theta3)

joint_angles = [theta1, theta2, theta3];`,
    tutorial:[
      { heading:"The FK chain",
        body:`T_total = I
  · Rz(t₁) · Txy(L₁, 0)
  · Rz(t₂) · Txy(L₂, 0)
  · Rz(t₃) · Txy(L₃, 0)

Each joint contributes one Rz·Txy pair.
Rz rotates the LOCAL frame.
Txy moves along the NEW local X-axis.

T_total's right column = end-effector
position in WORLD coordinates.` },
      { heading:"Order matters",
        body:`Matrix multiplication is NOT commutative:
  A · B  ≠  B · A  in general

Rz(t) · Txy(L, 0):
  → rotate THEN translate along new axis
  → moves the arm segment  ✓

Txy(L, 0) · Rz(t):
  → translate THEN rotate in place
  → spins around a far point  ✗

Real robot controllers always use the
first form (Denavit-Hartenberg convention).` },
      { heading:"Joint hierarchy",
        body:`Try this:
  Set theta2 = theta3 = 0.
  Adjust theta1 → whole arm rotates.

  Now set theta1 = 90 (fixed).
  Adjust theta2 → joints 2+3 move.

  Now fix theta1 and theta2.
  Adjust theta3 → only the gripper.

This hierarchy is exactly why industrial
robots can reach any point in space —
each joint "zooms in" on the target.` },
    ],
  },

  {
    id:7, title:"Orientation Control: Unscrew a Bolt", badge:"Rotation Matrices", hue:"purple",
    chapter:"ch3",
    tagline:"Position alone isn't enough — the gripper must arrive at exactly −90° to align with the bolt.",
    numJoints:3, lengths:[100,80,60], targetX:30, targetY:-160, targetAngle:-90, tolerance:22, angleTolerance:15, scene:"bolt",
    starterCode:
`# KEY INSIGHT: gripper_angle = theta1 + theta2 + theta3
# Because Rz(a) · Rz(b) = Rz(a+b) — rotations ADD
#
# Goal: reach (30, -160) with gripper pointing DOWN (-90°)
# Constraint: theta1 + theta2 + theta3 = -90 (exactly)

L1 = 100
L2 = 80
L3 = 60

# Step 1: pick theta1 and theta2 to reach near the bolt
theta1 = 60
theta2 = -30

# Step 2: set theta3 to SATISFY the orientation constraint
theta3 = -90 - theta1 - theta2

gripper_angle = theta1 + theta2 + theta3
print("gripper angle =", gripper_angle, "deg  (must be -90)")

joint_angles = [theta1, theta2, theta3]`,
    matlabStarterCode:
`%% Orientation Control — Rz(a)*Rz(b) = Rz(a+b)
%% Goal: reach (30, -160) with gripper at -90 deg
L1 = 100;  L2 = 80;  L3 = 60;

theta1 = 60;
theta2 = -30;

%% Orientation constraint: total rotation = desired angle
psi = -90;   %% desired gripper angle (degrees)
theta3 = psi - theta1 - theta2;

psi_rad = deg2rad(psi);
fprintf('cos(psi) = %.4f', cos(psi_rad))
fprintf('sin(psi) = %.4f', sin(psi_rad))
fprintf('gripper angle = %.2f deg', theta1+theta2+theta3)

%% Switch to Matrix View — see det(R) = 1.0 always.
joint_angles = [theta1, theta2, theta3];`,
    tutorial:[
      { heading:"Orientation from the matrix",
        body:`For a planar arm, gripper angle ψ is:

  ψ = atan2(T[2,1], T[1,1])
    = atan2(sin(t₁+t₂+t₃), cos(t₁+t₂+t₃))
    = t₁ + t₂ + t₃

Why? Because Rz(a)·Rz(b) = Rz(a+b).
Rotation matrices compose by addition.

To point the gripper DOWN (−90°):
  t₁ + t₂ + t₃ = −90°

Set theta3 = −90 − theta1 − theta2
and the orientation is always satisfied.` },
      { heading:"Basis vectors",
        body:`Rotation submatrix of T_total:

  col 1: [cos ψ, sin ψ]  — "forward"
  col 2: [-sin ψ, cos ψ] — "left"

Both are UNIT VECTORS. They are always
ORTHOGONAL to each other.

Checks for a valid rotation matrix:
  1. |col₁| = 1  (unit length)
  2. col₁ · col₂ = 0  (perpendicular)
  3. det(R) = +1  (not a reflection)

Real robots CHECK these before moving.
See MATLAB tab: det(R) is always 1.0.` },
      { heading:"Degrees of freedom",
        body:`N-joint arm has N degrees of freedom.

  2-link: controls x and y only (2 DOF)
  3-link: controls x, y, AND angle (3 DOF)

For this bolt: need all 3:
  x = 30 mm
  y = −160 mm
  ψ = −90°

Industrial robots have 6 DOF:
  3 for position (x, y, z)
  3 for orientation (roll, pitch, yaw)
  → same 4×4 math, just 3D Rx/Ry/Rz` },
    ],
  },

  {
    id:8, title:"Inverse Kinematics: Bottle Cap", badge:"Inv Kinematics", hue:"red",
    chapter:"ch4",
    tagline:"Derive the joint angles from first principles using the law of cosines.",
    numJoints:2, lengths:[130,100], targetX:80, targetY:190, targetAngle:null, tolerance:20, scene:"bottle",
    starterCode:
`# INVERSE KINEMATICS — target position → joint angles
# 2-link arm: L1=130mm, L2=100mm
# Target: (80, 190)

L1 = 130
L2 = 100
target_x = 80
target_y = 190

# ── Step 1: law of cosines → find theta2 ──────────────
# cos(theta2) = (px² + py² - L1² - L2²) / (2·L1·L2)
D = (target_x**2 + target_y**2 - L1**2 - L2**2) / (2 * L1 * L2)
print("D = cos(theta2) =", round(D, 4), " (must be in [-1, 1])")

# D is the cosine of theta2, and sqrt(1 - D**2) is its sine, up to a sign.
# TODO: theta2 in radians, from its sine and cosine. Either sign reaches the target.
theta2 = 0

# ── Step 2: geometric formula → find theta1 ───────────
# TODO: the angle to the target, less the angle the bent elbow adds (Theory, page 2)
theta1 = 0

print("theta1 =", round(degrees(theta1), 2), "deg")
print("theta2 =", round(degrees(theta2), 2), "deg")

joint_angles = [degrees(theta1), degrees(theta2)]`,
    matlabStarterCode:
`%% Inverse Kinematics — 2-link arm
%% L1=130mm, L2=100mm  ->  Target: (80, 190)
L1 = 130;  L2 = 100;
px = 80;   py = 190;

%% Law of cosines: cos(theta2) = D
D = (px^2 + py^2 - L1^2 - L2^2) / (2*L1*L2);
fprintf('D = cos(theta2) = %.4f', D)

%% D is the cosine of theta2, and sqrt(1 - D^2) is its sine, up to a sign.
%% TODO: theta2 in radians, from its sine and cosine. Either sign reaches the target.
theta2 = 0;

%% TODO: the angle to the target, less the angle the bent elbow adds (Theory, page 2)
theta1 = 0;

fprintf('theta1 = %.2f deg', rad2deg(theta1))
fprintf('theta2 = %.2f deg', rad2deg(theta2))

joint_angles = [rad2deg(theta1), rad2deg(theta2)];`,
    tutorial:[
      { heading:"The IK problem",
        body:`Forward: angles → position  (just multiply)
Inverse: position → angles  (solve equations)

For a 2-link arm, exact analytic solution:

Given target (px, py), links L₁, L₂:

Step 1 — law of cosines for θ₂:
  cos(θ₂) = (px² + py² - L₁² - L₂²)
             ─────────────────────────
                     2·L₁·L₂

Two solutions: elbow-up and elbow-down.` },
      { heading:"Completing the IK",
        body:`Step 2 — geometric formula for θ₁:

  θ₁ = atan2(py, px)
     − atan2(L₂·sin(θ₂), L₁ + L₂·cos(θ₂))

This is the exact analytic 2-DOF IK.

For a UR5 (6-DOF, 3D), IK is solved
numerically using the Jacobian J:

  dθ/dt = J⁺ · v_ee

where J⁺ is the pseudoinverse via SVD.
That's where linear algebra really earns
its keep.` },
      { heading:"Workspace & singularities",
        body:`WORKSPACE: all reachable points.
For a 2-link arm — an annulus:
  inner radius = |L₁ − L₂|  (fully folded)
  outer radius = L₁ + L₂    (fully extended)

If D > 1 or D < −1, target is out of reach.

SINGULARITIES: arm loses a DOF.
  Fully extended → det(J) = 0
  Fully folded   → det(J) = 0

The Jacobian can't be inverted at
a singularity. UR5 throws a warning
when det(J) < 0.001.` },
    ],
  },

  {
    id:9, title:"Pick, Orient, Place: Full Assembly", badge:"Full Application", hue:"green",
    chapter:"ch4",
    tagline:"Wrist decoupling — the exact technique used in every 6-DOF industrial robot.",
    numJoints:3, lengths:[110,85,65], targetX:-120, targetY:130, targetAngle:45, tolerance:22, angleTolerance:12, scene:"assembly",
    starterCode:
`# FULL IK WITH ORIENTATION — wrist decoupling
# Used in ALL 6-DOF industrial robots (UR5, KUKA, ABB).
# L1=110mm, L2=85mm, L3=65mm
# Target: (-120, 130) at 45 degrees

L1 = 110
L2 = 85
L3 = 65
target_x = -120
target_y = 130
psi = radians(45)   # desired gripper orientation

# ── Step 1: wrist decoupling ───────────────────────────
# L3 points at angle psi from the wrist.
# TODO: step back from the target by L3 along psi to find where the WRIST must be.
wrist_x = target_x
wrist_y = target_y
print("wrist target:", round(wrist_x, 1), round(wrist_y, 1))

# ── Step 2: 2-link IK to reach the wrist ──────────────
D = (wrist_x**2 + wrist_y**2 - L1**2 - L2**2) / (2 * L1 * L2)
theta2 = atan2(-sqrt(1 - D**2), D)
theta1 = atan2(wrist_y, wrist_x) - atan2(L2*sin(theta2), L1 + L2*cos(theta2))

# ── Step 3: theta3 handles the remaining rotation ──────
# TODO: the three joint angles must add up to psi
theta3 = 0

print("theta1 =", round(degrees(theta1), 1), "deg")
print("theta2 =", round(degrees(theta2), 1), "deg")
print("theta3 =", round(degrees(theta3), 1), "deg")

joint_angles = [degrees(theta1), degrees(theta2), degrees(theta3)]`,
    matlabStarterCode:
`%% Full IK with Orientation — Wrist Decoupling
%% L1=110mm, L2=85mm, L3=65mm  ->  Target: (-120,130) at 45 deg
L1 = 110;  L2 = 85;  L3 = 65;
px = -120;  py = 130;
psi = deg2rad(45);   %% desired end-effector angle (radians)

%% Step 1. TODO: step back from the target by L3 along psi to find the wrist.
wx = px;
wy = py;
fprintf('wrist: %.1f %.1f', wx, wy)

%% Step 2: 2-link IK to reach the wrist
D = (wx^2 + wy^2 - L1^2 - L2^2) / (2*L1*L2);
theta2 = atan2(-sqrt(1 - D^2), D);
theta1 = atan2(wy, wx) - atan2(L2*sin(theta2), L1+L2*cos(theta2));

%% Step 3. TODO: the three joint angles must add up to psi
theta3 = 0;

fprintf('theta1 = %.1f deg', rad2deg(theta1))
fprintf('theta2 = %.1f deg', rad2deg(theta2))
fprintf('theta3 = %.1f deg', rad2deg(theta3))

joint_angles = [rad2deg(theta1), rad2deg(theta2), rad2deg(theta3)];`,
    tutorial:[
      { heading:"Wrist decoupling",
        body:`Split the problem in two:

1. Find where the WRIST must be
   (the joint before the last link):
   wrist = target − L₃·[cos ψ, sin ψ]

2. Solve 2-link IK for (L₁, L₂)
   to reach the wrist position.

3. θ₃ = ψ − θ₁ − θ₂
   (satisfies the orientation constraint)

This exact technique is used in every
industrial 6-DOF robot controller.` },
      { heading:"Real URScript code",
        body:`A UR5 move command:
  movel(p[x, y, z, rx, ry, rz], v=0.25)

The 6 params = position + rotation vector.
Internally the controller does:
  1. Build T_target (4×4 matrix)
  2. Extract wrist position via decoupling
  3. Solve shoulder IK (joints 1-3)
  4. Solve wrist IK analytically (joints 4-6)
  5. Interpolate and execute

Every waypoint in a robot program is
a 4×4 matrix solved this way.` },
      { heading:"Extending to 3D",
        body:`2D arm: 4×4 matrices, Rz only
3D arm: same 4×4, but use Rx, Ry, Rz

Rx(α) = [1    0       0    0]
        [0  cos α  -sin α  0]
        [0  sin α   cos α  0]
        [0    0       0    1]

Ry(β) = [cos β  0  sin β  0]
        [  0    1    0    0]
        [-sin β 0  cos β  0]
        [  0    0    0    1]

A UR5 chains 6 of these matrices.
T_total = T₁·T₂·T₃·T₄·T₅·T₆` },
    ],
  },

  // ──────────────────────────────────────────────────────────────
  //  CHAPTER 5 — OBSTACLE AVOIDANCE
  // ──────────────────────────────────────────────────────────────

  {
    id:10, title:"The Blocker: Elbow Choice Matters", badge:"Obstacle Avoidance", hue:"red",
    chapter:"ch5",
    tagline:"Two valid IK solutions — only one avoids the obstacle. IK choice is an engineering decision.",
    numJoints:2, lengths:[130,100], targetX:130, targetY:150, tolerance:18, scene:"workshop",
    obstacles:[{ cx:100, cy:80, r:40, label:"BLOCK" }],
    starterCode:
`# OBSTACLE AVOIDANCE — Elbow-Up vs Elbow-Down
# L1=130mm, L2=100mm
# Target: (130, 150) — obstacle at (100, 80) r=40mm
#
# The elbow-UP solution cuts through the obstacle.
# Find the elbow-DOWN solution that avoids it.

import math
L1, L2 = 130, 100
px, py = 130, 150

D = (px**2 + py**2 - L1**2 - L2**2) / (2 * L1 * L2)
print("D =", round(D, 4))

# Elbow-UP (avoids nothing):
theta2_up = math.atan2(math.sqrt(1 - D**2), D)
theta1_up = math.atan2(py, px) - math.atan2(L2*math.sin(theta2_up), L1 + L2*math.cos(theta2_up))
print("Elbow-UP:  theta1 =", round(math.degrees(theta1_up),1), "theta2 =", round(math.degrees(theta2_up),1))

# TODO: compute the elbow-DOWN solution (negate sqrt term)
# theta2_down = ???
# theta1_down = ???

# Set the obstacle-avoiding solution:
joint_angles = [math.degrees(theta1_up), math.degrees(theta2_up)]`,
    matlabStarterCode:
`%% Obstacle Avoidance — Elbow Choice
%% L1=130mm, L2=100mm, Target: (130,150), obstacle at (100,80) r=40mm
L1 = 130; L2 = 100;
px = 130; py = 150;

D = (px^2 + py^2 - L1^2 - L2^2) / (2*L1*L2);
fprintf('D = %.4f\\n', D)

%% Elbow-UP (hits obstacle):
theta2_up = atan2(sqrt(1 - D^2), D);
theta1_up = atan2(py,px) - atan2(L2*sin(theta2_up), L1+L2*cos(theta2_up));
fprintf('Elbow-UP: theta1=%.1f  theta2=%.1f\\n', rad2deg(theta1_up), rad2deg(theta2_up))

%% TODO: compute elbow-DOWN (negate sqrt term)
%% theta2_down = ???
%% theta1_down = ???

%% Set the obstacle-avoiding solution:
joint_angles = [rad2deg(theta1_up), rad2deg(theta2_up)];`,
    tutorial:[
      { heading:"Two solutions to IK",
        body:`For any reachable 2-link target there
are exactly TWO IK solutions:

  Elbow-UP:   θ₂ = atan2(+√(1−D²), D)
  Elbow-DOWN: θ₂ = atan2(−√(1−D²), D)

They both reach the same end-effector
position, but the elbow swings to
opposite sides of the line.

In an empty workspace this doesn't
matter. Add an obstacle and suddenly
the choice is critical.` },
      { heading:"Collision checking",
        body:`To check if link i hits a sphere:

1. Parameterise the link segment:
   P(t) = A + t·(B−A),  t ∈ [0,1]

2. Find the t that minimises |P(t)−C|:
   t* = clamp(dot(C−A, B−A) / |B−A|², 0, 1)

3. Min distance = |P(t*)−C|

If min_dist < obstacle.radius → COLLISION.

Industrial robots run this check
every 8 ms in their safety PLC.` },
      { heading:"Path planning hint",
        body:`If BOTH IK solutions collide, the
arm must take a detour:

  1. Move to an intermediate via-point
     that clears the obstacle.
  2. Then move to the target.

This is the core idea behind RRT
(Rapidly-exploring Random Trees):
sample random configs, connect only
if collision-free, grow a tree to goal.

Today you just need elbow-down. :)` },
    ],
  },

  {
    id:11, title:"The Maze: Navigate Between Walls", badge:"Multi-Obstacle", hue:"red",
    chapter:"ch5",
    tagline:"Three joints, two walls — plan your path or the arm gets stuck.",
    numJoints:3, lengths:[120,90,70], targetX:80, targetY:160, targetAngle:120, tolerance:20, angleTolerance:15, scene:"assembly",
    obstacles:[
      { cx:30,  cy:100, r:35, label:"WALL-A" },
      { cx:-40, cy:110, r:30, label:"WALL-B" },
    ],
    starterCode:
`# MAZE NAVIGATION — 3-joint IK with obstacles
# L1=120  L2=90  L3=70
# Target: (80, 160) at 120 deg
# Obstacles: WALL-A at (30,100) r=35  |  WALL-B at (-40,110) r=30
#
# Use wrist decoupling (M9 technique) then check your elbow choice.

import math
L1, L2, L3 = 120, 90, 70
px, py = 80, 160
psi = math.radians(120)   # desired gripper angle

# Step 1: wrist decoupling
wx = px - L3 * math.cos(psi)
wy = py - L3 * math.sin(psi)
print("wrist:", round(wx,1), round(wy,1))

# Step 2: 2-link IK to wrist — try both elbow solutions
D = (wx**2 + wy**2 - L1**2 - L2**2) / (2 * L1 * L2)
if abs(D) > 1:
    print("OUT OF REACH")
else:
    # Try elbow-up first, then elbow-down if needed
    for sign in [1, -1]:
        t2 = math.atan2(sign * math.sqrt(1 - D**2), D)
        t1 = math.atan2(wy, wx) - math.atan2(L2*math.sin(t2), L1 + L2*math.cos(t2))
        t3 = psi - t1 - t2
        label = "UP" if sign > 0 else "DOWN"
        print(f"Elbow-{label}: {round(math.degrees(t1),1)}, {round(math.degrees(t2),1)}, {round(math.degrees(t3),1)}")

    # TODO: choose the solution that avoids both obstacles
    # joint_angles = [deg1, deg2, deg3]
    joint_angles = [math.degrees(t1), math.degrees(t2), math.degrees(t3)]`,
    matlabStarterCode:
`%% Maze Navigation — 3-joint IK with obstacles
%% L1=120  L2=90  L3=70
%% Target: (80,160) at 120 deg
L1=120; L2=90; L3=70;
px=80; py=160; psi=deg2rad(120);

%% Step 1: wrist decoupling
wx = px - L3*cos(psi);
wy = py - L3*sin(psi);
fprintf('wrist: %.1f %.1f\\n', wx, wy)

%% Step 2: 2-link IK — try both elbow solutions
D = (wx^2 + wy^2 - L1^2 - L2^2) / (2*L1*L2);
for s = [1, -1]
    t2 = atan2(s*sqrt(1-D^2), D);
    t1 = atan2(wy,wx) - atan2(L2*sin(t2), L1+L2*cos(t2));
    t3 = psi - t1 - t2;
    if s > 0, label='UP'; else label='DOWN'; end
    fprintf('Elbow-%s: %.1f %.1f %.1f\\n', label, rad2deg(t1), rad2deg(t2), rad2deg(t3))
end

%% TODO: pick the collision-free solution
joint_angles = [rad2deg(t1), rad2deg(t2), rad2deg(t3)];`,
    tutorial:[
      { heading:"Multiple obstacles",
        body:`With multiple obstacles you check
each link against each obstacle.

Total checks = (numLinks) × (numObs)

If ANY check fails → plan rejected.

The arm must find a configuration
where ALL checks pass simultaneously.` },
      { heading:"Joint limits help",
        body:`Physical joints can't rotate freely.
UR5 real limits:
  J1: ±360°  J2/J3: ±120°
  J4: ±360°  J5: ±120°  J6: ±360°

Joint limits eliminate huge chunks of
configuration space — often the
infeasible obstacle-colliding configs
are outside limits anyway.

When you get stuck: check limits first.` },
      { heading:"Via-points",
        body:`If no single-step solution is clear:

1. Find a safe intermediate config Q_via
   (arm is clear of all obstacles)
2. Plan: Q_start → Q_via → Q_goal

Industrial robots call these
"via-points" or "blend points".

URScript:
  movej(q_via, a=1.4, v=1.0)
  movej(q_goal, a=1.4, v=1.0)

We'll build a full trajectory planner
in the 3D missions ahead.` },
    ],
  },

  // ──────────────────────────────────────────────────────────────
  //  CHAPTER 6 — 3D ARM (UR5-STYLE 6-DOF)
  // ──────────────────────────────────────────────────────────────

  {
    id:12, title:"First 3D Move: FK on a Real Arm", badge:"3D Arm", hue:"teal",
    chapter:"ch6",
    type:"3d",
    numJoints:6,
    tagline:"Six joints, six matrices — understand where the end-effector ends up in 3D space.",
    target3d:[489, 0, 136], target3dTol:35,
    starterCode:
`# 3D FORWARD KINEMATICS — UR5-style 6-DOF arm
# Axis sequence: Rz, Ry, Ry, Rz, Ry, Rz
# d offsets (mm):   [100, 0, 0, 0, 0, 0]
# a offsets (mm):   [0, 180, 150, 60, 80, 50]
#
# Goal: set joint_angles so the tool tip reaches
# roughly (489, 0, 136) mm from the base.

import math

def fk3d(joint_angles_deg):
    """Return (x,y,z) end-effector position in mm."""
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]

    def mat_mul(A, B):
        n = len(A)
        return [[sum(A[i][k]*B[k][j] for k in range(n)) for j in range(n)] for i in range(n)]

    def eye():
        return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]

    def Rz(t):
        c,s = math.cos(t),math.sin(t)
        return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]

    def Ry(t):
        c,s = math.cos(t),math.sin(t)
        return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]

    def Tx(v):
        return [[1,0,0,v],[0,1,0,0],[0,0,1,0],[0,0,0,1]]

    def Tz(v):
        return [[1,0,0,0],[0,1,0,0],[0,0,1,v],[0,0,0,1]]

    T = eye()
    for i in range(6):
        t = math.radians(joint_angles_deg[i])
        if d[i]:  T = mat_mul(T, Tz(d[i]))
        if axes[i] == 'z': T = mat_mul(T, Rz(t))
        else:               T = mat_mul(T, Ry(t))
        if a[i]:  T = mat_mul(T, Tx(a[i]))
    return T[0][3], T[1][3], T[2][3]

# ── Try this home-ish config ──────────────────────────────────
angles = [0, -30, 60, 0, -30, 0]
x, y, z = fk3d(angles)
print(f"End-effector: x={x:.1f}  y={y:.1f}  z={z:.1f} mm")

# Adjust angles until you hit the target ~(489, 0, 136) ± 35mm
joint_angles = angles`,
    matlabStarterCode:
`%% 3D Forward Kinematics — UR5-style 6-DOF
%% Axes: Rz Ry Ry Rz Ry Rz   d=[100 0 0 0 0 0]   a=[0 180 150 60 80 50]
%% Goal: reach (~489, 0, 136) mm

function T = fk3d(q_deg)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0];
    a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q_deg(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

angles = [0, -30, 60, 0, -30, 0];
T = fk3d(angles);
fprintf('EE: x=%.1f  y=%.1f  z=%.1f mm\\n', T(1,4), T(2,4), T(3,4))

%% Adjust angles to reach target (489, 0, 136) ± 35 mm
joint_angles = angles;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"3D FK: chain of 4×4 matrices",
        body:`Each joint multiplies a new matrix:

T_total = T₁·T₂·T₃·T₄·T₅·T₆

Each Tᵢ is the product of:
  • A translation along the previous z-axis (d offset)
  • A rotation about z or y
  • A translation along the new x-axis (a offset)

The final column of T_total gives the
end-effector position [x, y, z, 1]ᵀ.` },
      { heading:"UR5 DH parameters",
        body:`d  = [100, 0,  0,   0,  0,  0 ] mm
a  = [0, 180, 150, 60, 80, 50] mm
α  = [90°, 0°, 0°, 90°, -90°, 0°]

(This sim uses a simplified form with
pure Ry/Rz — real UR5 uses full DH with
α twists. The FK logic is identical.)

Home config [0,0,0,0,0,0] gives the arm
pointing straight up with the tool at
(0, 0, 580) mm — 580 = sum of all d+a.` },
      { heading:"Reading the 4×4 matrix",
        body:`T = [ R  | p ]
    [ 0  | 1 ]

Top-left 3×3  R  = rotation matrix
  (columns = unit vectors of tool frame)
Top-right 3×1  p  = position (mm)
Bottom row = [0 0 0 1]

T[0][3] = x,  T[1][3] = y,  T[2][3] = z

Multiplying two 4×4 matrices composes
both the rotation AND the translation —
that's why homogeneous coords are used.` },
    ],
  },

  {
    id:13, title:"3D Target: Sweep the Workspace", badge:"3D Arm", hue:"teal",
    chapter:"ch6",
    type:"3d",
    numJoints:6,
    tagline:"Rotate J1 and tune the shoulder — reach any point in the horizontal workspace.",
    target3d:[346, 346, 136], target3dTol:35,
    starterCode:
`# 3D FK CHALLENGE — reach a diagonal target
# Target: (346, 346, 136) mm  ±35 mm tolerance
# Hint: J1 (base Rz) rotates the whole arm about the vertical axis.
#       Setting J1 = 45° points the arm diagonally.
#       Then tune J2-J5 as in M12 for the right height/reach.

import math

def fk3d(joint_angles_deg):
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    T=ey()
    for i in range(6):
        t=math.radians(joint_angles_deg[i])
        if d[i]: T=mm(T,Tz(d[i]))
        if axes[i]=='z': T=mm(T,Rz(t))
        else: T=mm(T,Ry(t))
        if a[i]: T=mm(T,Tx(a[i]))
    return T[0][3], T[1][3], T[2][3]

# Start from M12's solution rotated by J1=45°
angles = [45, -30, 60, 0, -30, 0]
x, y, z = fk3d(angles)
print(f"End-effector: x={x:.1f}  y={y:.1f}  z={z:.1f} mm")
dist = math.sqrt((x-346)**2 + (y-346)**2 + (z-136)**2)
print(f"Distance from target: {dist:.1f} mm")

joint_angles = angles`,
    matlabStarterCode:
`%% 3D FK Challenge — reach (346, 346, 136) mm
%% Hint: J1=45 deg points the arm diagonally.

function T = fk3d(q_deg)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0];
    a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q_deg(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

angles = [45, -30, 60, 0, -30, 0];
T = fk3d(angles);
x=T(1,4); y=T(2,4); z=T(3,4);
fprintf('EE: x=%.1f  y=%.1f  z=%.1f mm\\n', x, y, z)
dist = sqrt((x-346)^2 + (y-346)^2 + (z-136)^2);
fprintf('Distance from target: %.1f mm\\n', dist)

joint_angles = angles;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"J1: the base rotation",
        body:`J1 (Rz) rotates the ENTIRE arm about
the vertical (z) axis — like a turntable.

If your 2D arm solved (r, 0, z) you can
reach (r·cos θ, r·sin θ, z) by setting
J1 = θ.

So for a symmetric target at 45°:
  J1 = 45°
  J2..J5 = same as the straight-ahead case

This decoupling is why UR5 IK solves
J1 independently before joints 2-6.` },
      { heading:"Workspace in 3D",
        body:`The 6-DOF arm can reach any point in
a torus-shaped workspace:

  Inner radius ≈ |L_shoulder − reach|
  Outer radius ≈ L_shoulder + reach
  Height range ≈ base_d to full_reach

For our simplified arm:
  Max reach ≈ 180+150+60+80+50 = 520 mm
  Base height offset: d₁ = 100 mm

Points outside the torus are unreachable.
Points near the centre column are near
a singularity — avoid them.` },
      { heading:"From FK to IK in 3D",
        body:`In this mission you solve 3D FK manually
by adjusting angles until you hit the target.

Real 6-DOF analytic IK:
  1. Extract wrist position from target pose
  2. Use J1 = atan2(wy, wx)
  3. Solve J2/J3 via 2-link IK in the
     shoulder plane (same as M8)
  4. Solve J4/J5/J6 from orientation matrix
     using atan2 of matrix entries

We'll build the full IK solver in M14.` },
    ],
  },

  // ──────────────────────────────────────────────────────────────
  //  CHAPTER 7 — 3D OBSTACLE AVOIDANCE
  // ──────────────────────────────────────────────────────────────

  {
    id:14, title:"3D Obstacle: Around the Column", badge:"3D Avoidance", hue:"red",
    chapter:"ch7",
    type:"3d", numJoints:6,
    tagline:"A column blocks the direct path — plan a via-point to sweep around it.",
    target3d:[300, 200, 120], target3dTol:40,
    obstacles3d:[{ cx:220, cy:100, cz:200, r:95, label:"COLUMN" }],
    starterCode:
`# 3D OBSTACLE AVOIDANCE — via-point planning
# Target: (300, 200, 120) mm  Obstacle: sphere at (220, 100, 200) r=95mm
#
# The column is in the space between the base and the target.
# A single-step move from home likely clips it.
#
# Strategy: find a "via-point" config where the arm clears the column,
# then set joint_angles to the final target config.
#
# Use the console's collision check to verify: ✓ or ✗

import math

def fk3d(q):
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    T=ey()
    for i in range(6):
        t=math.radians(q[i])
        if d[i]: T=mm(T,Tz(d[i]))
        if axes[i]=='z': T=mm(T,Rz(t))
        else: T=mm(T,Ry(t))
        if a[i]: T=mm(T,Tx(a[i]))
    return T[0][3], T[1][3], T[2][3]

# The COLUMN is at (220, 100, 200) with radius 95mm.
# J1 = atan2(200, 300) ≈ 33.7° points the arm toward the target.
# But the shoulder region passes near the column at that angle.
#
# HINT: Swing J1 further (e.g. 50-60°) to arc PAST the column,
#       or raise J2/J3 higher so the elbow clears above it.

# Try this config — check if it collides, then tune:
angles = [34, -35, 55, 0, -20, 0]
x, y, z = fk3d(angles)
print(f"EE: x={x:.1f}  y={y:.1f}  z={z:.1f} mm")
dist = math.sqrt((x-300)**2 + (y-200)**2 + (z-120)**2)
print(f"Distance from target: {dist:.1f} mm")

joint_angles = angles`,
    matlabStarterCode:
`%% 3D Obstacle Avoidance — Column at (220,100,200) r=95mm
%% Target: (300, 200, 120) mm
function T = fk3d(q)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0]; a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

angles = [34, -35, 55, 0, -20, 0];
T = fk3d(angles);
fprintf('EE: x=%.1f  y=%.1f  z=%.1f mm\\n', T(1,4), T(2,4), T(3,4))
dist = sqrt((T(1,4)-300)^2 + (T(2,4)-200)^2 + (T(3,4)-120)^2);
fprintf('Distance from target: %.1f mm\\n', dist)

joint_angles = angles;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"Via-point planning",
        body:`Direct path = straight line in JOINT space.
The arm doesn't follow a straight Cartesian path.

If the direct path collides with an obstacle:
  1. Find a via-point Q_via that clears the obstacle
  2. Plan: Home → Q_via → Q_goal
  3. Check each segment for collisions

The via-point must be collision-free by itself
AND the path through it must also be clear.

Industrial robot software (ROBOGUIDE, RobotStudio)
does this with RRT or potential-field planning.
Here you'll do it by hand — which is what you do
on the real teach pendant too.` },
      { heading:"Shoulder vs. elbow clearance",
        body:`Two places an arm can collide with obstacles:

SHOULDER REGION (links 1-2):
  Controlled by J1 (base rotation) and J2 (shoulder lift).
  Swing J1 wider to arc around a column.

ELBOW REGION (links 3-4):
  Controlled by J3 (elbow).
  Raise J3 to lift the elbow OVER an obstacle.

For this column:
  • Increasing J1 by ~25° swings the shoulder past it.
  • OR: raise J2/J3 to push the elbow above the sphere.

Try both approaches and compare joint motion.` },
      { heading:"Real robot approach",
        body:`On a real Fanuc, you'd do this in ROBOGUIDE:

1. Import CAD model of the obstacle
2. Set up collision detection zones
3. Jog the arm manually around the obstacle
4. Record the via-point

OR use the KAREL macro:
  CALL FIND_VIA_POINT(obs_pos, goal_pos, via_point)

Industrial motion planners (Fanuc's iRVision,
KUKA WorkVisual) automate this via-point
search — but they still fail without good
initial joint seeds.

Understanding the geometry (like we're doing
here) is what lets you debug those failures.` },
    ],
  },

  {
    id:15, title:"Tool Frame: Where's the Real TCP?", badge:"UTOOL", hue:"purple",
    chapter:"ch7",
    type:"3d", numJoints:6,
    tagline:"The flange is NOT the tool tip. Define UTOOL and compute the actual TCP position.",
    target3d:[350, 0, 80], target3dTol:35,
    starterCode:
`# TOOL FRAME (UTOOL) — the single most important Fanuc concept
#
# Problem: a welding torch is mounted 140mm along the J6 flange's Z-axis.
# The FK gives you the FLANGE position.
# The robot must position the TORCH TIP at the target, not the flange.
#
# T_tcp = T_arm × T_tool     (the tool frame is an extra transform)
# T_tool = simple 140mm offset along flange-Z
#
# If the flange Z-axis points along world +Z:
#   TCP = flange_position + [0, 0, 140] mm
#
# Target TCP position: (350, 0, 220) mm
# → Flange must be at: (350, 0, ??? ) with Z-axis pointing UP

import math

TOOL_LENGTH = 140  # mm along flange Z-axis

def fk3d_full(q):
    """Returns (flange_x, flange_y, flange_z, tool_z_x, tool_z_y, tool_z_z)."""
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    T=ey()
    for i in range(6):
        t=math.radians(q[i])
        if d[i]: T=mm(T,Tz(d[i]))
        if axes[i]=='z': T=mm(T,Rz(t))
        else: T=mm(T,Ry(t))
        if a[i]: T=mm(T,Tx(a[i]))
    # Flange position
    fx, fy, fz = T[0][3], T[1][3], T[2][3]
    # Tool Z-axis = 3rd column of the rotation matrix
    tz_x, tz_y, tz_z = T[0][2], T[1][2], T[2][2]
    # TCP = flange + TOOL_LENGTH * tool_Z_axis
    tcp_x = fx + TOOL_LENGTH * tz_x
    tcp_y = fy + TOOL_LENGTH * tz_y
    tcp_z = fz + TOOL_LENGTH * tz_z
    return fx, fy, fz, tcp_x, tcp_y, tcp_z, tz_x, tz_y, tz_z

# Goal: TCP at (350, 0, 220) mm
# Hint: J5 controls the wrist tilt. J5=0 means tool Z ≈ world -X.
# J5=90 means tool Z ≈ world +Z (pointing up), so TCP = flange + [0,0,140].
# Try tuning J5 and then adjusting J1/J2/J3 to put the FLANGE at (350,0,80).

angles = [0, -30, 60, 0, 90, 0]
fx,fy,fz, tcx,tcy,tcz, tzx,tzy,tzz = fk3d_full(angles)
print(f"Flange:  ({fx:.1f}, {fy:.1f}, {fz:.1f}) mm")
print(f"Tool Z:  ({tzx:.3f}, {tzy:.3f}, {tzz:.3f})")
print(f"TCP:     ({tcx:.1f}, {tcy:.1f}, {tcz:.1f}) mm")
tcp_dist = math.sqrt((tcx-350)**2 + (tcy-0)**2 + (tcz-220)**2)
print(f"TCP distance from target (350,0,220): {tcp_dist:.1f} mm")

# joint_angles is checked against FLANGE target (350, 0, 80)
# Get both flange AND tcp on target!
joint_angles = angles`,
    matlabStarterCode:
`%% Tool Frame (UTOOL) — Fanuc's most important concept
%% TCP target: (350, 0, 220) mm  |  Tool length: 140mm along flange Z
%% Flange target (with tool Z pointing up): (350, 0, 80) mm

TOOL_LENGTH = 140;

function [fx,fy,fz,tcx,tcy,tcz,tzx,tzy,tzz] = fk3d_full(q, tl)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0]; a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
    fx=T(1,4); fy=T(2,4); fz=T(3,4);
    tzx=T(1,3); tzy=T(2,3); tzz=T(3,3);  %% 3rd column = tool Z
    tcx=fx+tl*tzx; tcy=fy+tl*tzy; tcz=fz+tl*tzz;
end

angles = [0, -30, 60, 0, 90, 0];
[fx,fy,fz,tcx,tcy,tcz,tzx,tzy,tzz] = fk3d_full(angles, TOOL_LENGTH);
fprintf('Flange: (%.1f, %.1f, %.1f) mm\\n', fx, fy, fz)
fprintf('Tool Z: (%.3f, %.3f, %.3f)\\n', tzx, tzy, tzz)
fprintf('TCP:    (%.1f, %.1f, %.1f) mm\\n', tcx, tcy, tcz)
tcp_dist = sqrt((tcx-350)^2 + (tcy-0)^2 + (tcz-220)^2);
fprintf('TCP distance from target (350,0,220): %.1f mm\\n', tcp_dist)

joint_angles = angles;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"Why UTOOL matters",
        body:`Every robot leaves the factory with the
TOOL FRAME set to zero — meaning the
controller thinks the tool tip IS the J6 flange.

Before ANY work, you MUST define UTOOL:
  X, Y, Z offset from flange to tool tip
  Rx, Ry, Rz rotation of the tool

Set wrongly: the robot will miss every target.
Set correctly: the robot moves the TOOL TIP
  to the programmed positions, not the flange.

On Fanuc TP:
  UTOOL_NUM = 1
  UTOOL[1] = [0.0, 0.0, 140.0, 0.0, 0.0, 0.0]
  (X Y Z Rx Ry Rz from flange)

This sim: T_tcp = T_arm × Tz(TOOL_LENGTH).` },
      { heading:"The 3rd column is tool-Z",
        body:`The rotation matrix has 3 columns:
  Col 1 → tool X-axis in world frame
  Col 2 → tool Y-axis in world frame
  Col 3 → tool Z-axis in world frame

TCP = flange + tool_length × col3

When J5=0 (UR5-style home):
  The tool Z-axis points along world -X.
  TCP = flange + tool_len * [-1, 0, 0]

When J5=90°:
  Tool Z rotates 90° → points along world +Z.
  TCP = flange + tool_len * [0, 0, +1]

This is why J5 is called the "WRIST PITCH" —
it changes the tool direction.` },
      { heading:"Tool frame calibration",
        body:`How Fanuc REALLY computes UTOOL:
"3-point method":
  1. Touch a sharp point on the workbench
     with the tool tip from 3 different
     arm orientations.
  2. The controller solves for the TCP offset
     that makes all 3 tool-tip positions match.

"6-point method": same + 3 extra orientations
  to also determine the tool ROTATION.

After calibration, the controller stores the
result in UTOOL[n] — and every motion command
now automatically accounts for the tool.

In this mission: you're doing the math yourself
so you understand what the controller does.` },
    ],
  },

  // ──────────────────────────────────────────────────────────────
  //  CHAPTER 8 — PICK AND PLACE + REAL APPLICATIONS
  // ──────────────────────────────────────────────────────────────

  {
    id:16, title:"Pick & Place: The 7-Point Pattern", badge:"Industry Standard", hue:"orange",
    chapter:"ch8",
    type:"3d", numJoints:6,
    tagline:"Every industrial robot program is built around this sequence — learn it cold.",
    target3d:[0, 400, 80], target3dTol:40,
    starterCode:
`# PICK AND PLACE — The 7-Point Industrial Standard
#
# Every production robot cell uses this pattern:
#   P1: Approach Pick  (JOINT move, fast)
#   P2: Pick           (LINEAR move, slow, FINE stop)
#      [gripper CLOSE]
#   P3: Depart Pick    (LINEAR move, slow)
#   P4: Transport      (JOINT move, fast, CNT blended)
#   P5: Approach Place (JOINT move, medium)
#   P6: Place          (LINEAR move, slow, FINE stop)
#      [gripper OPEN]
#   P7: Depart Place   (LINEAR move, slow)
#
# In this sim: PICK at (400, 0, 80), PLACE at (0, 400, 80).
# Approach height = 160mm above each (z+160).
# Compute joint configs for each point, then set joint_angles = P6 (place).

import math

def fk3d(q):
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    T=ey()
    for i in range(6):
        t=math.radians(q[i])
        if d[i]: T=mm(T,Tz(d[i]))
        if axes[i]=='z': T=mm(T,Rz(t))
        else: T=mm(T,Ry(t))
        if a[i]: T=mm(T,Tx(a[i]))
    return T[0][3], T[1][3], T[2][3]

# ── Known configs (tune these using FK output) ──────────────────
# P1/P3 = approach/depart PICK  at (400, 0, 240):  J1≈0°, arm high
# P2    = PICK              at (400, 0, 80):        J1≈0°, arm low
P1_approach_pick   = [0,  -20, 40,  0, -20,  0]   # tune to (400,0,240)
P2_pick            = [0,  -40, 60,  0,  -20,  0]   # tune to (400,0,80)
P3_depart_pick     = P1_approach_pick              # same as approach

# P4 = transport (fast joint move — arm config between pick and place)
P4_transport       = [45, -30, 50,  0, -20,  0]   # mid-air

# P5/P7 = approach/depart PLACE at (0, 400, 240): J1≈90°
# P6    = PLACE             at (0, 400, 80):       J1≈90°
P5_approach_place  = [90, -20, 40,  0, -20,  0]   # tune to (0,400,240)
P6_place           = [90, -40, 60,  0, -20,  0]   # tune to (0,400,80)
P7_depart_place    = P5_approach_place             # same as approach

# Print all positions
for name, cfg in [
    ("P1 approach-pick",  P1_approach_pick),
    ("P2 PICK",           P2_pick),
    ("P4 transport",      P4_transport),
    ("P5 approach-place", P5_approach_place),
    ("P6 PLACE",          P6_place),
]:
    x,y,z = fk3d(cfg)
    print(f"{name}: ({x:.0f}, {y:.0f}, {z:.0f}) mm")

# ── The program (Fanuc TP equivalent) ──────────────────────────
print("\\n-- Fanuc TP program would be:")
print("J P[1] 100% CNT100   ; // approach pick (fast)")
print("L P[2] 200mm/sec FINE; // pick (slow, stop exactly)")
print("DO[1]=ON             ; // gripper CLOSE")
print("WAIT .3(sec)         ;")
print("L P[3] 200mm/sec FINE; // depart pick")
print("J P[4]  80% CNT100   ; // transport (fast)")
print("J P[5]  80% CNT50    ; // approach place")
print("L P[6] 200mm/sec FINE; // place (slow, stop exactly)")
print("DO[1]=OFF            ; // gripper OPEN")
print("WAIT .3(sec)         ;")
print("L P[7] 200mm/sec FINE; // depart place")

# Win condition: reach the PLACE position
joint_angles = P6_place`,
    matlabStarterCode:
`%% Pick and Place — 7-Point Industrial Pattern
%% PICK at (400,0,80) | PLACE at (0,400,80) | Approach height 160mm

function T = fk3d(q)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0]; a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

P1 = [0,  -20, 40, 0, -20, 0];   %% approach pick
P2 = [0,  -40, 60, 0, -20, 0];   %% PICK
P4 = [45, -30, 50, 0, -20, 0];   %% transport
P5 = [90, -20, 40, 0, -20, 0];   %% approach place
P6 = [90, -40, 60, 0, -20, 0];   %% PLACE

points = {P1, P2, P4, P5, P6};
names  = {'P1 approach-pick','P2 PICK','P4 transport','P5 approach-place','P6 PLACE'};
for k = 1:5
    T = fk3d(points{k});
    fprintf('%s: (%.0f, %.0f, %.0f) mm\\n', names{k}, T(1,4), T(2,4), T(3,4))
end

joint_angles = P6;  %% win condition: reach PLACE

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"Why 7 points?",
        body:`You could just program PICK and PLACE.
But the robot would CRASH.

The robot doesn't know what's between the
two points — it takes the fastest path in
joint space, swinging through whatever is
in the way.

The 7-point pattern solves this:
  • Approach from directly above (clear path)
  • Depart straight up (no sweep into fixtures)
  • Transport in open air at mid height
  • These 3 "safety moves" prevent 90% of
    crashes in production cells.

This is taught on day 1 of every robot
training course worldwide.` },
      { heading:"FINE vs CNT in Fanuc TP",
        body:`FINE: robot stops EXACTLY at the point.
  → Use for pick, place, any contact.
  → Slow — full deceleration to zero.

CNT0..CNT100: continuous (blended) termination.
  → Robot rounds the corner; never fully stops.
  → CNT100 = maximum rounding (fastest).
  → Use for via-points, transport moves.

Example path:
  J P[1] 80% CNT100  ; // approach — fast, blended
  L P[2] 200mm/sec FINE ; // pick — must stop exactly
  DO[1]=ON ;             // gripper fires only when stopped
  L P[3] 200mm/sec CNT50 ; // depart — slight blend OK

If you use CNT at a pick point, the gripper
fires BEFORE the robot reaches the part.
Everything breaks. Use FINE at contact points.` },
      { heading:"J vs L motion types",
        body:`J (Joint): each joint moves independently
  at its own speed to reach the target config.
  → Fastest motion, unpredictable Cartesian path.
  → Use for transport, approach, depart in open air.

L (Linear): robot interpolates a STRAIGHT LINE
  in Cartesian space (X,Y,Z).
  → Slower, uses more computation.
  → Required when path shape matters:
    - Welding (torch must travel a weld seam)
    - Dispensing (glue path must be straight)
    - Pick/place (approach must be vertical)

C (Circular): interpolates an arc.
  → Defined by start, via, end points.

Rule of thumb:
  Approach/depart = L (controlled path)
  Transport = J (fast, don't care about path)` },
    ],
  },

  {
    id:17, title:"User Frame: Work in Part Coordinates", badge:"UFRAME", hue:"purple",
    chapter:"ch8",
    type:"3d", numJoints:6,
    tagline:"Define a coordinate frame on the workpiece — then program in part coordinates.",
    target3d:[271, 271, 150], target3dTol:40,
    starterCode:
`# USER FRAME (UFRAME) — working in part coordinates
#
# In Fanuc: you define a User Frame on the workpiece.
# All P[] positions are then given in the PART frame, not world frame.
#
# This mission: A fixture is placed at world position (200, 200, 0),
# rotated 45° around Z.
#
# User Frame definition:
#   T_UF = Rz(45°) then Tx(200), Ty(200) → a 4×4 matrix
#   T_world = T_UF × T_part
#
# Part-frame target: (100, 0, 150) — straight ahead in the part frame.
# In world coords this maps to ~(271, 271, 150) after the 45° rotation.

import math

def fk3d(q):
    axes = ['z','y','y','z','y','z']
    d    = [100, 0, 0, 0, 0, 0]
    a    = [0, 180, 150, 60, 80, 50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    def matmul(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    T=ey()
    for i in range(6):
        t=math.radians(q[i])
        if d[i]: T=matmul(T,Tz(d[i]))
        if axes[i]=='z': T=matmul(T,Rz(t))
        else: T=matmul(T,Ry(t))
        if a[i]: T=matmul(T,Tx(a[i]))
    return T

# ── Step 1: Build the User Frame transform ────────────────────
angle_uf = math.radians(45)
c, s = math.cos(angle_uf), math.sin(angle_uf)

# T_UF: rotate 45° then translate to (200, 200, 0)
T_UF = [
    [c, -s, 0, 200],
    [s,  c, 0, 200],
    [0,  0, 1,   0],
    [0,  0, 0,   1],
]

# ── Step 2: Target in PART frame → transform to WORLD frame ──
# Part-frame target: x=100, y=0, z=150
def transform_point(T, px, py, pz):
    wx = T[0][0]*px + T[0][1]*py + T[0][2]*pz + T[0][3]
    wy = T[1][0]*px + T[1][1]*py + T[1][2]*pz + T[1][3]
    wz = T[2][0]*px + T[2][1]*py + T[2][2]*pz + T[2][3]
    return wx, wy, wz

part_target = (100, 0, 150)
world_target = transform_point(T_UF, *part_target)
print(f"Part  frame target: {part_target}")
print(f"World frame target: ({world_target[0]:.1f}, {world_target[1]:.1f}, {world_target[2]:.1f})")

# ── Step 3: Solve FK to reach world target ─────────────────────
# J1 = atan2(wy, wx) for the rotated target
J1 = math.degrees(math.atan2(world_target[1], world_target[0]))
print(f"J1 for world target: {J1:.1f}°")

angles = [J1, -35, 55, 0, -20, 0]
T = fk3d(angles)
print(f"EE: ({T[0][3]:.1f}, {T[1][3]:.1f}, {T[2][3]:.1f}) mm")

joint_angles = angles`,
    matlabStarterCode:
`%% User Frame (UFRAME) — work in part coordinates
%% Fixture at world (200,200,0) rotated 45° around Z
%% Part-frame target: (100, 0, 150)

angle_uf = deg2rad(45);
c = cos(angle_uf); s = sin(angle_uf);
T_UF = [c -s 0 200; s c 0 200; 0 0 1 0; 0 0 0 1];

part_target = [100; 0; 150; 1];
world_h = T_UF * part_target;
fprintf('World target: (%.1f, %.1f, %.1f) mm\\n', world_h(1), world_h(2), world_h(3))

J1 = rad2deg(atan2(world_h(2), world_h(1)));
fprintf('J1: %.1f deg\\n', J1)

angles = [J1, -35, 55, 0, -20, 0];

function T = fk3d(q)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0]; a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

T = fk3d(angles);
fprintf('EE: (%.1f, %.1f, %.1f) mm\\n', T(1,4), T(2,4), T(3,4))
joint_angles = angles;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"Why User Frames?",
        body:`Without UFRAME: every target must be in
WORLD coordinates — robot-base origin.

Problem: the fixture moves 5mm.
  → You must re-teach ALL 47 points.

With UFRAME: targets are in PART coords.
  → Move the fixture? Update UFRAME only.
  → All 47 points update automatically.

Fanuc UFRAME setup:
  1. Touch 3 reference points on the fixture
     (origin, X-direction, XY-plane point)
  2. Controller computes T_UF automatically
  3. Set UFRAME_NUM = 1 in your program

The math: T_world = T_UF × T_part
This is the same matrix chain you've been
building all along — now the chain has one
more frame.` },
      { heading:"Frames on frames",
        body:`Real programs stack multiple frames:

  T_world_TCP = T_WORLD_ROBOT
              × T_ROBOT_UFRAME
              × T_UFRAME_UTOOL
              × T_UTOOL_TCP

Every level can be calibrated independently:
  WORLD frame: robot base in factory layout
  UFRAME: workpiece position
  UTOOL:  tool tip offset

Change one frame → all dependent positions
update automatically.

This is why experienced robot programmers
spend most setup time on frame calibration —
it makes everything else easy.` },
      { heading:"Palletizing = user frames",
        body:`Palletizing (stacking boxes on a pallet):

Define UFRAME at pallet corner.
Part-frame positions are offsets within pallet:
  row 0, col 0: (0,   0,   0)
  row 0, col 1: (0,   400, 0)
  row 1, col 0: (300, 0,   0)
  ...

In Fanuc Karel/TP, you compute each position:
  PR[1] = LPOS  ; // get current UF position
  PR[1].x = row * ROW_PITCH
  PR[1].y = col * COL_PITCH
  MOVE L PR[1] ;

The robot places at the computed offset.
One program, any size pallet.` },
    ],
  },

  {
    id:18, title:"Fanuc TP: Read Real Robot Code", badge:"Fanuc TP", hue:"orange",
    chapter:"ch8",
    type:"3d", numJoints:6,
    tagline:"Those pages you couldn't read? Let's decode them — and write our own.",
    target3d:[350, 200, 120], target3dTol:40,
    starterCode:
`# FANUC TP CODE GENERATOR
#
# A real Fanuc TP program looks like this (from the actual teach pendant):
#
#  /PROG PICK_PLACE_v1
#  /ATTR
#    OWNER = MNEDITOR
#    COMMENT = "Pick box from conv A"
#  /MN
#    1: J P[1] 100% CNT100 ;          // home to approach pick (joint, fast, blend)
#    2: L P[2] 200mm/sec FINE ;        // descend to pick (linear, slow, stop)
#    3: DO[1:GripperClose]=ON ;        // close gripper
#    4: WAIT   .30(sec) ;              // wait for grip
#    5: L P[3] 300mm/sec FINE ;        // depart pick (linear)
#    6: J P[4]  80% CNT100 ;           // transport to place area (joint, blend)
#    7: J P[5]  60% CNT50 ;            // approach place (joint, blend into next)
#    8: L P[6] 150mm/sec FINE ;        // place (linear, stop)
#    9: DO[1:GripperClose]=OFF ;       // open gripper
#   10: WAIT   .30(sec) ;
#   11: L P[7] 300mm/sec FINE ;        // depart place (linear)
#   12: J P[8] 100% CNT100 ;           // return to home
#  /END
#
# YOUR MISSION: write Python that generates Fanuc TP code
# from a list of waypoints, and reach the target with joint_angles.

import math

def fk3d(q):
    axes = ['z','y','y','z','y','z']
    d=[100,0,0,0,0,0]; a=[0,180,150,60,80,50]
    def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def ey(): return [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    def Rz(t): c,s=math.cos(t),math.sin(t); return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]
    def Ry(t): c,s=math.cos(t),math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]
    def Tx(v): M=ey(); M[0][3]=v; return M
    def Tz(v): M=ey(); M[2][3]=v; return M
    T=ey()
    for i in range(6):
        t=math.radians(q[i])
        if d[i]: T=mm(T,Tz(d[i]))
        if axes[i]=='z': T=mm(T,Rz(t))
        else: T=mm(T,Ry(t))
        if a[i]: T=mm(T,Tx(a[i]))
    return T[0][3], T[1][3], T[2][3]

# ── Define your waypoints ─────────────────────────────────────
HOME           = [0,   0,   0,  0,  0,  0]
APPROACH_PICK  = [0,  -25, 45,  0, -20, 0]
PICK           = [0,  -45, 65,  0, -20, 0]
TRANSPORT      = [20, -30, 50,  0, -20, 0]
APPROACH_PLACE = [35, -30, 50,  0, -20, 0]
PLACE          = [35, -45, 65,  0, -20, 0]

waypoints = [
    ("HOME",          HOME,          "J",  "100%",      "CNT100"),
    ("APPROACH_PICK", APPROACH_PICK, "J",  "80%",       "CNT100"),
    ("PICK",          PICK,          "L",  "200mm/sec", "FINE"),
    ("TRANSPORT",     TRANSPORT,     "J",  "80%",       "CNT100"),
    ("APPROACH_PL",   APPROACH_PLACE,"J",  "60%",       "CNT50"),
    ("PLACE",         PLACE,         "L",  "150mm/sec", "FINE"),
]

# ── Generate Fanuc TP code ─────────────────────────────────────
def gen_tp(prog_name, waypoints_list, gripper_close_at, gripper_open_at):
    lines = [f"/PROG {prog_name}", "/MN"]
    line_n = 1
    for i, (name, cfg, mtype, speed, term) in enumerate(waypoints_list):
        x, y, z = fk3d(cfg)
        comment = f"P[{i+1}] = ({x:.0f},{y:.0f},{z:.0f})mm"
        lines.append(f"  {line_n:2d}: {mtype} P[{i+1}] {speed} {term} ; // {name}: {comment}")
        line_n += 1
        if name == gripper_close_at:
            lines.append(f"  {line_n:2d}: DO[1:Gripper]=ON ;")
            lines.append(f"  {line_n+1:2d}: WAIT .30(sec) ;")
            line_n += 2
        if name == gripper_open_at:
            lines.append(f"  {line_n:2d}: DO[1:Gripper]=OFF ;")
            lines.append(f"  {line_n+1:2d}: WAIT .30(sec) ;")
            line_n += 2
    lines.append("/END")
    return "\\n".join(lines)

tp_code = gen_tp("MISSION_18", waypoints, "PICK", "PLACE")
print(tp_code)

# Win: reach the PLACE position
joint_angles = PLACE`,
    matlabStarterCode:
`%% Fanuc TP Code Generator — Mission 18
%% Read the theory panel to understand the TP syntax,
%% then tune the waypoints to hit the target.

function T = fk3d(q)
    axes = {'z','y','y','z','y','z'};
    d = [100 0 0 0 0 0]; a = [0 180 150 60 80 50];
    T = eye(4);
    for i = 1:6
        t = deg2rad(q(i));
        if d(i), T = T * Tz(d(i)); end
        if strcmp(axes{i},'z'), T = T*Rz(t); else T = T*Ry(t); end
        if a(i), T = T * Tx(a(i)); end
    end
end

HOME           = [0,   0,  0, 0,  0, 0];
APPROACH_PICK  = [0,  -25,45, 0,-20, 0];
PICK           = [0,  -45,65, 0,-20, 0];
TRANSPORT      = [20, -30,50, 0,-20, 0];
APPROACH_PLACE = [35, -30,50, 0,-20, 0];
PLACE          = [35, -45,65, 0,-20, 0];

configs = {HOME, APPROACH_PICK, PICK, TRANSPORT, APPROACH_PLACE, PLACE};
names   = {'HOME','APPROACH_PICK','PICK','TRANSPORT','APPROACH_PLACE','PLACE'};
types   = {'J','J','L','J','J','L'};
speeds  = {'100%','80%','200mm/sec','80%','60%','150mm/sec'};
terms   = {'CNT100','CNT100','FINE','CNT100','CNT50','FINE'};

fprintf('/PROG MISSION_18\\n/MN\\n')
for i = 1:6
    T = fk3d(configs{i});
    fprintf('  %2d: %s P[%d] %s %s ; %% %s (%.0f,%.0f,%.0f)\\n', ...
        i, types{i}, i, speeds{i}, terms{i}, names{i}, T(1,4),T(2,4),T(3,4))
    if strcmp(names{i},'PICK')
        fprintf('  %2d: DO[1:Gripper]=ON ;\\n', i+0.1)
    end
    if strcmp(names{i},'PLACE')
        fprintf('  %2d: DO[1:Gripper]=OFF ;\\n', i+0.1)
    end
end
fprintf('/END\\n')

joint_angles = PLACE;

function M = Rz(t), c=cos(t);s=sin(t); M=[c -s 0 0;s c 0 0;0 0 1 0;0 0 0 1]; end
function M = Ry(t), c=cos(t);s=sin(t); M=[c 0 s 0;0 1 0 0;-s 0 c 0;0 0 0 1]; end
function M = Tx(v), M=eye(4); M(1,4)=v; end
function M = Tz(v), M=eye(4); M(3,4)=v; end`,
    tutorial:[
      { heading:"Decoding a TP program",
        body:`The format you'll see on every Fanuc:

  J P[1] 100% CNT100 ;
  ^       ^     ^
  │       │     └── termination: FINE or CNT0-100
  │       └──────── speed: % (joint) or mm/sec (linear)
  └──────────────── motion type: J/L/C

P[n]: a taught position (X,Y,Z,W,P,R in UFRAME).
DO[1]=ON: digital output 1 → gripper close.
WAIT .3(sec): pause for gripper to settle.

R[n]: numeric register (use for counters, offsets).
PR[n]: position register (a full 6D pose).

The scary-looking pages are just these
patterns repeated. Once you can read one
block, you can read all of them.` },
      { heading:"The gripper I/O pattern",
        body:`Robot grippers (pneumatic, servo, vacuum)
are controlled via digital I/O:

  DO[1]=ON  ; // output 1 HIGH → gripper closes
  WAIT .3(sec) ;  // wait for mechanism
  // now carry the part...
  DO[1]=OFF ; // output 1 LOW → gripper opens

Real Fanuc cells also read back:
  DI[1]: gripper-closed sensor
  DI[2]: gripper-open sensor
  WAIT DI[1]=ON ; // confirm closed before moving!

Without this wait, the robot moves while
the gripper is still opening/closing.
Parts fall. Production stops.

This is why robot programs are long —
50% of lines are I/O and interlocks.` },
      { heading:"Before your Fanuc training",
        body:`What you now understand that trainees don't:

✓ FK/IK math (why positions sometimes fail)
✓ 4×4 matrices (why frame setup matters)
✓ UTOOL and UFRAME (critical setup steps)
✓ J vs L, FINE vs CNT (when to use each)
✓ Pick-and-place pattern (7-point standard)
✓ Obstacle via-points (collision avoidance)
✓ TP syntax (you can READ programs now)
✓ I/O patterns (gripper close/open logic)

Fanuc training will cover:
  → The physical teach pendant (TP device)
  → ROBOGUIDE simulation software
  → Tool/user frame calibration procedures
  → Fault recovery and error codes
  → Application-specific options (iRVision etc.)

You'll be ahead on everything conceptual.` },
    ],
  },
];
