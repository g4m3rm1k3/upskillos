import { useCallback, useMemo, useState } from "react";
import { VideoPlayerContext } from "./videoPlayerContext.js";

// Only what other pages need to know or change. Everything else about the player is in
// src/components/video-player/, which loads when the player is first opened.
export function VideoPlayerProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  // "<chapter>/<slug>", as in the lesson's address, or null away from lessons.
  const [lessonKey, setLessonKey] = useState(null);
  // The video the learner picked, with the lesson they picked it in. In another lesson it no longer
  // counts and the player goes back to that lesson's own first video.
  const [choice, setChoice] = useState(null);

  const openPlayer = useCallback(() => {
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const closePlayer = useCallback(() => {
    setIsOpen(false);
    setChoice(null);
  }, []);

  const toggleMinimize = useCallback(() => setIsMinimized((minimized) => !minimized), []);

  const chooseVideo = useCallback((video) => setChoice({ lessonKey, video }), [lessonKey]);

  const value = useMemo(() => ({
    isOpen,
    isMinimized,
    lessonKey,
    chosenVideo: choice?.lessonKey === lessonKey ? choice?.video ?? null : null,
    openPlayer,
    closePlayer,
    toggleMinimize,
    chooseVideo,
    setLessonKey,
  }), [isOpen, isMinimized, lessonKey, choice, openPlayer, closePlayer, toggleMinimize, chooseVideo]);

  return <VideoPlayerContext.Provider value={value}>{children}</VideoPlayerContext.Provider>;
}
