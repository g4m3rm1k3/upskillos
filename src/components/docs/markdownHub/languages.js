// Code languages in docs: file extensions, Monaco and Prism names, and which
// fences are maths.

export const LANG_EXT = {
  javascript: "js",
  js: "js",
  python: "py",
  py: "py",
  typescript: "ts",
  ts: "ts",
  css: "css",
  html: "html",
  markup: "html",
  bash: "sh",
  shell: "sh",
  sh: "sh",
  zsh: "sh",
  json: "json",
  text: "txt",
  sql: "sql",
  sqlite: "sql",
  lua: "lua",
  ruby: "rb",
  rb: "rb",
  c: "c",
  cpp: "cpp",
  "c++": "cpp",
  brainfuck: "bf",
  bf: "bf",
};

export const MONACO_LANG = {
  py: "python",
  js: "javascript",
  ts: "typescript",
  sh: "shell",
  zsh: "shell",
  xml: "html",
  markup: "html",
  bash: "shell",
  rb: "ruby",
  sqlite: "sql",
  "c++": "cpp",
  bf: "brainfuck",
  brainfuck: "brainfuck",
  jsx: "javascript",
  tsx: "typescript",
  "c#": "csharp",
  ps1: "powershell",
  m: "matlab",
};

export const WORKSPACE_LANG = {
  // ── Runnable in the workspace terminal ────────────────────────────────────
  python: "python",       py: "python",
  javascript: "javascript", js: "javascript",
  typescript: "typescript", ts: "typescript",
  html: "html",
  shell: "shell",         bash: "shell",      sh: "shell",    zsh: "shell",
  sql: "sql",             sqlite: "sql",
  json: "json",
  lua: "lua",
  ruby: "ruby",           rb: "ruby",
  c: "c",
  cpp: "cpp",             "c++": "cpp",
  brainfuck: "brainfuck", bf: "brainfuck",
  scheme: "scheme",       scm: "scheme",
  matlab: "openmat",      openmat: "openmat",
  // ── View/edit only (no browser runtime) ───────────────────────────────────
  css: "css",
  java: "java",
  kotlin: "kotlin",
  rust: "rust",           rs: "rust",
  go: "go",
  swift: "swift",
  csharp: "csharp",       "c#": "csharp",
  php: "php",
  r: "r",
  markdown: "markdown",   md: "markdown",
  yaml: "yaml",           yml: "yaml",
  xml: "xml",
  plaintext: "plaintext",
};

export const CODELENS_LANG_MAP = {
  javascript: "js",
  js: "js",
  typescript: "ts",
  ts: "ts",
  python: "py",
  py: "py",
  go: "go",
};

// Fenced ```latex / ```math blocks are meant as display equations, not code
// — render them through KaTeX directly so they get the same .katex-display
// "math well" box as inline $$...$$, instead of showing as a code editor.
export const MATH_FENCE_LANGS = new Set(["latex", "math", "tex"]);

// A tiny map from common aliases to Prism's grammar names
export const PRISM_LANG_ALIAS = {
  js: 'javascript', ts: 'typescript', py: 'python',
  sh: 'bash', zsh: 'bash', shell: 'bash',
  cs: 'csharp', 'c++': 'cpp', htm: 'markup', html: 'markup', xml: 'markup',
  rb: 'ruby', lua: 'lua', go: 'go', rs: 'rust',
};
