// A CNC project's files: one program per channel, created from examples or
// tagged multi-channel text, validated before running.

export const CHANNEL_COLORS = ["#63b8ff", "#46d89f", "#f0b44c", "#b89cff"];

export function makeFileId(prefix = "pf") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function inferProgramId(content = "", fileName = "") {
  const oMatch = String(content).match(/^\s*O(\d+)/im);
  if (oMatch) return `O${oMatch[1]}`;
  const labelMatch = String(content).match(/^\s*([A-Z][A-Z0-9_]+):\s*$/im);
  if (labelMatch) return labelMatch[1].toUpperCase();
  const fileStem = fileName.replace(/\.[^.]+$/, "").trim();
  return fileStem ? fileStem.toUpperCase().replace(/[^A-Z0-9_]/g, "_") : null;
}

export function bucketLabel(file) {
  if (file.bucket === "channel") return `CH${(file.channel ?? 0) + 1}`;
  if (file.bucket === "sub") return "SUB";
  if (file.bucket === "macro") return "MACRO";
  return "MAIN";
}

export function createProjectFile({
  name = "program.nc",
  content = "",
  bucket = "main",
  channel = null,
  locked = false,
} = {}) {
  return {
    id: makeFileId(),
    name,
    content,
    bucket,
    channel,
    locked,
    programId: inferProgramId(content, name),
  };
}

export function splitTaggedChannelProgram(code = "", channelCount = 1) {
  const lines = String(code || "").split("\n");
  const byChannel = new Map();
  let sawTagged = false;
  for (const raw of lines) {
    const m = raw.match(/^\s*\$(\d+)\s*(.*)$/);
    if (!m) continue;
    const ci = Math.max(0, parseInt(m[1], 10) - 1);
    if (ci >= channelCount) continue;
    sawTagged = true;
    if (!byChannel.has(ci)) byChannel.set(ci, []);
    byChannel.get(ci).push(m[2] || "");
  }
  if (!sawTagged) return null;
  return byChannel;
}

export function exampleToProject(
  example,
  bucket = "main",
  channel = null,
  machDef = null,
) {
  if (bucket === "main" && (machDef?.channels?.length || 1) > 1) {
    const split = splitTaggedChannelProgram(
      example?.code || "",
      machDef.channels.length,
    );
    if (split && split.size > 0) {
      const idStem = example?.id || "PROGRAM";
      return [...split.entries()].map(([ci, chLines]) =>
        createProjectFile({
          name: `${idStem}_CH${ci + 1}.nc`,
          content: chLines.join("\n").trim(),
          bucket: "channel",
          channel: ci,
          locked: false,
        }),
      );
    }
  }
  return [
    createProjectFile({
      name: `${example.id || "PROGRAM"}.nc`,
      content: example.code || "",
      bucket,
      channel,
      locked: false,
    }),
  ];
}

export function buildProjectSources(files) {
  const sources = {};
  files.forEach((file, idx) => {
    if (!file?.content?.trim()) return;
    if (file.bucket === "channel") {
      sources[`CH${(file.channel ?? 0) + 1}`] = file.content;
      return;
    }
    if (file.bucket === "main") {
      const key =
        idx === 0 || !sources.MAIN
          ? "MAIN"
          : `${file.programId || file.name || `MAIN_${idx}`}`;
      sources[key] = file.content;
      return;
    }
    const key =
      file.programId ||
      inferProgramId(file.content, file.name) ||
      file.name ||
      `FILE_${idx}`;
    sources[key.toUpperCase()] = file.content;
  });
  return Object.keys(sources).length ? sources : { MAIN: "" };
}

export function validateProjectFiles(files, machDef) {
  const issues = [];
  const mains = files.filter((f) => f.bucket === "main" && f.content.trim());
  const subs = files.filter(
    (f) => (f.bucket === "sub" || f.bucket === "macro") && f.content.trim(),
  );
  const channels = files.filter(
    (f) => f.bucket === "channel" && f.content.trim(),
  );
  const ids = new Map();

  if (mains.length === 0 && channels.length === 0) {
    issues.push({
      level: "error",
      text: "No main program or channel program loaded.",
    });
  }
  if (mains.length > 1) {
    issues.push({
      level: "warn",
      text: "Multiple MAIN files present. Only one shared main entry is guaranteed to execute as the primary program.",
    });
  }
  if (
    (machDef.channels?.length || 1) > 1 &&
    channels.length === 0 &&
    mains.length <= 1
  ) {
    issues.push({
      level: "warn",
      text: "Multi-channel machine has no explicit CH1/CH2/CH3 files. Shared code may run on every channel.",
    });
  }
  if ((machDef.channels?.length || 1) > 1) {
    for (let i = 0; i < machDef.channels.length; i++) {
      if (!channels.some((f) => f.channel === i)) {
        issues.push({
          level: "warn",
          text: `Channel ${i + 1} has no assigned program file.`,
        });
      } else if (channels.filter((f) => f.channel === i).length > 1) {
        issues.push({
          level: "warn",
          text: `Channel ${i + 1} has multiple assigned files. Later files may override earlier ones.`,
        });
      }
    }
  }

  [...mains, ...subs, ...channels].forEach((file) => {
    const pid = file.programId || inferProgramId(file.content, file.name);
    if ((file.bucket === "sub" || file.bucket === "macro") && !pid) {
      issues.push({
        level: "warn",
        text: `${file.name} has no detectable O-number or label for subprogram lookup.`,
      });
    }
    if (pid) {
      const prev = ids.get(pid);
      if (prev)
        issues.push({
          level: "error",
          text: `Duplicate program identifier ${pid} in ${prev} and ${file.name}.`,
        });
      else ids.set(pid, file.name);
    }
  });

  const projectText = files.map((f) => f.content).join("\n");
  const m98Refs = [...projectText.matchAll(/\bM98\s+P(\d+)/gi)].map(
    (m) => `O${m[1]}`,
  );
  const callRefs = [...projectText.matchAll(/\bCALL\s+([A-Z0-9_]+)/gi)].map(
    (m) => m[1].toUpperCase(),
  );
  [...new Set([...m98Refs, ...callRefs])].forEach((ref) => {
    if (!ids.has(ref))
      issues.push({
        level: "warn",
        text: `Referenced subprogram ${ref} is not present in the current project.`,
      });
  });

  return issues;
}

export function computeChannelDiagnostics(ch, chBlocks) {
  const offsets = ch?.offsets?.[ch?.activeWCS] || {
    X: 0,
    Y: 0,
    Z: 0,
    A: 0,
    B: 0,
    C: 0,
  };
  const absolute = {};
  Object.keys(ch?.pos || {}).forEach((ax) => {
    absolute[ax] = (ch?.pos?.[ax] ?? 0) + (offsets?.[ax] ?? 0);
  });
  const next = chBlocks?.[ch?.pointer] || null;
  const dtg = {};
  Object.keys(ch?.pos || {}).forEach((ax) => {
    const raw = next?.words?.[ax];
    dtg[ax] = typeof raw === "number" ? raw - (ch?.pos?.[ax] ?? 0) : null;
  });
  return { absolute, dtg };
}
