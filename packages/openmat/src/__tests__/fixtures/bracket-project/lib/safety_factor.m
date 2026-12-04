function n = safety_factor(sigma, Sy, varargin)
% Safety factor against yield; pass 'fatigue' for a rough endurance check.
if nargin < 3
    method = 'yield';
else
    method = varargin{1};
end
if strcmp(method, 'yield')
    n = Sy ./ abs(sigma);
else
    n = 0.5 * Sy ./ abs(sigma);
end
end
