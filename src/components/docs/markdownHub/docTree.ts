// The docs tree: every Markdown file under src/docs, arranged as folders and
// files, plus the path helpers the Studio uses to name, find and link docs.

export type FileNode = { type: "file"; name: string; path: string };
export type DirNode = { type: "dir"; name: string; children: TreeNode[]; open: boolean };
export type TreeNode = FileNode | DirNode;

// Exported for ConceptWindowProvider.jsx, which needs to resolve and render
// the same concept .md files this file's own inline embeds do — see the
// comment on findConceptDocPath below for why lookup is filename-based.
export const DOCS_MODULES = import.meta.glob("/src/docs/**/*.md", {
  query: "?raw",
  import: "default",
});

export const PREFIX = "/src/docs/";

export function sortTree(nodes: TreeNode[]): TreeNode[] {
  nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
  nodes.forEach((node) => {
    if (node.type === "dir") sortTree(node.children);
  });
  return nodes;
}

export function buildTree(modulePaths: Iterable<string>): TreeNode[] {
  const root: TreeNode[] = [];
  [...modulePaths].sort().forEach((modulePath) => {
    const rel = modulePath.slice(PREFIX.length);
    const parts = rel.split("/");
    let nodes = root;

    parts.forEach((part: string, index: number) => {
      const isFile = index === parts.length - 1;
      if (isFile) {
        nodes.push({ type: "file", name: part, path: modulePath });
      } else {
        let dir = nodes.find(
          (node): node is DirNode => node.type === "dir" && node.name === part,
        );
        if (!dir) {
          dir = { type: "dir", name: part, children: [], open: false };
          nodes.push(dir);
        }
        nodes = dir.children;
      }
    });
  });
  // Folders first, then files, alphanumeric within each group — matching how a
  // normal file explorer (and the real src/docs directory listing) would sort.
  return sortTree(root);
}

export function displayName(value: unknown): string {
  return String(value)
    .replace(/\.md$/i, "")
    .replace(/^\d+-/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// Finds the ordered list of file siblings (already numeric-sorted by
// sortTree) in whichever folder contains targetPath — used to find "the next
// lesson" for series like "Lesson 1", "Lesson 2a", "Lesson 2b", "Lesson 3".
export function findSiblingFiles(nodes: TreeNode[], targetPath: string): TreeNode[] | null {
  const files = nodes.filter((node) => node.type === "file");
  if (files.some((file) => file.path === targetPath)) return files;
  for (const node of nodes) {
    if (node.type === "dir") {
      const found = findSiblingFiles(node.children, targetPath);
      if (found) return found;
    }
  }
  return null;
}

// Notes group by the doc's immediate parent folder ("series") so a lesson
// dropped anywhere under src/docs/ files itself sensibly without asking the
// user to categorize it by hand.
export function seriesFromPath(path: string | null | undefined): string {
  if (!path) return "General";
  const rel = path.startsWith(PREFIX) ? path.slice(PREFIX.length) : path;
  const parts = rel.split("/");
  parts.pop(); // filename
  return parts.length ? displayName(parts[parts.length - 1]) : "General";
}

// Inline concept-embed panels (a `concepts/x.md` reference rendered as an
// expandable panel instead of a plain link/code span) are addressed by
// filename, not by a correctly-relative path. Concept catalogs are meant to
// be portable/shared across projects (see concepts/README.md), so lesson
// authors' `../concepts/x.md` references routinely have the wrong `../`
// depth — there's no single "correct" relative path to a shared catalog.
// Resolve by filename alone: search DOCS_MODULES for any file living in
// *some* `concepts/` folder with a matching basename. A brand-new top-level
// folder picks this up for free the moment its concepts/ catalog (its own,
// or a shared one elsewhere) contains the file — no code change here.
export function findConceptDocPath(filename: string | null | undefined): string | null {
  if (!filename) return null;
  const suffix = `/concepts/${filename}`;
  return Object.keys(DOCS_MODULES).find((p) => p.endsWith(suffix)) || null;
}

// Resolve a relative .md href against the current file path.
// Returns the canonical DOCS_MODULES key if it exists, otherwise null.
export function resolveDocPath(currentFilePath: string | null | undefined, href: string | null | undefined): string | null {
  if (!currentFilePath || !href) return null;
  const hrefBase = href.split("#")[0];
  if (!hrefBase.endsWith(".md")) return null;
  const dir = currentFilePath.split("/").slice(0, -1).join("/");
  const parts = (dir + "/" + hrefBase).split("/");
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === "..") resolved.pop();
    else if (part !== "." && part !== "") resolved.push(part);
  }
  const resolvedPath = "/" + resolved.join("/");
  return resolvedPath in DOCS_MODULES ? resolvedPath : null;
}

// Filenames in this docs tree are kebab/snake-case with no separate
// "pretty title" stored anywhere for arbitrary files — the sidebar tree
// gets its labels from a build-time script, not something callable here.
// Same derivation already used for a concept's own title, reused for the
// lesson (origin) title so both ends of the breadcrumb read consistently.
export function titleFromPath(path: string | null | undefined): string {
  if (!path) return "This lesson";
  const filename = path.split("/").pop() || path;
  return filename.replace(/\.md$/, "").replace(/[-_]/g, " ");
}

export function nodeContainsFile(node: TreeNode, filePath: string | null | undefined): boolean {
  if (!filePath) return false;
  if (node.type === "file") return node.path === filePath;
  return (node.type === "dir" ? node.children : []).some((child) =>
    nodeContainsFile(child, filePath),
  );
}
