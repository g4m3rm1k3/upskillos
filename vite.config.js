import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import rawGlobAssets from "./scripts/vite-plugin-raw-glob-assets.mjs";
import rawLf from "./scripts/vite-plugin-raw-lf.mjs";
import { learnerProjectIgnore } from "./scripts/vite-learner-projects.mjs";
import folderWatch, { canWatchFolder } from "./scripts/vite-folder-watch.mjs";
import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { isEmbeddable } from "./backend/checkEmbed.mjs";
import { resolveAllowedPath, isUntrustedCaller } from "./backend/devFsGuard.mjs";
import { bundledEntries, pyodideInfo, servedLock } from "./scripts/pyodide-bundle.mjs";

function emitVersionJson() {
  return {
    name: "emit-version-json",
    generateBundle() {
      const v = createHash("sha1").update(Date.now().toString()).digest("hex").slice(0, 10);
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v }) });
    },
  };
}

// Serve Pyodide and its package wheels from our own files in development and
// copy them into production builds, so Python lessons work when the CDN is
// blocked or down, and on the desktop with no network at all.
function localPyodidePlugin() {
  // The core runtime comes from the npm package; package wheels come from the
  // checksum-verified cache that scripts/fetch-pyodide-packages.mjs fills. The
  // served pyodide-lock.json points bundled packages at these files and every
  // other package at the CDN (scripts/pyodide-bundle.mjs).
  const info = pyodideInfo();
  const core = file => /\.(?:js|mjs|wasm|zip)$/.test(file);
  const contentTypes = {
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".wasm": "application/wasm",
    ".json": "application/json; charset=utf-8",
    ".zip": "application/zip",
    ".whl": "application/octet-stream",
    ".tar": "application/x-tar",
  };
  const cached = file => fs.existsSync(path.join(info.cacheDir, file));
  // Bundled wheels that are in the cache. `strict` (the build) fails on a gap
  // instead of quietly shipping a site that needs the CDN.
  const localWheels = strict => {
    const entries = bundledEntries(info.lock);
    const missing = entries.filter(pkg => !cached(pkg.file_name));
    if (missing.length && strict) {
      throw new Error(
        `${missing.length} bundled Pyodide packages are not in ${path.relative(process.cwd(), info.cacheDir)}, ` +
        `for example ${missing[0].file_name}. Run: node scripts/fetch-pyodide-packages.mjs`,
      );
    }
    if (missing.length) {
      console.warn(`[pyodide] ${missing.length} bundled packages aren't cached yet and will load from the CDN. Run: node scripts/fetch-pyodide-packages.mjs`);
    }
    return new Set(entries.filter(pkg => cached(pkg.file_name)).map(pkg => pkg.file_name));
  };

  return {
    name: "local-pyodide-runtime",
    configureServer(server) {
      const lockJson = JSON.stringify(servedLock(info, localWheels(false)));
      server.middlewares.use("/pyodide/", (req, res, next) => {
        const requested = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
        if (!requested || path.basename(requested) !== requested) return next();
        const send = (type, body) => {
          res.statusCode = 200;
          res.setHeader("Content-Type", type);
          res.setHeader("Cache-Control", "no-cache");
          if (typeof body === "string") res.end(body);
          else body.pipe(res);
        };
        if (requested === "pyodide-lock.json") return send(contentTypes[".json"], lockJson);
        const file = core(requested) ? path.join(info.coreDir, requested) : path.join(info.cacheDir, requested);
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        send(contentTypes[path.extname(file)] || "application/octet-stream", fs.createReadStream(file));
      });
    },
    writeBundle(options) {
      const outputDir = path.resolve(options.dir || "dist", "pyodide");
      fs.mkdirSync(outputDir, { recursive: true });
      for (const entry of fs.readdirSync(info.coreDir, { withFileTypes: true })) {
        if (entry.isFile() && core(entry.name)) {
          fs.copyFileSync(path.join(info.coreDir, entry.name), path.join(outputDir, entry.name));
        }
      }
      const wheels = localWheels(true);
      for (const file of wheels) fs.copyFileSync(path.join(info.cacheDir, file), path.join(outputDir, file));
      fs.writeFileSync(path.join(outputDir, "pyodide-lock.json"), JSON.stringify(servedLock(info, wheels)));
    },
  };
}

// Dev-only: file system API so the in-browser editors can read/write src files
function devFsPlugin() {
  return {
    name: "dev-fs-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/dev-fs") && !req.url?.startsWith("/api/github") && !req.url?.startsWith("/api/check-embed")) return next();
        const url = new URL(req.url, "http://localhost");
        const action = url.pathname.replace("/api/dev-fs/", "").replace("/api/dev-fs", "").replace("/api/", "");
        const root = process.cwd();

        const json = (data, status = 200) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
        };
        // Only pages on this machine may use these endpoints (see backend/devFsGuard.mjs).
        if (isUntrustedCaller(req.headers)) return json({ error: "Forbidden origin" }, 403);

        try {
          if (action === "ping") {
            return json({ ok: true, mode: "vite-dev" });

          } else if (action === "check-embed" && req.method === "GET") {
            const targetUrl = url.searchParams.get("url");
            const requestOrigin = url.searchParams.get("origin") || "";
            if (!targetUrl) return json({ error: "Missing url" }, 400);
            try {
              const resObj = await fetch(targetUrl, { method: "HEAD", headers: { "User-Agent": "Mozilla/5.0" } });
              const xfo = resObj.headers.get("x-frame-options") || "";
              const csp = resObj.headers.get("content-security-policy") || "";
              const embeddable = isEmbeddable({ xfo, csp, requestOrigin, targetUrl });
              return json({ url: targetUrl, embeddable });
            } catch (e) {
              return json({ url: targetUrl, embeddable: false, error: e.message });
            }

          // GitHub PR creation — same logic as backend/server.mjs but runs inside Vite dev server
          } else if (req.method === "POST" && req.url?.startsWith("/api/github/pr")) {
            let body = "";
            req.on("data", d => (body += d));
            req.on("end", async () => {
              try {
                const { title, description, branchName, files, githubToken } = JSON.parse(body);
                const token = githubToken || process.env.GITHUB_TOKEN || "";
                const owner = process.env.GITHUB_OWNER || "g4m3rm1k3";
                const repo  = process.env.GITHUB_REPO  || "upskillos";
                const base  = process.env.GITHUB_BASE_BRANCH || "main";
                if (!token) return json({ error: "GitHub token required. Set GITHUB_TOKEN env var or enter it in the form." }, 503);
                if (!title || !branchName || !files?.length) return json({ error: "Missing required fields" }, 400);
                const h = {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                  Accept: "application/vnd.github+json",
                  "X-GitHub-Api-Version": "2022-11-28",
                };
                const api = `https://api.github.com/repos/${owner}/${repo}`;
                const refResp = await fetch(`${api}/git/ref/heads/${base}`, { headers: h });
                if (!refResp.ok) throw new Error(`Base branch "${base}" not found: ${await refResp.text()}`);
                const { object: { sha: baseSha } } = await refResp.json();
                const branchResp = await fetch(`${api}/git/refs`, { method: "POST", headers: h, body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha: baseSha }) });
                if (!branchResp.ok) throw new Error(`Create branch failed: ${await branchResp.text()}`);
                for (const file of files) {
                  const ghPath = file.path.replace(/\\/g, "/").replace(/^\//, "");
                  let sha;
                  const ex = await fetch(`${api}/contents/${ghPath}?ref=${branchName}`, { headers: h });
                  if (ex.ok) sha = (await ex.json()).sha;
                  const content = Buffer.from(file.content, "utf-8").toString("base64");
                  const putResp = await fetch(`${api}/contents/${ghPath}`, { method: "PUT", headers: h, body: JSON.stringify({ message: `Update ${ghPath}`, content, branch: branchName, ...(sha ? { sha } : {}) }) });
                  if (!putResp.ok) throw new Error(`Write ${ghPath} failed: ${await putResp.text()}`);
                }
                const prResp = await fetch(`${api}/pulls`, { method: "POST", headers: h, body: JSON.stringify({ title, body: description || "", head: branchName, base }) });
                if (!prResp.ok) throw new Error(`Create PR failed: ${await prResp.text()}`);
                json({ ok: true, prUrl: (await prResp.json()).html_url });
              } catch (e) {
                json({ error: e.message }, 500);
              }
            });
            return;

          } else if (action === "list" && req.method === "GET") {
            const dir = url.searchParams.get("dir") || "src/courses/geometry/diagrams";
            const extParam = url.searchParams.get("ext");
            const absDir = resolveAllowedPath(root, dir);
            if (!absDir) return json({ error: "Only folders inside src/ or public/ can be listed" }, 403);
            if (!fs.existsSync(absDir)) return json([]);
            const entries = fs.readdirSync(absDir, { withFileTypes: true });
            let files;
            if (!extParam) {
              files = entries.map(e => ({ name: e.name, path: `${dir}/${e.name}`, type: e.isDirectory() ? "dir" : "file" }));
            } else {
              const exts = extParam.split(",").map(e => e.trim().replace(/^\./, ""));
              files = entries.filter(e => e.isFile() && exts.some(x => e.name.endsWith(`.${x}`))).map(e => ({ name: e.name, path: `${dir}/${e.name}`, type: "file" }));
            }
            return json(files);

          } else if (action === "read" && req.method === "GET") {
            const filePath = url.searchParams.get("path") || "";
            const absPath = resolveAllowedPath(root, filePath);
            if (!absPath) return json({ error: "Only files inside src/ or public/ can be read" }, 403);
            const content = fs.readFileSync(absPath, "utf-8");
            res.statusCode = 200;
            res.setHeader("Content-Type", "text/plain; charset=utf-8");
            return res.end(content);

          } else if (action === "write" && req.method === "POST") {
            let body = "";
            req.on("data", d => (body += d));
            req.on("end", () => {
              try {
                const { filePath, content } = JSON.parse(body);
                const absPath = resolveAllowedPath(root, filePath);
                if (!absPath) return json({ error: "Writes are only allowed inside src/ or public/" }, 403);
                fs.mkdirSync(path.dirname(absPath), { recursive: true });
                fs.writeFileSync(absPath, content, "utf-8");
                json({ ok: true });
              } catch (e) {
                json({ error: e.message }, 500);
              }
            });
          } else {
            next();
          }
        } catch (e) {
          json({ error: e.message }, 500);
        }
      });
    },
  };
}

const DESKTOP_TESTS = "**/*.desktop.test.*";
const SLOW_TESTS = "**/*.slow.test.*";

// Test files that don't belong to this app's suite.
const NOT_OUR_TESTS = [
  ...configDefaults.exclude,
  // Local folders that Git ignores
  ".cache/**",
  "incomplete ideas/**",
  "desktop/staging/**",
  // Templates to copy, and MiniDesk, which has its own test run
  "docs/templates/**",
  ".scratch-mini/**",
  // A lesson's answers/ and support/ files belong to the learner's project (the
  // Electron lessons' tests run under node:test there)
  "src/labs/project-studio/tracks/**/answers/**",
  "src/labs/project-studio/tracks/**/support/**",
];

// The watcher skips learners' Project Studio and Markdown Hub folders: a project inside this repo
// otherwise reloaded the app after every file the learner created or deleted
// (scripts/vite-learner-projects.mjs).
const learnerProjects = learnerProjectIgnore(process.cwd());
const oneFolderWatch = canWatchFolder && !process.env.VITEST;

export default defineConfig({
  // Three groups of tests:
  //   unit     everything that needs only Node and finishes in seconds. `npm test`
  //   slow     *.slow.test.*: trains game AIs or clicks through a whole lab, minutes each. `npm run test:slow`
  //   desktop  *.desktop.test.*: builds real C++, .NET and Python projects, so it needs those
  //            tools installed. `npm run test:desktop`
  // Unit tests get 30 seconds, not Vitest's 5: some render a whole lab or run its lessons,
  // and take longer than 5 when the machine is busy.
  test: {
    projects: [
      { extends: true, test: { name: "unit", exclude: [...NOT_OUR_TESTS, SLOW_TESTS, DESKTOP_TESTS], testTimeout: 30_000 } },
      { extends: true, test: { name: "slow", include: [SLOW_TESTS], exclude: NOT_OUR_TESTS, testTimeout: 900_000 } },
      { extends: true, test: { name: "desktop", include: [DESKTOP_TESTS], exclude: NOT_OUR_TESTS } },
    ],
  },
  plugins: [rawGlobAssets(), rawLf(), react(), emitVersionJson(), localPyodidePlugin(), devFsPlugin(), oneFolderWatch && folderWatch({ ignored: learnerProjects })],
  resolve: {
    alias: {
      '@opencalc/openmat': path.resolve(process.cwd(), 'packages/openmat/src/index.ts'),
    },
  },
  base: process.env.VITE_BASE_URL ?? (process.env.ELECTRON_BUILD ? "./" : "/"),
  // Look for the packages to prepare from the app's own page. Left out, Vite reads every .html file in the
  // repository: dist, tutorial projects and drafts.
  optimizeDeps: { entries: ["index.html"] },
  // One fixed port: the browser stores caches (including the ~1 GB in-browser AI model) per origin,
  // and every localhost port is a separate origin. Silently moving to 5174, 5175… when 5173 is busy
  // downloaded and stored the model again for each port. Pass --port explicitly for a second server.
  // No watcher of Vite's own where one watch covers the whole folder (scripts/vite-folder-watch.mjs).
  server: { port: 5173, strictPort: true, watch: oneFolderWatch ? null : { ignored: [learnerProjects] } },
  build: {
    outDir: "dist",
    // Small SVGs stay files. Inlined as data: addresses, the Markdown renderer drops them for
    // safety, so a lesson's picture would load in development and be missing from the site.
    assetsInlineLimit: (file) => (file.endsWith(".svg") ? false : undefined),
    reportCompressedSize: false,
    contentHash: true,
    rollupOptions: {
      output: {
        entryFileNames: "assets/[name].[hash].js",
        chunkFileNames: "assets/[name].[hash].js",
        assetFileNames: "assets/[name].[hash].[ext]",
        // A function, not the { name: [packages] } object: Rolldown (Vite 8) accepts only this
        // form. Each library and the packages it is built from go into one long-cached chunk.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run[\\/]router)[\\/]/.test(id)) return "react-vendor";
          if (/node_modules[\\/](d3|d3-[a-z-]+|internmap|delaunator|robust-predicates)[\\/]/.test(id)) return "d3-vendor";
          if (/node_modules[\\/]three[\\/]/.test(id)) return "three-vendor";
          if (/node_modules[\\/]katex[\\/]/.test(id)) return "katex-vendor";
          return undefined;
        },
      },
    },
  },
});
