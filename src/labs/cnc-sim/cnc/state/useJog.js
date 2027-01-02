import { useCallback, useEffect, useState } from "react";

// Moving the machine by hand, and the keyboard shortcuts.
export function useJog(run, playback, sketch, viewport) {
  const { setMs } = run;
  const { resetProg, step, toggleCycle } = playback;
  const { cancelSketch, setDrawTool } = sketch;
  const { draw } = viewport;

  const [jogAxis, setJogAxis] = useState("X");
  const [jogStep, setJogStep] = useState(0.001);

  const jog = useCallback(
    (dir) => {
      const d = dir * jogStep;
      setMs((m) => ({
        ...m,
        pos: { ...m.pos, [jogAxis]: (m.pos[jogAxis] || 0) + d },
      }));
      draw();
    },
    [jogAxis, jogStep, draw],
  );

  useEffect(() => {
    const h = (e) => {
      if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT")
        return;
      if (e.code === "Space") {
        e.preventDefault();
        toggleCycle();
      } else if (e.code === "KeyS") step();
      else if (e.code === "KeyR") resetProg();
      else if (e.code === "Escape") {
        cancelSketch();
        setDrawTool("select");
      } else if (e.code === "ArrowRight") jog(+1);
      else if (e.code === "ArrowLeft") jog(-1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [toggleCycle, step, resetProg, jog, cancelSketch]);

  return { jogAxis, setJogAxis, jogStep, setJogStep, jog };
}
