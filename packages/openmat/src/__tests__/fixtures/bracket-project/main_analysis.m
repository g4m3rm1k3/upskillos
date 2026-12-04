%% Cantilever bracket check and vibration of the mounted motor
% Main script. Run it from the project folder; functions live in lib/.
clear; clc; close all;
addpath('lib');

%% Inputs
bracket.L = 0.250;          % length [m]
bracket.b = 0.030;          % width [m]
bracket.h = 0.008;          % thickness [m]
bracket.material = 'Al6061';

mat = material_props(bracket.material);
fprintf('Material: %s, E = %.1f GPa, Sy = %.0f MPa\n', mat.name, mat.E/1e9, mat.Sy/1e6);

%% Load cases
loads = readmatrix('data/load_cases.csv');   % columns: case id, force [N], factor
caseNames = {'static', 'transport', 'impact'};
nCases = size(loads, 1);
results = zeros(nCases, 4);

for k = 1:nCases
    P = loads(k, 2) * loads(k, 3);
    [delta, sigma] = beam_deflection(bracket, P);
    n = safety_factor(sigma, mat.Sy);
    results(k, :) = [loads(k,1), P, delta*1000, n];
end

fprintf('\n%-10s %10s %12s %8s\n', 'Case', 'Load [N]', 'Defl [mm]', 'SF');
fprintf('%s\n', repmat('-', 1, 44));
for k = 1:nCases
    fprintf('%-10s %10.1f %12.3f %8.2f\n', caseNames{k}, results(k,2), results(k,3), results(k,4));
end

worst = min(results(:,4));
if worst < 1.0
    status = 'FAIL';
elseif worst < 2.0
    status = 'MARGINAL';
else
    status = 'OK';
end
disp(['Design status: ' status]);

%% Vibration of the motor on the bracket tip
I = bracket.b * bracket.h^3 / 12;
kStiff = 3 * mat.E * I / bracket.L^3;     % tip stiffness [N/m]
p.m = 1.2;  p.k = kStiff;  p.c = 2*0.02*sqrt(p.k*p.m);
p.F0 = 5;   p.w = 0.9*sqrt(p.k/p.m);
tspan = [0 0.5];
x0 = [0; 0];
[t, x] = ode45(@(t, x) smd_rhs(t, x, p), tspan, x0);
fn = sqrt(p.k/p.m)/(2*pi);
fprintf('Natural frequency: %.1f Hz\n', fn);
fprintf('Peak displacement: %.3f mm\n', max(abs(x(:,1)))*1000);

figure;
subplot(2,1,1);
plot(t, x(:,1)*1000, 'b-', 'LineWidth', 1.5); grid on;
xlabel('Time [s]'); ylabel('Displacement [mm]');
title(sprintf('Forced response, fn = %.1f Hz', fn));
subplot(2,1,2);
bar(results(:,4)); hold on;
yline(1.0, 'r--');
set(gca, 'XTickLabel', caseNames);
ylabel('Safety factor');

summary = struct('name', caseNames, 'sf', num2cell(results(:,4)'));
save('results.mat', 'results', 'summary');
writematrix(results, 'results.csv');
