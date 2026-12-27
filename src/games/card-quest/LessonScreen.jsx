// One lesson, card by card, with its questions.
import { useState } from "react";
import { LESSONS, TOPICS } from './lessons/topics.jsx'
import { Badge, FormulaBox, ProgressBar, TeacherBubble } from './pieces.jsx'

export function LessonScreen({ topicId, lessonIndex, onComplete, onBack }) {
  const lessons = LESSONS[topicId];
  const lesson = lessons[lessonIndex];
  const topic = TOPICS.find((t) => t.id === topicId);
  const [phase, setPhase] = useState("read");
  const [chosen, setChosen] = useState(null);
  const submit = (idx) => {
    setChosen(idx);
    setPhase("result");
  };
  const correct = chosen === lesson.answer;
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        padding: "1.5rem",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <button
            onClick={onBack}
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              cursor: "pointer",
              fontSize: 20,
              padding: 0,
            }}
          >
            ←
          </button>
          <div style={{ flex: 1 }}>
            <p
              style={{
                margin: "0 0 3px",
                color: topic.color,
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1,
              }}
            >
              {topic.name}
            </p>
            <ProgressBar
              value={lessonIndex + 1}
              max={lessons.length}
              color={topic.color}
            />
          </div>
          <Badge color={topic.color}>
            Lesson {lessonIndex + 1}/{lessons.length}
          </Badge>
        </div>
        <h2 style={{ color: "#f8fafc", fontSize: 20, margin: "0 0 14px" }}>
          {lesson.title}
        </h2>
        <div
          style={{
            display: "flex",
            gap: 12,
            marginBottom: 16,
            alignItems: "flex-end",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: "#1e293b",
              border: `2px solid ${topic.color}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            🎓
          </div>
          <TeacherBubble text={lesson.intro} />
        </div>
        <FormulaBox text={lesson.formula} />
        {(phase === "question" || phase === "result") && (
          <div style={{ marginTop: 18 }}>
            <p
              style={{
                color: "#e2e8f0",
                fontWeight: 600,
                fontSize: 14,
                marginBottom: 10,
              }}
            >
              {lesson.question}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {lesson.choices.map((ch, i) => {
                let bg = "#1e293b",
                  border = "1.5px solid #334155",
                  color = "#e2e8f0";
                if (phase === "result") {
                  if (i === lesson.answer) {
                    bg = "#052e16";
                    border = "1.5px solid #4ade80";
                    color = "#4ade80";
                  } else if (i === chosen && chosen !== lesson.answer) {
                    bg = "#2d1515";
                    border = "1.5px solid #ef4444";
                    color = "#ef4444";
                  }
                }
                return (
                  <button
                    key={i}
                    onClick={phase === "question" ? () => submit(i) : null}
                    style={{
                      background: bg,
                      border,
                      borderRadius: 8,
                      padding: "11px 14px",
                      textAlign: "left",
                      color,
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: phase === "question" ? "pointer" : "default",
                    }}
                  >
                    <span style={{ color: "#64748b", marginRight: 8 }}>
                      {String.fromCharCode(65 + i)}.
                    </span>
                    {ch}
                  </button>
                );
              })}
            </div>
            {phase === "result" && (
              <div
                style={{
                  marginTop: 14,
                  background: correct ? "#052e16" : "#2d1515",
                  borderRadius: 10,
                  padding: "13px 14px",
                  border: `1.5px solid ${correct ? "#4ade80" : "#ef4444"}`,
                }}
              >
                <p
                  style={{
                    margin: "0 0 5px",
                    color: correct ? "#4ade80" : "#ef4444",
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {correct ? "✓ Correct! +20 XP" : "✗ Not quite — here's why:"}
                </p>
                <p
                  style={{
                    margin: 0,
                    color: "#cbd5e1",
                    fontSize: 13,
                    lineHeight: 1.6,
                  }}
                >
                  {lesson.explain}
                </p>
                <button
                  onClick={onComplete}
                  style={{
                    marginTop: 10,
                    background: topic.color,
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "9px 18px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {lessonIndex < lessons.length - 1
                    ? "Next Lesson →"
                    : "Start Practice →"}
                </button>
              </div>
            )}
          </div>
        )}
        {phase === "read" && (
          <button
            onClick={() => setPhase("question")}
            style={{
              marginTop: 18,
              background: topic.color,
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "12px 26px",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Ready for the Question →
          </button>
        )}
      </div>
    </div>
  );
}
