import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function FixtureCard({ isSelected, f, fi, pos, rot }) {
  const { selectedFixtureId, setFixtures, setSelectedFixtureId, setStock } = useSim();

  return (
    <div
      style={{
        background: isSelected ? C.greenBg : C.bg,
        border: `1px solid ${isSelected ? C.green : C.bd}`,
        borderRadius: 4,
        padding: "6px 8px",
        marginTop: 4,
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 4,
        }}
      >
        <span style={{ fontWeight: 600, fontSize: 10 }}>
          {f.name}
        </span>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            className={`btn${isSelected ? " btn-gr" : ""}`}
            style={{ fontSize: 8, padding: "1px 6px" }}
            onClick={() =>
              setSelectedFixtureId((id) =>
                id === f.id ? null : f.id,
              )
            }
          >
            {isSelected ? "✓ Sel" : "Select"}
          </button>
          <button
            className="btn btn-rd"
            style={{ fontSize: 8, padding: "1px 5px" }}
            onClick={() => {
              if (selectedFixtureId === f.id)
                setSelectedFixtureId(null);
              setFixtures((p) =>
                p.filter((_, i) => i !== fi),
              );
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Model upload */}
      <label
        className="btn btn-gr full"
        style={{
          cursor: "pointer",
          marginBottom: 4,
          fontSize: 9,
        }}
      >
        {f.buffer
          ? `✓ ${f.format?.toUpperCase()} loaded`
          : "Upload model (.stl .obj .fbx .glb .gltf .dae .ply)"}
        <input
          type="file"
          accept=".stl,.obj,.fbx,.glb,.gltf,.dae,.ply"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files[0];
            if (!file) return;
            const ext = file.name
              .split(".")
              .pop()
              .toLowerCase();
            file
              .arrayBuffer()
              .then((buf) =>
                setFixtures((p) =>
                  p.map((x) =>
                    x.id === f.id
                      ? { ...x, format: ext, buffer: buf }
                      : x,
                  ),
                ),
              );
          }}
        />
      </label>

      {/* Position */}
      <div className="frow">
        {["X", "Y", "Z"].map((k, ki) => (
          <div key={k} className="field">
            <div className="lbl">{k}</div>
            <input
              type="number"
              value={+(pos[ki] ?? 0).toFixed(3)}
              step={0.1}
              onChange={(e) =>
                setFixtures((p) =>
                  p.map((x) => {
                    if (x.id !== f.id) return x;
                    const newPos = [
                      ...(x.position ?? [
                        x.x ?? 0,
                        x.y ?? 0,
                        x.z ?? 0,
                      ]),
                    ];
                    newPos[ki] = +e.target.value;
                    return { ...x, position: newPos };
                  }),
                )
              }
            />
          </div>
        ))}
      </div>

      {/* Rotation (degrees) */}
      <div className="frow">
        {["Rx", "Ry", "Rz"].map((k, ki) => (
          <div key={k} className="field">
            <div className="lbl">{k}</div>
            <input
              type="number"
              value={
                +(((rot[ki] ?? 0) * 180) / Math.PI).toFixed(1)
              }
              step={1}
              onChange={(e) =>
                setFixtures((p) =>
                  p.map((x) => {
                    if (x.id !== f.id) return x;
                    const newRot = [
                      ...(x.rotation ?? [0, 0, 0]),
                    ];
                    newRot[ki] =
                      (+e.target.value * Math.PI) / 180;
                    return { ...x, rotation: newRot };
                  }),
                )
              }
            />
          </div>
        ))}
      </div>

      {/* Box dims (shown when no model loaded) */}
      {!f.buffer && (
        <div className="frow">
          {["w", "h", "d"].map((k) => (
            <div key={k} className="field">
              <div className="lbl">{k.toUpperCase()}</div>
              <input
                type="number"
                value={f[k]}
                onChange={(e) =>
                  setFixtures((p) =>
                    p.map((x) =>
                      x.id === f.id
                        ? { ...x, [k]: +e.target.value }
                        : x,
                    ),
                  )
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Snap stock on top of fixture */}
      <button
        className="btn btn-gr full"
        style={{ marginTop: 4, fontSize: 9 }}
        onClick={() => {
          const fzTop =
            (f.position?.[2] ?? f.z ?? 0) + (f.d ?? 25);
          setStock((s) => ({ ...s, z: fzTop }));
        }}
      >
        Snap Stock on Top
      </button>
    </div>
  );
}
