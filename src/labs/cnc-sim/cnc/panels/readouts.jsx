// A name with its value on one line.
export const Readout = ({ label, children }) => (
  <div className="mvar">
    <span className="mvar-k">{label}</span>
    <span className="mvar-v">{children}</span>
  </div>
);

export const MiniReadout = ({ label, children }) => (
  <div className="mini">
    <span className="mini-l">{label}</span>
    <span className="mini-v">{children}</span>
  </div>
);

// An axis letter with its input beside it.
export const AxisRow = ({ axis, color, gap = 4, children }) => (
  <div className="frow" style={{ marginBottom: gap, alignItems: "center" }}>
    <span style={{ width: 16, fontWeight: 700, fontSize: 11, color, flexShrink: 0 }}>{axis}</span>
    {children}
  </div>
);
