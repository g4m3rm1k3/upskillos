import { AlertCircle } from "lucide-react";
import { INTERACTION_MODEL_ITEMS } from "../../data/catalog.js";
import { useStudio } from "../../state/studioContext.js";

export default function ReferenceTab() {
  const { C } = useStudio();

  return (
    <div className="space-y-3">
      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-3 font-semibold">Start Here</div>
        <div className="grid gap-2">
          {[
            "1. Editor: load an example or write a short script.",
            "2. Run: execute the active tab and let Figure, Workspace, and Console update together.",
            "3. Figure: trust plots first when checking if a script worked.",
            "4. Workspace: inspect arrays and scalars after the run, not during every loop iteration.",
            "5. Console: test one-liners against the latest workspace state, then promote useful commands back into the script.",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-3 font-semibold">Interaction Model</div>
        <div className="grid gap-2">
          {INTERACTION_MODEL_ITEMS.map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-3 font-semibold">Supported features</div>
        <div className="grid gap-2">
          {[
            "A = [1 2; 3 4]",
            "x = A \\\\ b",
            "rref(A) / rank(A) / det(A)",
            "[L, U, P] = lu(A)",
            "null(A) / orth(A) / cond(A)",
            "A' transpose",
            "x = 0:0.1:2*pi",
            "x(1:5) indexing",
            ".*  ./  .^",
            "[V, D] = eig(A)",
            "[Q, R] = qr(A)",
            "plot / scatter / bar / stem / area",
            "hold on / clf / legend / xlim / ylim",
            "zeros / ones / eye / rand / meshgrid",
            "polyfit / polyval / diff / cumsum",
            "fft / ifft / norm / trace / diag",
            "dot / cross / logspace",
            "Fix MATLAB button for pasted ZyBooks syntax",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2 font-mono text-xs"
              style={{ borderColor: C.border, background: C.surface2 }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Classroom MATLAB workflow</div>
        <div className="grid gap-2">
          {[
            "Use Fix MATLAB after pasting ZyBooks or lecture code. It normalizes smart quotes, odd dashes, and spaced elementwise operators like X .^ 2.",
            "If OpenMAT sees symbolic-toolbox or toolbox-heavy commands, Last Run will flag them instead of pretending the script should work unchanged.",
            "Select any matrix in Workspace to inspect rank, determinant, conditioning, invertibility, and a row-reduction summary.",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Optimization and color limits</div>
        <div className="grid gap-2">
          {[
            "Gradient descent and other iterative optimization demos are scriptable today with loops, sliders, surf(...), and plot3(...).",
            "The current plotting layer is still lighter than MATLAB for colormap, colorbar, shading interp, and rich per-series styling.",
            "If you want a challenge-ready optimization demo right now, use geometry, motion, and an overlaid path before relying on advanced color semantics.",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Native plotting and data workflow</div>
        <div className="grid gap-2">
          {[
            "2D figures render inside OpenMAT and keep axis/grid state local to the session.",
            "surf(...) and mesh(...) populate the integrated 3D viewport and can open in the separate 3D grapher.",
            "Session export/import preserves scripts, tabs, controls, and workbench state as OpenMAT JSON.",
            "MATLAB-style .m files can be imported into new tabs, and active tabs can be exported back out as .m.",
            "CSV/TSV data can be imported into a generated OpenMAT script, and selected workspace tables can be exported to CSV.",
          ].map((item) => (
            <div
              key={item}
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: C.border, background: C.surface2, color: C.muted }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Benchmark credibility</div>
        <div style={{ color: C.muted }}>
          OpenMAT is strongest when it pairs a MATLAB-like script with a benchmark-backed workbench. Use the browser&apos;s <span style={{ color: C.text, fontWeight: 700 }}>Benchmarks</span> tab to open projectile, beam, machining, and vibration benches that expose solver assumptions and validation checks directly in the UI.
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">What OpenMAT Is</div>
        <div style={{ color: C.muted }}>
          OpenMAT is a MATLAB-like scripting layer implemented inside the browser on top of
          a local math engine and Open Calc&apos;s figure system. It is not raw JavaScript,
          not Python, and not full MATLAB compatibility. The user language is intentionally
          hybrid so we can keep matrix-first syntax while staying browser-native.
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Current modes</div>
        <div style={{ color: C.muted }}>
          Script Mode is the MATLAB-like workspace for editing, running, plotting, and using the console.
          Simulation Mode adds a guided layer for focused labs without leaving the same session.
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Foundation for OpenMAT Sim</div>
        <div style={{ color: C.muted }}>
          The next guided simulation workspace should sit on top of this same engine and
          session model. Script Mode stays MATLAB-like, while Simulation Mode can become
          more ANSYS-like with project trees, setup panels, solver controls, and results
          views that still feed the same workspace, figures, and console.
        </div>
      </div>

      <div
        className="rounded-2xl border p-4 text-sm leading-6"
        style={{ borderColor: C.border, background: C.surface }}
      >
        <div className="mb-2 font-semibold">Docs To Keep Updated</div>
        <div style={{ color: C.muted }}>
          Keep these in sync as features land: `docs/guides/openmat.md`, the in-app Reference tab,
          built-in `help`, and the example scripts. If a feature only exists in code, OpenMAT
          becomes harder to learn and harder to extend.
        </div>
      </div>

      <div
        className="rounded-2xl border px-4 py-3 text-sm leading-6"
        style={{
          borderColor: "rgba(178, 106, 0, 0.22)",
          background: "rgba(178, 106, 0, 0.08)",
          color: C.text,
        }}
      >
        <div className="mb-1 flex items-center gap-2 font-semibold" style={{ color: C.amber }}>
          <AlertCircle className="h-4 w-4" />
          Current limitation
        </div>
        This is already strong for matrix algebra, plotting, and classroom-style labs,
        but it is still not full MATLAB yet. The next leap is desktop workflow polish:
        multi-document tabs, richer subplot layouts, and deeper integration with the
        app&apos;s 3D and symbolic tooling.
      </div>
    </div>
  );
}
