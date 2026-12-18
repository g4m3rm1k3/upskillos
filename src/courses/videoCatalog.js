// Each course can have a videos.json: the tutorials the video player offers with its lessons.
// Together they are 760 KB, so a list is fetched only when the player needs it.

const VIDEO_LISTS = import.meta.glob('./*/videos.json', { import: 'default' })

/** Courses that have a list, without loading any of them. */
export const COURSES_WITH_VIDEOS = Object.keys(VIDEO_LISTS).map(path => path.split('/')[1])

/**
 * @param {string} courseId
 * @returns {Promise<import('../components/video-player/lessonVideos').Video[]>}
 */
export async function loadCourseVideos(courseId) {
  return (await VIDEO_LISTS[`./${courseId}/videos.json`]?.()) ?? []
}

export async function loadAllVideos() {
  return (await Promise.all(COURSES_WITH_VIDEOS.map(loadCourseVideos))).flat()
}
