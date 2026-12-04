// Example scripts and simulation workspaces shown in OpenMAT Studio.
// Every example's code is run by packages/openmat corpus tests, so keep it valid OpenMAT.
import { AlertCircle, Cpu, Grid3X3, LineChart, Rows3, Sigma, Waves } from "lucide-react";

export const DEFAULT_CODE = `A = [1 2 3; 4 5 6; 7 8 10];
b = [3; 3; 4];
x = A \\ b

[V, D] = eig(A);
[Q, R] = qr(A);

t = linspace(0, 2*pi, 240);
y = sin(2*t) .* exp(-0.12*t);
plot(t, y)
title('Damped Signal')
xlabel('t')
ylabel('y')
`;

export const EXAMPLES = [
  {
    id: "matlab-first-plot",
    label: "MATLAB First Plot",
    icon: LineChart,
    description: "The fastest way for a MATLAB user to confirm plotting, labels, and grid behavior.",
    featured: true,
    matlabLike: true,
    code: `x = linspace(0, 2*pi, 300);
y = sin(x);

plot(x, y)
grid on
title('My first OpenMAT plot')
xlabel('x')
ylabel('sin(x)')
`,
  },
  {
    id: "matlab-matrix-quickstart",
    label: "Matrix Quick Start",
    icon: Rows3,
    description: "A short Ax=b workflow with matrix inspection and a simple result plot.",
    featured: true,
    matlabLike: true,
    code: `A = [4 -1 0; -1 4 -1; 0 -1 3];
b = [15; 10; 10];
x = A \\ b

plot(1:3, x)
grid on
title('Solution Vector')
xlabel('index')
ylabel('x(i)')
`,
  },
  {
    id: "linear-system",
    label: "Linear System",
    icon: Rows3,
    description: "Solve Ax = b, inspect inverse, and check residuals.",
    code: `A = [3 -1 2; 2 4 1; -1 2 5];
b = [10; 8; 7];
x = A \\ b
inv(A)
A*x - b
`,
  },
  {
    id: "row-reduction-rref",
    label: "RREF / Rank",
    icon: Rows3,
    description: "Reduce a matrix, read its pivots, and compare rank to the original system.",
    matlabLike: true,
    code: `A = [1 2 -1 3; 2 4 1 9; -1 -2 5 1];
R = rref(A)
rank(A)

disp('Pivot columns reveal the independent directions in A.')
`,
  },
  {
    id: "lu-factorization",
    label: "LU Factorization",
    icon: Sigma,
    description: "Factor a square matrix into L, U, and a permutation matrix P.",
    matlabLike: true,
    code: `A = [2 1 1; 4 -6 0; -2 7 2];
[L, U, P] = lu(A)
P * A
L * U
`,
  },
  {
    id: "linear-transform-matrix",
    label: "Transformation Matrix",
    icon: Sigma,
    description: "Build the matrix representation of T(p) = x²·p mapping from basis B = {1, x, x²} to B' = {1, x, x², x³, x⁴} using symbolic polynomials.",
    matlabLike: true,
    code: `syms x

% Define your basis B (input) and B' (output)
B  = [1, x, x^2];
Bp = [1, x, x^2, x^3, x^4];   % B-prime

% Define your transformation
T = @(p) x^2 * p;

% Build the matrix column by column
M = zeros(length(Bp), length(B));

for col = 1:length(B)
    image = T(B(col));                          % apply T to each basis vector
    coeffs = sym2poly(expand(image));           % get coefficients
    % pad with leading zeros if needed
    padded = [zeros(1, length(Bp) - length(coeffs)), coeffs];
    M(:, col) = flip(padded)';                  % fill the column
end

disp(M)
`,
  },
  {
    id: "signals",
    label: "Signals",
    icon: Waves,
    description: "Combine waves, use hold on, and compare envelopes.",
    code: `t = linspace(0, 8*pi, 500);
y1 = sin(t) + 0.35*sin(3*t);
y2 = exp(-0.06*t);
plot(t, y1 .* y2)
hold on
plot(t, y2)
title('Signal + Envelope')
xlabel('time')
ylabel('amplitude')
`,
  },
  {
    id: "eigen-qr",
    label: "Eigen / QR",
    icon: Sigma,
    description: "Use multi-output assignment with eig and qr.",
    code: `A = [4 1; 2 3];
[V, D] = eig(A)
[Q, R] = qr(A)
Q * R
`,
  },
  {
    id: "eigenvectors-diagonalization",
    label: "Eigenvectors",
    icon: Sigma,
    description: "Inspect eigenvectors, eigenvalues, and the diagonalization check A = VDV^-1.",
    featured: true,
    matlabLike: true,
    code: `A = [6 2; 2 3];
[V, D] = eig(A)
V * D * inv(V)

disp('If V is invertible, the matrix is diagonalizable in this basis.')
`,
  },
  {
    id: "orthogonality-nullspace",
    label: "Orthogonality",
    icon: Rows3,
    description: "Compare orth(A) and null(A) to see row/column space ideas from linear algebra.",
    featured: true,
    matlabLike: true,
    code: `A = [1 1 0; 0 1 1; 1 2 1];
Q = orth(A)
N = null(A)

Q' * Q
disp('orth(A) returns an orthonormal basis for the column space.')
`,
  },
  {
    id: "least-squares",
    label: "Least Squares",
    icon: LineChart,
    description: "Fit an overdetermined system with A \\\\ b and compare the measured data to the model.",
    featured: true,
    matlabLike: true,
    code: `x = [0; 1; 2; 3; 4];
y = [1.1; 2.0; 2.9; 3.95; 5.1];
A = [1 0; 1 1; 1 2; 1 3; 1 4];
c = A \\ y

yhat = A * c;
plot(x, y)
hold on
plot(x, yhat)
legend('data', 'least squares fit')
title('Least Squares Line Fit')
`,
  },
  {
    id: "svd-intuition",
    label: "SVD Intuition",
    icon: Sigma,
    description: "Break a matrix into U, S, and V and inspect the singular values that set rank and conditioning.",
    featured: true,
    matlabLike: true,
    code: `A = [3 1 1; -1 3 1];
[U, S, V] = svd(A)
rank(A)
cond(A)

disp('The diagonal of S shows how strongly the matrix stretches each direction.')
`,
  },
  {
    id: "range-plot",
    label: "Range Syntax",
    icon: Cpu,
    description: "Use colon ranges, elementwise power, and indexing.",
    code: `x = -4:0.05:4;
y = x.^3 - 3*x;
plot(x, y)
y(1:5)
`,
  },
  {
    id: "subplots",
    label: "Subplots",
    icon: LineChart,
    description: "Multiple plots in a grid with subplot(rows, cols, idx).",
    code: `t = linspace(0, 2*pi, 200);

subplot(2, 2, 1)
plot(t, sin(t))
title('sin(t)')
xlabel('t')

subplot(2, 2, 2)
plot(t, cos(t))
title('cos(t)')
xlabel('t')

subplot(2, 2, 3)
plot(t, sin(t) .* exp(-0.3*t))
title('Damped sine')
xlabel('t')

subplot(2, 2, 4)
x = randn(1, 200);
hist(x, 15)
title('Normal dist')
`,
  },
  {
    id: "control-flow",
    label: "Control Flow",
    icon: Grid3X3,
    description: "if/else, for loops, while loops, and break.",
    code: `% Fibonacci with a for loop
n = 12;
fib = zeros(1, n);
fib(1) = 1;
fib(2) = 1;
for i = 3:n
  fib(i) = fib(i-1) + fib(i-2);
end
disp(fib)
bar(fib)
title('Fibonacci Numbers')

% while with break
x = 1;
while x < 500
  x = x * 2;
  if x > 200
    break
  end
end
disp(x)
`,
  },
  {
    id: "functions",
    label: "Functions",
    icon: Sigma,
    description: "Define and call your own functions.",
    code: `function result = factorial(n)
  if n <= 1
    result = 1;
  else
    result = n * factorial(n - 1);
  end
end

function [mn, mx, rng] = stats(v)
  mn = mean(v);
  mx = max(v);
  rng = mx - min(v);
end

disp(factorial(7))

data = [3 8 1 6 2 9 4 7 5];
[m, x, r] = stats(data)
disp(mean(data))
disp(std(data))
hist(data, 5)
title('Data Distribution')
`,
  },
  {
    id: "anonymous-3d",
    label: "Anonymous + 3D",
    icon: Waves,
    description: "Use anonymous functions, roots, integration, and render a 3D surface in OpenMAT.",
    code: `f = @(x) x.^3 - 4*x + 1;
x = linspace(-3, 3, 200);
y = f(x);
plot(x, y)
grid on
title('Anonymous function')

coeffs = [1 0 -4 1];
roots(coeffs)
trapz(x, y)

[X, Y] = meshgrid(-4:0.4:4, -4:0.4:4);
Z = sin(sqrt(X.^2 + Y.^2));
surf(X, Y, Z)
`,
  },
  {
    id: "gcode-helix",
    label: "G-Code Helix",
    icon: LineChart,
    description: "A machinist-flavored 3D helix that reads like a thread or spiral toolpath.",
    featured: true,
    matlabLike: true,
    code: `% --- CNC Spring / Helix Test ---
t = linspace(0, 10*pi, 500);
x = cos(t);
y = sin(t);
z = t / 10;

plot3(x, y, z)
grid on
title('G-Code Style Helix')
`,
  },
  {
    id: "helix-plot3",
    label: "Helix plot3",
    icon: LineChart,
    description: "A true 3D curve example with plot3(x, y, z).",
    featured: true,
    matlabLike: true,
    code: `t = linspace(0, 8*pi, 320);
x = cos(t);
y = sin(t);
z = linspace(0, 6, 320);

plot3(x, y, z)
title('3D Helix')
xlabel('X')
ylabel('Y')
zlabel('Height')
view(3)
  `,
  },
  {
    id: "scatter3-cloud",
    label: "scatter3 Cloud",
    icon: Sigma,
    description: "Show a 3D point cloud with scatter3(x, y, z).",
    code: `t = linspace(0, 6*pi, 240);
r = linspace(0.4, 2.2, 240);
x = dotMultiply(r, cos(t));
y = dotMultiply(r, sin(t));
z = linspace(-2, 2, 240) + dotMultiply(0.3, sin(dotMultiply(3, t)));
c = z;
s = 25 + dotMultiply(35, dotDivide(z + 2, 4));

scatter3(x, y, z, s, c, 'filled')
title('3D Spiral Point Cloud')
colormap('parula')
colorbar
view(3)
  `,
  },
  {
    id: "interactive-surface-3d",
    label: "Interactive 3D Surface",
    icon: Cpu,
    description: "Drive a 3D surface with OpenMAT sliders inside the local viewport.",
    featured: true,
    code: `amp = slider('amp', 0.4, 2.5, 0.1, 1.2);
freq = slider('freq', 0.5, 3.5, 0.1, 1.4);

[X, Y] = meshgrid(-5:0.25:5, -5:0.25:5);
R = sqrt(X.^2 + Y.^2) + 0.001;
Z = amp * sin(freq * R) ./ R;

surf(X, Y, Z)
title('Interactive Ripple Surface')
colormap('jet')
colorbar
xlabel('X')
ylabel('Y')
zlabel('Amplitude')
view(3)
  `,
  },
  {
    id: "matlab-surface-demo",
    label: "Surface + Mesh Demo",
    icon: Cpu,
    description: "A MATLAB-style surface benchmark with a shape that reads well in 3D.",
    featured: true,
    matlabLike: true,
    code: `[X, Y] = meshgrid(-3:0.18:3, -3:0.18:3);
Z = 3*(1 - X).^2 .* exp(-(X.^2) - (Y + 1).^2) ...
    - 10*(X/5 - X.^3 - Y.^5) .* exp(-X.^2 - Y.^2) ...
    - (1/3) * exp(-(X + 1).^2 - Y.^2);

surf(X, Y, Z)
title('Surface Demo')
`,
  },
  {
    id: "animated-helix-3d",
    label: "Animated 3D Helix",
    icon: Waves,
    description: "Animate a 3D curve directly in the local OpenMAT viewport with animate(...).",
    featured: true,
    code: `phase = animate('phase', 0, 6*pi, 0.07, 0, 1.1, 1);
pitch = slider('pitch', 0.08, 0.5, 0.02, 0.22);

t = linspace(phase, phase + 6*pi, 260);
x = cos(t);
y = sin(t);
z = pitch * t + 0.25 * sin(2*t);

plot3(x, y, z)
title('Animated 3D Helix')
`,
  },
  {
    id: "lorenz-attractor",
    label: "Lorenz Butterfly",
    icon: Waves,
    description: "A classic chaos-system flex that proves loops, accumulation, and 3D curves all work together.",
    featured: true,
    matlabLike: true,
    code: `% --- Lorenz Attractor ---
dt = 0.01;
x = 0.1;
y = 0;
z = 0;
n = 1000;
X = zeros(n, 1);
Y = zeros(n, 1);
Z = zeros(n, 1);

for i = 1:n
  dx = 10 * (y - x);
  dy = x * (28 - z) - y;
  dz = x * y - (8/3) * z;
  x = x + dx * dt;
  y = y + dy * dt;
  z = z + dz * dt;
  X(i) = x;
  Y(i) = y;
  Z(i) = z;
end

plot3(X, Y, Z)
title('Lorenz Butterfly')
`,
  },
  {
    id: "torus-stress-test",
    label: "Torus Stress Test",
    icon: Cpu,
    description: "Loop growth, matrix inversion, console output, and a torus surface in one 3D stress pass.",
    matlabLike: true,
    code: `% --- OpenMAT Stress Test ---
clear;
t = linspace(0, 2*pi, 100);
X = [];
Y = [];
Z = [];

fprintf('Testing loops...\\n');
for i = 1:500
  new_z = sin(t + i/2);
  Z = [Z; new_z];
end

A = rand(5, 5);
B = inv(A);
check = A * B;
disp('Identity Check (should be close to 1s on diagonal):');
disp(check);

[u, v] = meshgrid(linspace(0, 2*pi, 30));
surf_x = (2 + cos(v)) .* cos(u);
surf_y = (2 + cos(v)) .* sin(u);
surf_z = sin(v);

surf(surf_x, surf_y, surf_z);
title('Torus Test');
`,
  },
  {
    id: "clipped-wavefront",
    label: "Clipped Wavefront",
    icon: Cpu,
    description: "Logical masking plus a sculpted surface for a fast, eye-catching matrix-art stress test.",
    matlabLike: true,
    code: `% --- Logical Pattern Test ---
[X, Y] = meshgrid(-5:0.2:5);
R = sqrt(X.^2 + Y.^2);
Z = sin(R);

Z(Z > 0.5) = 0.5;
Z(Z < -0.5) = -0.5;

surf(X, Y, Z)
title('Clipped Wavefront')
`,
  },
  {
    id: "gradient-descent-lab",
    label: "Gradient Descent Lab",
    icon: Cpu,
    description: "A live optimization lab: surface bowl plus descent path driven by a learning-rate slider.",
    featured: true,
    matlabLike: true,
    code: `% --- 3D Gradient Descent Lab ---
clear;
lr = slider('learning_rate', 0.02, 0.4, 0.02, 0.1);
h = 0.001;
[X, Y] = meshgrid(-2:0.1:2);
Z = X.^2 + Y.^2;

currX = 1.8;
currY = 1.8;
pathX = [currX];
pathY = [currY];
pathZ = [currX^2 + currY^2];

for i = 1:20
  dzdx = (((currX + h)^2 + currY^2) - (currX^2 + currY^2)) / h;
  dzdy = ((currX^2 + (currY + h)^2) - (currX^2 + currY^2)) / h;

  currX = currX - lr * dzdx;
  currY = currY - lr * dzdy;

  pathX = [pathX; currX];
  pathY = [pathY; currY];
  pathZ = [pathZ; currX^2 + currY^2];
end

surf(X, Y, Z)
hold on
plot3(pathX, pathY, pathZ)
title('Gradient Descent: Finding the Minimum')
`,
  },
  {
    id: "interactive-signal",
    label: "Interactive Signal",
    icon: Waves,
    description: "Drive a plot with sliders and rerun it live from the controls pane.",
    code: `amp = slider('amp', 0.2, 2.5, 0.1, 1.2);
freq = slider('freq', 0.5, 6, 0.1, 2.0);
damp = slider('damp', 0, 0.3, 0.01, 0.08);

t = linspace(0, 10, 600);
y = amp * sin(freq * t) .* exp(-damp * t);
plot(t, y)
grid on
title('Interactive Signal')
xlabel('time')
ylabel('amplitude')
`,
  },
  {
    id: "animated-wave",
    label: "Animated Wave",
    icon: Waves,
    description: "Use an animate control to scrub or play a time-like parameter.",
    code: `phase = animate('phase', 0, 2*pi, 0.08, 0, 1.2, 1);
x = linspace(0, 8*pi, 500);
y = sin(x - phase) .* exp(-0.03 * x);
plot(x, y)
grid on
title('Animated Wave')
xlabel('position')
ylabel('amplitude')
`,
  },
  {
    id: "pendulum-lab",
    label: "Pendulum Lab",
    icon: Sigma,
    description: "Animate a small-angle pendulum with tunable length, gravity, and release angle.",
    code: `t = animate('t', 0, 18, 0.06, 0, 1.0, 1);
L = slider('L', 0.6, 2.0, 0.1, 1.2);
g = slider('g', 1, 20, 0.5, 9.8);
theta0 = slider('theta0', 0.1, 1.1, 0.05, 0.75);

omega = sqrt(g / L);
theta = theta0 * cos(omega * t);
x = L * sin(theta);
y = -L * cos(theta);

trailT = linspace(max(0, t - 5), t, 120);
trailTheta = theta0 * cos(omega * trailT);
trailX = L * sin(trailTheta);
trailY = -L * cos(trailTheta);

plot([0 x], [0 y])
hold on
plot(trailX, trailY)
scatter(x, y)
grid on
axis equal
xlim(-L - 0.4, L + 0.4)
ylim(-L - 0.4, 0.4)
title('Pendulum Lab')
xlabel('horizontal position')
ylabel('vertical position')
`,
  },
  {
    id: "spring-mass-lab",
    label: "Spring-Mass",
    icon: Cpu,
    description: "Explore damping and stiffness with a one-dimensional spring-mass animation.",
    code: `t = animate('t', 0, 24, 0.05, 0, 1.0, 1);
A = slider('A', 0.3, 2.0, 0.05, 1.1);
k = slider('k', 0.5, 8.0, 0.1, 3.2);
m = slider('m', 0.5, 5.0, 0.1, 1.4);
c = slider('c', 0.0, 2.5, 0.05, 0.35);

alpha = c / (2 * m);
omega = sqrt(max(k / m - alpha^2, 0.001));
x = A * exp(-alpha * t) * cos(omega * t);

tt = linspace(max(0, t - 10), t, 220);
xx = A * exp(-alpha * tt) .* cos(omega * tt);

plot(tt, xx)
hold on
scatter(t, x)
grid on
xlim(max(0, t - 10), max(10, t))
ylim(-A * 1.3, A * 1.3)
title('Spring-Mass Response')
xlabel('time')
ylabel('displacement')
`,
  },
  {
    id: "projectile-lab",
    label: "Projectile Lab",
    icon: LineChart,
    description: "Animate a projectile arc and tune launch speed, angle, and gravity.",
    code: `t = animate('t', 0, 14, 0.05, 0, 1.0, 1);
v0 = slider('v0', 6, 40, 1, 22);
angle = slider('angle', 0.2, 1.3, 0.02, 0.85);
g = slider('g', 1, 20, 0.5, 9.8);

vx = v0 * cos(angle);
vy = v0 * sin(angle);
flight = max(2 * vy / g, 0.1);
tc = min(t, flight);
tt = linspace(0, tc, 180);
x = vx * tt;
y = vy * tt - 0.5 * g * tt.^2;

px = vx * tc;
py = vy * tc - 0.5 * g * tc.^2;
range = vx * flight;
peak = (vy^2) / (2 * g);

plot(x, y)
hold on
scatter(px, py)
grid on
xlim(0, range * 1.1 + 1)
ylim(0, peak * 1.35 + 1)
title('Projectile Lab')
xlabel('downrange')
ylabel('height')
`,
  },
  {
    id: "merchant-lab",
    label: "Merchant Circle",
    icon: AlertCircle,
    description: "Explore cutting-force decomposition with Merchant-style machining parameters.",
    code: `rake = slider('rake', 0, 25, 1, 10);
friction = slider('friction', 10, 45, 1, 28);
shear = slider('shear', 10, 40, 1, 22);
cut = slider('cut', 50, 350, 5, 180);
feed = slider('feed', 20, 180, 5, 90);

alpha = rake * pi / 180;
beta = friction * pi / 180;
phi = shear * pi / 180;

Fc = cut;
Ft = feed;
R = sqrt(Fc^2 + Ft^2);
Fs = R * cos(beta - alpha + phi);
Fn = R * sin(beta - alpha + phi);
mu = tan(beta);

theta = linspace(0, 2*pi, 240);
circleX = R * cos(theta);
circleY = R * sin(theta);

plot(circleX, circleY)
hold on
plot([0 Fc], [0 Ft])
grid on
axis equal
title('Merchant Circle')
xlabel('Cutting force axis')
ylabel('Thrust force axis')
`,
  },
  {
    id: "beam-lab",
    label: "Beam / Cantilever",
    icon: LineChart,
    description: "Study deflection, stress, and strain for a cantilever beam with an end load.",
    code: `L = slider('L', 0.4, 3.0, 0.05, 1.6);
F = slider('F', 20, 1500, 10, 320);
b = slider('b', 0.02, 0.18, 0.005, 0.06);
h = slider('h', 0.02, 0.24, 0.005, 0.12);
E_GPa = slider('E_GPa', 20, 220, 5, 69);

E = E_GPa * 1e9;
I = b * h^3 / 12;
delta = F * L^3 / (3 * E * I);
sigma = F * L * (h / 2) / I;
strain = sigma / E;

x = linspace(0, L, 180);
y = -(F .* x.^2 .* (3 * L - x)) / (6 * E * I);

plot(x, y)
grid on
title('Cantilever Deflection')
xlabel('beam length (m)')
ylabel('deflection (m)')
`,
  },
  {
    id: "chatter-lab",
    label: "Natural Frequency / Chatter",
    icon: AlertCircle,
    description: "Estimate endmill stiffness, natural frequency, tooth-pass excitation, and chatter risk.",
    code: `L = slider('L', 0.02, 0.18, 0.002, 0.09);
d_mm = slider('d_mm', 4, 25, 0.5, 12);
E_GPa = slider('E_GPa', 20, 220, 5, 210);
rho = slider('rho', 2500, 9000, 100, 7850);
F = slider('F', 10, 1200, 10, 180);
rpm = slider('rpm', 500, 30000, 100, 12000);
teeth = slider('teeth', 1, 8, 1, 4);

d = d_mm / 1000;
E = E_GPa * 1e9;
I = pi * d^4 / 64;
A = pi * d^2 / 4;
m_eff = 0.24 * rho * A * L;
k_tip = 3 * E * I / L^3;
delta = F / k_tip;
f_n = (1 / (2*pi)) * sqrt(k_tip / max(m_eff, 1e-9));
tooth_hz = rpm * teeth / 60;
chatter_ratio = tooth_hz / f_n;

x = [0 tooth_hz tooth_hz];
y = [0 0 f_n];
plot([0 3000], [f_n f_n])
hold on
stem([tooth_hz], [f_n])
title('Natural Frequency / Chatter')
xlabel('excitation frequency (Hz)')
ylabel('natural frequency (Hz)')
`,
  },
];

export const SIMULATION_WORKSPACES = [
  {
    id: "pendulum-lab",
    title: "Pendulum",
    summary: "Small-angle pendulum with tunable length, gravity, and release angle.",
    controls: ["L", "g", "theta0", "t"],
    outcomes: [
      "See how period changes with length and gravity.",
      "Compare geometric motion to the plotted angle response.",
      "Use the console to inspect intermediate values like theta or bob position.",
    ],
    prompts: [
      "What happens to the period when you double L?",
      "How sensitive is the motion to the release angle inside the small-angle regime?",
      "What variable would you plot next to study energy?",
    ],
    lesson: {
      title: "Pendulum starter",
      steps: [
        { title: "Run the lab", body: "Press Run and watch the bob, trail, and plot all respond from the same session." },
        { title: "Change one parameter", body: "Adjust length or gravity and notice how the period changes before touching the code." },
        { title: "Inspect the workspace", body: "Open Workspace and look for L, theta, x, and y so the geometry and math stay connected." },
      ],
    },
  },
  {
    id: "spring-mass-lab",
    title: "Spring-Mass",
    summary: "Oscillation lab for amplitude, stiffness, mass, damping, and time.",
    controls: ["A", "k", "m", "c", "t"],
    outcomes: [
      "Study how damping changes the envelope and settling behavior.",
      "Compare how stiffness and mass reshape the oscillation frequency.",
      "Reuse the same session to test closed-form ideas in the console.",
    ],
    prompts: [
      "Which parameter changes frequency most directly?",
      "How much damping is needed before the motion looks heavily suppressed?",
      "What extra plot would help compare displacement and envelope?",
    ],
    lesson: {
      title: "Spring-mass starter",
      steps: [
        { title: "Run and observe", body: "Press Run, then compare the viewport motion to the plotted displacement." },
        { title: "Tune damping", body: "Increase c and watch the response settle sooner while the envelope tightens." },
        { title: "Replace a part", body: "Select the mass or spring, then import ScratchPad geometry to swap in your own shape." },
      ],
    },
  },
  {
    id: "projectile-lab",
    title: "Projectile",
    summary: "Kinematics workspace for launch speed, angle, gravity, and animated trajectory.",
    controls: ["v0", "angle", "g", "t"],
    outcomes: [
      "Connect launch parameters to range, peak height, and flight shape.",
      "Use the figure pane to read the arc while the controls rerun the lab.",
      "Turn one configuration into a reusable script or worksheet example.",
    ],
    prompts: [
      "Which angle maximizes range for a fixed speed?",
      "How does changing gravity affect peak height versus total range?",
      "What console command would help compute the peak directly?",
    ],
    lesson: {
      title: "Projectile starter",
      steps: [
        { title: "Run the launch", body: "Use Run once, then move speed and angle controls to build intuition about the arc." },
        { title: "Read the scene", body: "Compare the live marker in the viewport with the trajectory plot and workspace values." },
        { title: "Ask a question", body: "Use the Console for a quick range or peak-height check without rewriting the script." },
      ],
    },
  },
  {
    id: "merchant-lab",
    title: "Merchant Circle",
    summary: "Cutting-force workbench for rake, friction, shear angle, and force decomposition.",
    controls: ["rake", "friction", "shear", "cut", "feed"],
    outcomes: [
      "Decompose cutting and thrust forces into resultant and shear-plane components.",
      "Connect machining geometry to the force circle instead of only plotting a waveform.",
      "Use this as a stepping stone toward chatter, harmonics, and long-tool discussions.",
    ],
    prompts: [
      "How does friction angle change the resultant force direction?",
      "What happens to the circle when you increase cutting force but keep feed force fixed?",
      "Which variable would you add next to discuss tool deflection or chatter risk?",
    ],
    lesson: {
      title: "Merchant circle starter",
      steps: [
        { title: "Run the force circle", body: "Use the sliders to change rake, friction, and shear while watching the force vectors update." },
        { title: "Read the decomposition", body: "Compare Fc, Ft, and R in the workspace so the geometry matches the machining forces." },
        { title: "Think like a machinist", body: "Ask how these forces would affect a long endmill, chatter risk, or workholding." },
      ],
    },
  },
  {
    id: "beam-lab",
    title: "Beam / Cantilever",
    summary: "Cantilever workbench for beam length, section size, load, deflection, stress, and strain.",
    controls: ["L", "F", "b", "h", "E_GPa"],
    outcomes: [
      "See how beam length and section height dominate deflection.",
      "Connect geometry, material stiffness, stress, and strain in one guided workbench.",
      "Use this as the first serious bridge from drawing geometry to structural analysis.",
    ],
    prompts: [
      "What happens to tip deflection when you double beam length?",
      "Which matters more for stiffness here: width or height?",
      "How would you model a second force or a distributed load next?",
    ],
    lesson: {
      title: "Beam / Cantilever getting started",
      steps: [
        { title: "Run the baseline beam", body: "Press Run and note the deflected shape, end load arrow, and support condition at the wall." },
        { title: "Change geometry first", body: "Adjust height h and width b before changing the force so you can feel how cross-section affects stiffness." },
        { title: "Read engineering outputs", body: "Open Workspace and look for I, delta, sigma, and strain to tie the scene to beam theory." },
        { title: "Replace editable parts", body: "Select the beam or wall geometry, then send one ScratchPad shape into OpenMAT to replace it." },
      ],
    },
  },
  {
    id: "chatter-lab",
    title: "Natural Frequency / Chatter",
    summary: "Machining-focused workbench for endmill stiffness, natural frequency, tooth-pass excitation, and chatter risk.",
    controls: ["L", "d_mm", "E_GPa", "rho", "F", "rpm", "teeth"],
    outcomes: [
      "Estimate how stickout and diameter change stiffness and deflection.",
      "Compare tooth-pass frequency to the tool's natural frequency.",
      "Use this as a bridge from beam theory to machining vibration intuition.",
    ],
    prompts: [
      "What happens to natural frequency when you increase stickout?",
      "How much does tool diameter matter compared with spindle speed?",
      "When does tooth-pass frequency get close enough to warn about resonance?",
    ],
    lesson: {
      title: "Chatter workbench starter",
      steps: [
        { title: "Run the baseline tool", body: "Press Run and note the natural frequency, tooth-pass frequency, and static tip deflection." },
        { title: "Change stickout first", body: "Increase L and watch stiffness drop while the chatter risk rises." },
        { title: "Think like a machinist", body: "Adjust RPM and tooth count to see when excitation approaches the natural frequency band." },
      ],
    },
  },
];
