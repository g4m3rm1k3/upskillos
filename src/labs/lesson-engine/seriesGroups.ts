// How the course list groups Lesson Engine's courses. Every course in series.ts belongs to exactly
// one group (seriesGroups.test.ts checks); a new course must be added here.
export interface SeriesGroup { id: string; label: string; blurb: string; series: string[] }

export const SERIES_GROUPS: SeriesGroup[] = [
  {
    id: 'web',
    label: 'Web front end',
    blurb: 'HTML, CSS and JavaScript in the browser, then TypeScript and frameworks.',
    series: [
      'html-dom', 'css-fundamentals', 'css-selectors', 'css-box-model', 'css-layout', 'css-flexbox', 'css-grid',
      'css-responsive', 'css-visual-design', 'css-animation', 'css-professional',
      'javascript-fundamentals', 'typescript-fundamentals', 'browser-apis', 'react-fundamentals', 'vue-fundamentals',
      'frontend-engineering',
    ],
  },
  {
    id: 'languages',
    label: 'Programming languages',
    blurb: 'Learn a language from its first line to its idioms.',
    series: [
      'python-fundamentals', 'dsa-python', 'cpp-fundamentals', 'csharp-fundamentals', 'wpf-mastery',
      'java-fundamentals', 'java-architecture', 'kotlin-fundamentals', 'rust-fundamentals', 'go-fundamentals',
    ],
  },
  {
    id: 'data',
    label: 'Data and back end',
    blurb: 'Databases, servers, APIs and code that waits.',
    series: ['sql-fundamentals', 'database-design', 'backend-fundamentals', 'rest-apis', 'async-programming'],
  },
  {
    id: 'practice',
    label: 'Engineering practice',
    blurb: 'Version control, design, testing, debugging and shipping.',
    series: [
      'git-version-control', 'git-advanced', 'contributor-series', 'cs-foundations', 'software-construction',
      'clean-code', 'functional-programming', 'oop-design', 'design-patterns', 'testing-fundamentals',
      'debugging-fundamentals', 'performance-engineering', 'web-security', 'devops-concepts',
      'software-architecture', 'professional-engineering',
    ],
  },
]
