function mat = material_props(name)
%MATERIAL_PROPS  Return a struct of properties for a named material.
%   mat = material_props('Al6061')
switch lower(name)
    case {'al6061', 'aluminium'}
        mat.E = 68.9e9; mat.Sy = 276e6; mat.rho = 2700;
    case 'steel1018'
        mat.E = 205e9; mat.Sy = 370e6; mat.rho = 7870;
    otherwise
        error('material_props:unknown', 'Unknown material "%s"', name);
end
mat.name = name;
end
