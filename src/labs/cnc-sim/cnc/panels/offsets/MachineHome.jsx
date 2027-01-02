import { useSim } from "../../state/simContext.js";
import { AxisRow } from "../readouts.jsx";

export default function MachineHome() {
  const { mach, ms, setMs } = useSim();

  return (
    <>
    <div className="sec">Machine Home</div>
    {mach.axes.map((ax) => (
      <AxisRow key={ax} axis={ax} gap={3}>
        <input
          type="number"
          step={0.001}
          value={ms.home[ax] || 0}
          onChange={(e) =>
            setMs((m) => ({
              ...m,
              home: {
                ...m.home,
                [ax]: parseFloat(e.target.value) || 0,
              },
            }))
          }
        />
      </AxisRow>
    ))}
    <button
      className="btn btn-gr full"
      style={{ marginTop: 4 }}
      onClick={() =>
        setMs((m) => ({ ...m, pos: { ...m.pos, ...m.home } }))
      }
    >
      Go to Home
    </button>
    </>
  );
}
