import { C } from "../../sim/palette.js";
import { useSim } from "../../state/simContext.js";

export default function ProjectIssues() {
  const { alarms, validationIssues } = useSim();

  return (
    <>
    <div className="sec">Validation</div>
    {alarms.map((alarm, idx) => {
      const isError = alarm.startsWith("ERROR:");
      return (
        <div
          key={`engine-${idx}`}
          className="alarm-i"
          style={{
            background: isError ? C.redBg : C.amberBg,
            color: isError ? C.red2 : C.amber2,
            borderColor: isError ? `${C.red}25` : `${C.amber}25`,
          }}
        >
          {alarm}
        </div>
      );
    })}
    {validationIssues.length === 0 && (
      <div style={{ fontSize: 9, color: C.green2 }}>
        No structural project issues detected.
      </div>
    )}
    {validationIssues.map((issue, idx) => (
      <div
        key={idx}
        className="alarm-i"
        style={{
          background: issue.level === "error" ? C.redBg : C.amberBg,
          color: issue.level === "error" ? C.red2 : C.amber2,
          borderColor:
            issue.level === "error" ? `${C.red}25` : `${C.amber}25`,
        }}
      >
        {issue.level.toUpperCase()}: {issue.text}
      </div>
    ))}
    </>
  );
}
