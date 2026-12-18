// The progress key ("<course>::<lesson id>") of the lesson around a component, so that something
// deep in it, like a notebook, can save what the learner did. Empty outside a lesson.
import { createContext } from 'react'

export const LessonKeyContext = createContext('')
