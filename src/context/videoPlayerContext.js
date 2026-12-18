import { createContext } from "react";

export const VideoPlayerContext = createContext({
  isOpen: false,
  isMinimized: false,
  lessonKey: null,
  chosenVideo: null,
  openPlayer: () => {},
  closePlayer: () => {},
  toggleMinimize: () => {},
  chooseVideo: () => {},
  setLessonKey: () => {},
});
