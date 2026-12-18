import { Suspense, lazy } from "react";
import LoadingSpinner from "../../components/ui/LoadingSpinner.jsx";

const PhysicsLab = lazy(() => import("./PhysicsLab.jsx"));

export default function PhysicsPage({ onClose }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "var(--app-bg)",
        color: "var(--app-text)",
        fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
        fontSize: "13px",
        lineHeight: "1.5",
      }}
    >
      <Suspense
        fallback={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <LoadingSpinner size="lg" />
          </div>
        }
      >
        <PhysicsLab onClose={onClose} />
      </Suspense>
    </div>
  );
}
