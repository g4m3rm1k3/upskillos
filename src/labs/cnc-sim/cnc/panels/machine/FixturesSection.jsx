import { useSim } from "../../state/simContext.js";
import FixtureCard from "./FixtureCard.jsx";

export default function FixturesSection() {
  const { fixtures, selectedFixtureId, setFixtures } = useSim();

  return (
    <>
    <div className="sec">Fixtures</div>
    <button
      className="btn btn-gr full"
      onClick={() =>
        setFixtures((p) => [
          ...p,
          {
            id: Date.now(),
            name: `Fix ${p.length + 1}`,
            format: null,
            buffer: null,
            position: [120, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            // legacy box dims kept for placeholder rendering
            x: 120,
            y: 0,
            z: 0,
            w: 60,
            h: 50,
            d: 25,
          },
        ])
      }
    >
      + Add Fixture
    </button>
    {fixtures.map((f, fi) => {
      const pos = f.position ?? [f.x ?? 0, f.y ?? 0, f.z ?? 0];
      const rot = f.rotation ?? [0, 0, 0];
      const isSelected = selectedFixtureId === f.id;
      return <FixtureCard key={f.id} isSelected={isSelected} f={f} fi={fi} pos={pos} rot={rot} />;
    })}
    </>
  );
}
