import { useState, useCallback } from "react";
import { lazy, Suspense } from "react";

const CADPro = lazy(() => import("../cad-pro/cad/CadPro2"));
const CNCSimPro = lazy(() => import("../cnc-sim/cnc/CNCSim"));

const CSS = `
.cad-cnc-workspace {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--app-bg);
  color: var(--app-text);
  font-family: system-ui, sans-serif;
  overflow: hidden;
}
.cad-cnc-topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  height: 36px;
  background: var(--app-sunk);
  border-bottom: 1px solid var(--app-line-strong);
  flex-shrink: 0;
  z-index: 100;
}
.cad-cnc-brand {
  font-size: 12px;
  font-weight: 700;
  color: var(--app-text);
  letter-spacing: 0.5px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.cad-cnc-pipe {
  color: var(--app-muted);
  font-size: 14px;
}
.cad-cnc-badge {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  letter-spacing: 0.5px;
}
.badge-cad { background: color-mix(in srgb, var(--app-chart-blue) 15%, transparent); color: var(--app-chart-blue); border: 1px solid color-mix(in srgb, var(--app-chart-blue) 30%, transparent); }
.badge-cnc { background: color-mix(in srgb, var(--app-chart-green) 12%, transparent); color: var(--app-chart-green); border: 1px solid color-mix(in srgb, var(--app-chart-green) 25%, transparent); }
.cad-cnc-status {
  margin-left: auto;
  font-size: 9px;
  color: var(--app-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--app-chart-green);
  animation: pulse 2s ease-in-out infinite;
}
.status-dot.idle { background: var(--app-muted); animation: none; }
@keyframes pulse {
  0%,100% { opacity: 1; }
  50% { opacity: 0.4; }
}
.cad-cnc-panels {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.cad-panel {
  flex: 1;
  min-width: 0;
  border-right: 2px solid var(--app-line);
  overflow: hidden;
  position: relative;
}
.cnc-panel {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  position: relative;
}
.panel-label {
  position: absolute;
  top: 8px;
  left: 12px;
  z-index: 10;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  padding: 2px 8px;
  border-radius: 3px;
  pointer-events: none;
}
.panel-label-cad { background: color-mix(in srgb, var(--app-chart-blue) 20%, transparent); color: var(--app-chart-blue); border: 1px solid color-mix(in srgb, var(--app-chart-blue) 30%, transparent); }
.panel-label-cnc { background: color-mix(in srgb, var(--app-chart-green) 15%, transparent); color: var(--app-chart-green); border: 1px solid color-mix(in srgb, var(--app-chart-green) 25%, transparent); }
.import-flash {
  position: absolute;
  top: 8px;
  right: 12px;
  z-index: 10;
  font-size: 9px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--app-chart-green) 20%, transparent);
  color: var(--app-chart-green);
  border: 1px solid color-mix(in srgb, var(--app-chart-green) 40%, transparent);
  animation: fadeout 2s ease-out forwards;
}
@keyframes fadeout {
  0%,60% { opacity: 1; }
  100% { opacity: 0; pointer-events: none; }
}
.loading-pane {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--app-muted);
  font-size: 11px;
}
`;

export default function CadCncPage() {
  const [importedGCode, setImportedGCode] = useState(null);
  const [flashKey, setFlashKey] = useState(0);

  const handleSendToCnc = useCallback((gcode) => {
    setImportedGCode(gcode);
    setFlashKey(k => k + 1);
  }, []);

  return (
    <>
      <style>{CSS}</style>
      <div className="cad-cnc-workspace">
        <div className="cad-cnc-topbar">
          <div className="cad-cnc-brand">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="5" rx="1" stroke="var(--app-chart-blue)" strokeWidth="1.5" />
              <rect x="8" y="1" width="5" height="5" rx="1" fill="var(--app-chart-green)" />
              <rect x="1" y="8" width="5" height="5" rx="1" fill="var(--app-chart-blue)" opacity="0.5" />
              <rect x="8" y="8" width="5" height="5" rx="1" stroke="var(--app-chart-green)" strokeWidth="1.5" />
            </svg>
            CAD · CNC Workspace
          </div>
          <span className="cad-cnc-pipe">|</span>
          <span className="cad-cnc-badge badge-cad">CAD</span>
          <span style={{ fontSize: 9, color: "var(--app-muted)" }}>Draw</span>
          <span style={{ fontSize: 11, color: "var(--app-muted)" }}>→</span>
          <span className="cad-cnc-badge badge-cnc">CNC</span>
          <span style={{ fontSize: 9, color: "var(--app-muted)" }}>Simulate</span>
          <div className="cad-cnc-status">
            <span className={`status-dot ${importedGCode ? "" : "idle"}`} />
            {importedGCode ? "G-code loaded in CNC Sim" : "Ready — export from CAD to send"}
          </div>
        </div>

        <div className="cad-cnc-panels">
          <div className="cad-panel">
            <div className="panel-label panel-label-cad">CAD</div>
            <Suspense fallback={<div className="loading-pane">Loading CAD…</div>}>
              <CADPro onSendToCnc={handleSendToCnc} />
            </Suspense>
          </div>

          <div className="cnc-panel">
            <div className="panel-label panel-label-cnc">CNC SIM</div>
            {importedGCode && (
              <div key={flashKey} className="import-flash">
                ✓ G-code received from CAD
              </div>
            )}
            <Suspense fallback={<div className="loading-pane">Loading CNC Sim…</div>}>
              <CNCSimPro importedGCode={importedGCode} />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
