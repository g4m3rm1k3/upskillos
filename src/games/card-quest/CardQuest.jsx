import { useState } from "react";
import { ComboPractice } from './ComboPractice.jsx'
import { DicePractice } from './DicePractice.jsx'
import { LessonScreen } from './LessonScreen.jsx'
import { LinearAlgebraPractice } from './LinearAlgebraPractice.jsx'
import { HomeScreen, TopicSelectScreen } from './Menus.jsx'
import { StatsPractice } from './StatsPractice.jsx'
import { LESSONS } from './lessons/topics.jsx'

export default function STEMQuest() {
  const [screen, setScreen] = useState("home");
  const [topicId, setTopicId] = useState(null);
  const [lessonIdx, setLessonIdx] = useState(0);
  const [scores, setScores] = useState({});
  const addScore = (tid, pts) =>
    setScores((s) => ({ ...s, [tid]: (s[tid] || 0) + pts }));
  const handleLessonComplete = () => {
    const lessons = LESSONS[topicId];
    addScore(topicId, 20);
    if (lessonIdx < lessons.length - 1) {
      setLessonIdx((i) => i + 1);
    } else {
      setScreen("practice");
    }
  };
  const handleTopicSelect = (tid) => {
    setTopicId(tid);
    setLessonIdx(0);
    setScreen("lesson");
  };
  const handlePracticeScore = (pts) => {
    if (pts > 0) addScore(topicId, pts);
    setScreen("topics");
  };
  const renderPractice = () => {
    if (
      ["probability", "counting", "expected_value", "bayes"].includes(topicId)
    )
      return (
        <DicePractice
          onBack={() => setScreen("topics")}
          onScore={handlePracticeScore}
        />
      );
    if (["combinations", "permutations"].includes(topicId))
      return (
        <ComboPractice
          topicId={topicId}
          onBack={() => setScreen("topics")}
          onScore={handlePracticeScore}
        />
      );
    if (topicId === "statistics")
      return (
        <StatsPractice
          onBack={() => setScreen("topics")}
          onScore={handlePracticeScore}
        />
      );
    if (topicId === "linear_algebra")
      return (
        <LinearAlgebraPractice
          onBack={() => setScreen("topics")}
          onScore={handlePracticeScore}
        />
      );
    return null;
  };
  if (screen === "home")
    return <HomeScreen onStart={() => setScreen("topics")} scores={scores} />;
  if (screen === "topics")
    return <TopicSelectScreen onSelect={handleTopicSelect} scores={scores} />;
  if (screen === "lesson" && topicId)
    return (
      <LessonScreen
        key={`${topicId}-${lessonIdx}`}
        topicId={topicId}
        lessonIndex={lessonIdx}
        onComplete={handleLessonComplete}
        onBack={() => setScreen("topics")}
      />
    );
  if (screen === "practice" && topicId) return renderPractice();
  return null;
}
