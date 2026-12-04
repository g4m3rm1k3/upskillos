function [delta, sigma] = beam_deflection(beam, P)
% Tip deflection [m] and root bending stress [Pa] of a rectangular cantilever.
I = beam.b * beam.h^3 / 12;
mat = material_props(beam.material);
delta = P * beam.L^3 / (3 * mat.E * I);
if nargout > 1
    M = P * beam.L;
    c = beam.h / 2;
    sigma = M * c / I;
end
end
