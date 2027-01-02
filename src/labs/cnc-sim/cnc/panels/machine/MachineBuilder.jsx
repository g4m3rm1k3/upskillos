import { BED_TYPES, TURRET_TYPES } from "../../sim/machinePresets.js";
import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

// Building a machine of your own.
export default function MachineBuilder() {
  const { applyCustomMach, customMach, setCustomMach } = useSim();

  return (
    <>
    <div className="sec">Machine Config Builder</div>
    <div className="mcfg-row">
      <span className="mcfg-lbl">Class</span>
      <select
        value={customMach.class || "lathe"}
        onChange={(e) =>
          setCustomMach((m) => ({ ...m, class: e.target.value }))
        }
        style={{ width: 110 }}
      >
        <option value="mill">Mill</option>
        <option value="lathe">Lathe</option>
        <option value="millturn">Mill-Turn</option>
        <option value="swiss">Swiss</option>
      </select>
    </div>
    <div className="mcfg-row">
      <span className="mcfg-lbl">Bed Type</span>
      <select
        value={customMach.bedType || "slant"}
        onChange={(e) =>
          setCustomMach((m) => ({
            ...m,
            bedType: e.target.value,
          }))
        }
        style={{ width: 110 }}
      >
        {Object.entries(BED_TYPES).map(([k, v]) => (
          <option key={k} value={k}>
            {v.label}
          </option>
        ))}
      </select>
    </div>
    <div className="mcfg-row">
      <span className="mcfg-lbl">Turret</span>
      <select
        value={customMach.turret || "disc"}
        onChange={(e) =>
          setCustomMach((m) => ({ ...m, turret: e.target.value }))
        }
        style={{ width: 110 }}
      >
        {Object.entries(TURRET_TYPES).map(([k, v]) => (
          <option key={k} value={k}>
            {v.label} ({v.cap})
          </option>
        ))}
      </select>
    </div>
    {[
      "yAxis",
      "bAxis",
      "cAxis",
      "liveTools",
      "subSpindle",
      "turret2",
    ].map((opt) => (
      <div className="mcfg-row" key={opt}>
        <span className="mcfg-lbl">
          {
            {
              yAxis: "Y Axis",
              bAxis: "B Axis",
              cAxis: "C Axis / Spindle",
              liveTools: "Live Tooling",
              subSpindle: "Sub-Spindle",
              turret2: "2nd Turret",
            }[opt]
          }
        </span>
        <div className="toggle">
          <input
            type="checkbox"
            checked={!!customMach[opt]}
            onChange={(e) =>
              setCustomMach((m) => ({
                ...m,
                [opt]: e.target.checked,
              }))
            }
          />
          <span
            style={{
              fontSize: 9,
              color: customMach[opt] ? C.green2 : C.txt3,
            }}
          >
            {customMach[opt] ? "ON" : "OFF"}
          </span>
        </div>
      </div>
    ))}
    <div className="frow" style={{ marginTop: 6 }}>
      <div className="field">
        <div className="lbl">Max RPM</div>
        <input
          type="number"
          value={customMach.maxSpindleRPM || 3000}
          onChange={(e) =>
            setCustomMach((m) => ({
              ...m,
              maxSpindleRPM: +e.target.value,
            }))
          }
        />
      </div>
      <div className="field">
        <div className="lbl">kW</div>
        <input
          type="number"
          value={customMach.spindleKW || 15}
          onChange={(e) =>
            setCustomMach((m) => ({
              ...m,
              spindleKW: +e.target.value,
            }))
          }
        />
      </div>
    </div>
    <div className="field">
      <div className="lbl">Label</div>
      <input
        type="text"
        value={customMach.label || ""}
        onChange={(e) =>
          setCustomMach((m) => ({ ...m, label: e.target.value }))
        }
      />
    </div>
    <button
      className="btn btn-gr full lg"
      onClick={applyCustomMach}
      style={{ marginTop: 6 }}
    >
      ✓ Apply Custom Config
    </button>
    </>
  );
}
