function dxdt = smd_rhs(t, x, p)
% Spring-mass-damper with harmonic forcing: x = [position; velocity].
dxdt = zeros(2,1);
dxdt(1) = x(2);
dxdt(2) = (p.F0*sin(p.w*t) - p.c*x(2) - p.k*x(1)) / p.m;
end
