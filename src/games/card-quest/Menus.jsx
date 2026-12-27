// The home screen and the list of topics.
import { LESSONS, TOPICS } from './lessons/topics.jsx'
import { Badge } from './pieces.jsx'

export function HomeScreen({ onStart, scores }) {
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        fontFamily: "Georgia,serif",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 560 }}>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🎲</div>
        <h1
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: "#f8fafc",
            margin: "0 0 6px",
            letterSpacing: -1,
          }}
        >
          STEM Quest
        </h1>
        <p
          style={{
            color: "#94a3b8",
            fontSize: 15,
            margin: "0 0 26px",
            lineHeight: 1.5,
          }}
        >
          Master mathematics through dice, cards & gameplay — with Professor
          Nova as your guide
        </p>
        {total > 0 && (
          <div
            style={{
              background: "#1e293b",
              borderRadius: 12,
              padding: "10px 20px",
              marginBottom: 18,
              display: "inline-block",
            }}
          >
            <span style={{ color: "#94a3b8", fontSize: 13 }}>Total XP: </span>
            <span style={{ color: "#fbbf24", fontSize: 20, fontWeight: 700 }}>
              {total}
            </span>
          </div>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            marginBottom: 24,
          }}
        >
          {TOPICS.map((t) => (
            <div
              key={t.id}
              style={{
                background: "#1e293b",
                borderRadius: 10,
                padding: "9px 12px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                border: `1px solid ${scores[t.id] > 0 ? "#4ade80" : "#334155"}`,
              }}
            >
              <span style={{ fontSize: 16, color: t.color }}>{t.icon}</span>
              <div>
                <p
                  style={{
                    margin: 0,
                    color: "#f1f5f9",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {t.name}
                </p>
                {scores[t.id] > 0 && (
                  <p style={{ margin: 0, color: "#4ade80", fontSize: 10 }}>
                    +{scores[t.id]} XP
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={onStart}
          style={{
            background: "#6366f1",
            color: "#fff",
            border: "none",
            borderRadius: 10,
            padding: "13px 36px",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {total > 0 ? "Continue Quest →" : "Begin Learning →"}
        </button>
      </div>
    </div>
  );
}

export function TopicSelectScreen({ onSelect, scores }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        padding: "1.5rem",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      <h2
        style={{
          color: "#f8fafc",
          textAlign: "center",
          fontSize: 22,
          marginBottom: 4,
        }}
      >
        Choose Your Topic
      </h2>
      <p
        style={{
          color: "#64748b",
          textAlign: "center",
          fontSize: 13,
          marginBottom: 22,
        }}
      >
        Complete lessons → unlock practice → earn XP
      </p>
      <div
        style={{
          maxWidth: 560,
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: 9,
        }}
      >
        {TOPICS.map((t, i) => {
          const locked = i > 0 && !scores[TOPICS[i - 1].id];
          return (
            <div
              key={t.id}
              onClick={locked ? null : () => onSelect(t.id)}
              style={{
                background: locked ? "#161f30" : "#1e293b",
                borderRadius: 12,
                padding: "13px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                border: `1.5px solid ${scores[t.id] > 0 ? "#4ade80" : locked ? "#1e293b" : "#334155"}`,
                cursor: locked ? "default" : "pointer",
                opacity: locked ? 0.5 : 1,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 9,
                  background: t.color + "22",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  color: t.color,
                  flexShrink: 0,
                }}
              >
                {t.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <p
                    style={{
                      margin: 0,
                      color: "#f1f5f9",
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    {t.name}
                  </p>
                  {locked && <Badge color="#64748b">Locked</Badge>}
                  {scores[t.id] > 0 && (
                    <Badge color="#4ade80">+{scores[t.id]} XP</Badge>
                  )}
                </div>
                <p style={{ margin: 0, color: "#64748b", fontSize: 11 }}>
                  Level {t.level} · {LESSONS[t.id].length} lessons
                </p>
              </div>
              {!locked && (
                <span style={{ color: "#6366f1", fontSize: 16 }}>→</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
