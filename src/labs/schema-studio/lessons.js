// The Database Design Lab's sprints that teach each section of the design document. Schema Studio is the
// home: writing a section, "Learn this" opens the sprint beside the document (a window of its own), and the
// sprint's "Back to your document" brings you back to the same section. Titles are checked against the lab's
// own sprints (lessons.test.js), so a renamed sprint can't leave a stale link here.

export const SECTION_LESSONS = {
  '0.2': [{ sprint: 8, title: 'Who Is It For?' }],
  '1.1': [{ sprint: 8, title: 'Who Is It For?' }],
  '1.2': [{ sprint: 9, title: 'Requirements You Can Check' }, { sprint: 10, title: 'Who May Do What' }],
  '1.3': [{ sprint: 11, title: 'The Data Map' }, { sprint: 12, title: 'Rules the Data Obeys' }],
  '1.4': [{ sprint: 13, title: 'What It Must Answer' }],
  '2.1': [{ sprint: 14, title: 'From Nouns to Tables' }],
  '2.2': [{ sprint: 1, title: 'The Messy Customer Sheet' }, { sprint: 14, title: 'From Nouns to Tables' }],
  '3.1': [{ sprint: 2, title: 'Orders & Ghost Customers' }, { sprint: 3, title: 'Breaking the Comma Cell' }],
  '3.2': [{ sprint: 1, title: 'The Messy Customer Sheet' }, { sprint: 2, title: 'Orders & Ghost Customers' }],
  '3.3': [{ sprint: 2, title: 'Orders & Ghost Customers' }, { sprint: 3, title: 'Breaking the Comma Cell' }],
  '3.4': [{ sprint: 1, title: 'The Messy Customer Sheet' }, { sprint: 6, title: 'Hardening for Launch' }],
  '3.5': [{ sprint: 4, title: 'The Price-Change Incident' }, { sprint: 15, title: 'Dependency Diagrams' }],
  '4.1': [{ sprint: 16, title: 'Decisions and Proof' }],
  '4.2': [{ sprint: 16, title: 'Decisions and Proof' }, { sprint: 13, title: 'What It Must Answer' }],
}

/** The query that opens a sprint from a section, so the sprint can send you back to it. */
export const lessonLink = (sprint, sec) => `?sprint=${sprint}&from=schema-studio&sec=${encodeURIComponent(sec)}`

/** The query that opens Schema Studio's document at a section. */
export const documentLink = sec => `?view=docs&sec=${encodeURIComponent(sec)}`
