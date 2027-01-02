import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";
import { Readout } from "../readouts.jsx";

export default function SetupTab() {
  const { blocks, exportSetup, fixtures, geoms, importSetup, mach, tools } = useSim();

  return (
    <div className="pscroll">
      <div className="sec">Save / Export Setup</div>
      <div
        style={{
          fontSize: 10,
          color: C.txt3,
          lineHeight: 1.7,
          marginBottom: 8,
        }}
      >
        Exports: program, tools, WCS, stock, fixtures, geometry,
        machine config, saved programs.
      </div>
      <button
        className="btn btn-gr full lg"
        onClick={exportSetup}
        style={{ marginBottom: 6 }}
      >
        ↓ Export .cncsetup
      </button>
      <div className="div" />
      <div className="sec">Load Setup</div>
      <div
        className="filedrop"
        onClick={() => document.getElementById("supload").click()}
      >
        ↑ Drop or click to load .cncsetup
        <input
          type="file"
          id="supload"
          accept=".cncsetup,.json"
          style={{ display: "none" }}
          onChange={(e) => {
            importSetup(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </div>
      <div className="div" />
      <div className="sec">STL / Model Import</div>
      <div
        className="filedrop"
        onClick={() => document.getElementById("stlup").click()}
      >
        ↑ Import STL / DXF / STEP
        <br />
        <span style={{ fontSize: 8, color: C.txt3 }}>
          (Future: edge detection for toolpath generation)
        </span>
        <input
          type="file"
          id="stlup"
          accept=".stl,.dxf,.step,.stp"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files[0];
            if (!f) return;
            alert(
              `Loaded: ${f.name} (${(f.size / 1024).toFixed(1)}KB)\n\nSTL edge extraction coming in next module.`,
            );
            e.target.value = "";
          }}
        />
      </div>
      <div className="div" />
      <div className="sec">Summary</div>
      <Readout label="Machine">{mach.label || "Custom"}</Readout>
      <Readout label="Class">{mach.class}</Readout>
      <Readout label="Axes">{mach.axes?.join(" ")}</Readout>
      <Readout label="Bed type">{mach.bedType}</Readout>
      <Readout label="Live tools">{mach.liveTools ? "YES" : "no"}</Readout>
      <Readout label="Sub-spindle">{mach.subSpindle ? "YES" : "no"}</Readout>
      <Readout label="Blocks">{blocks.length}</Readout>
      <Readout label="Tools">{Object.keys(tools).length}</Readout>
      <Readout label="Geometry">{geoms.length} objects</Readout>
      <Readout label="Fixtures">{fixtures.length}</Readout>
    </div>
  );
}
