// The points where parts can be joined or dragged.
export function getSimElementAttachmentPoints(element) {
  if (!element) return [];
  if (element.type === "force" || element.type === "dimension") {
    const cx = (Number(element.x1) + Number(element.x2)) / 2;
    const cy = (Number(element.y1) + Number(element.y2)) / 2;
    return [
      { id: `${element.id}-start`, label: "Start", x: Number(element.x1), y: Number(element.y1) },
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-end`, label: "End", x: Number(element.x2), y: Number(element.y2) },
    ];
  }
  if (element.type === "support" || element.type === "moment") {
    return [{ id: `${element.id}-center`, label: "Center", x: Number(element.x), y: Number(element.y) }];
  }
  if (element.type === "line") {
    const cx = (Number(element.x1) + Number(element.x2)) / 2;
    const cy = (Number(element.y1) + Number(element.y2)) / 2;
    return [
      { id: `${element.id}-start`, label: "Start", x: Number(element.x1), y: Number(element.y1) },
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-end`, label: "End", x: Number(element.x2), y: Number(element.y2) },
    ];
  }
  if (element.type === "rect") {
    const x = Number(element.x);
    const y = Number(element.y);
    const width = Number(element.width);
    const height = Number(element.height);
    return [
      { id: `${element.id}-center`, label: "Center", x: x + width / 2, y: y + height / 2 },
      { id: `${element.id}-tl`, label: "Top Left", x, y },
      { id: `${element.id}-tr`, label: "Top Right", x: x + width, y },
      { id: `${element.id}-bl`, label: "Bottom Left", x, y: y + height },
      { id: `${element.id}-br`, label: "Bottom Right", x: x + width, y: y + height },
    ];
  }
  if (element.type === "circle") {
    const cx = Number(element.cx);
    const cy = Number(element.cy);
    const r = Number(element.r);
    return [
      { id: `${element.id}-center`, label: "Center", x: cx, y: cy },
      { id: `${element.id}-top`, label: "Top", x: cx, y: cy - r },
      { id: `${element.id}-right`, label: "Right", x: cx + r, y: cy },
      { id: `${element.id}-bottom`, label: "Bottom", x: cx, y: cy + r },
      { id: `${element.id}-left`, label: "Left", x: cx - r, y: cy },
    ];
  }
  if (element.type === "polygon") {
    const points = [];
    for (let index = 0; index < element.points.length; index += 2) {
      points.push({ x: Number(element.points[index]), y: Number(element.points[index + 1]) });
    }
    const centroid = points.reduce(
      (acc, point) => ({ x: acc.x + point.x / points.length, y: acc.y + point.y / points.length }),
      { x: 0, y: 0 },
    );
    return [
      ...points.map((point, index) => ({
        id: `${element.id}-v${index + 1}`,
        label: `Vertex ${index + 1}`,
        x: point.x,
        y: point.y,
      })),
      { id: `${element.id}-center`, label: "Center", x: centroid.x, y: centroid.y },
    ];
  }
  return [{ id: `${element.id}-point`, label: "Point", x: Number(element.x), y: Number(element.y) }];
}

export function getAttachmentPointById(element, attachmentId) {
  return getSimElementAttachmentPoints(element).find((point) => point.id === attachmentId) || null;
}

export function updateElementFromAttachmentDrag(element, attachmentId, x, y) {
  if (!element || !attachmentId) return element;
  const suffix = attachmentId.replace(`${element.id}-`, "");

  if (element.type === "line") {
    if (suffix === "start") return { ...element, x1: x, y1: y };
    if (suffix === "end") return { ...element, x2: x, y2: y };
    if (suffix === "center") {
      const cx = (Number(element.x1) + Number(element.x2)) / 2;
      const cy = (Number(element.y1) + Number(element.y2)) / 2;
      const dx = x - cx;
      const dy = y - cy;
      return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
    }
  }

  if (element.type === "force" || element.type === "dimension") {
    if (suffix === "start") return { ...element, x1: x, y1: y };
    if (suffix === "end") return { ...element, x2: x, y2: y };
    if (suffix === "center") {
      const cx = (Number(element.x1) + Number(element.x2)) / 2;
      const cy = (Number(element.y1) + Number(element.y2)) / 2;
      const dx = x - cx;
      const dy = y - cy;
      return { ...element, x1: Number(element.x1) + dx, y1: Number(element.y1) + dy, x2: Number(element.x2) + dx, y2: Number(element.y2) + dy };
    }
  }

  if (element.type === "support" || element.type === "moment") {
    if (suffix === "center") return { ...element, x, y };
  }

  if (element.type === "rect") {
    const left = Number(element.x);
    const top = Number(element.y);
    const right = left + Number(element.width);
    const bottom = top + Number(element.height);
    if (suffix === "center") {
      return { ...element, x: x - Number(element.width) / 2, y: y - Number(element.height) / 2 };
    }
    if (suffix === "tl") return { ...element, x, y, width: Math.max(8, right - x), height: Math.max(8, bottom - y) };
    if (suffix === "tr") return { ...element, y, width: Math.max(8, x - left), height: Math.max(8, bottom - y) };
    if (suffix === "bl") return { ...element, x, width: Math.max(8, right - x), height: Math.max(8, y - top) };
    if (suffix === "br") return { ...element, width: Math.max(8, x - left), height: Math.max(8, y - top) };
  }

  if (element.type === "circle") {
    const cx = Number(element.cx);
    const cy = Number(element.cy);
    if (suffix === "center") return { ...element, cx: x, cy: y };
    const r = Math.max(6, Math.hypot(x - cx, y - cy));
    return { ...element, r };
  }

  if (element.type === "polygon") {
    const points = [...element.points];
    if (suffix === "center") {
      const attachments = getSimElementAttachmentPoints(element);
      const center = attachments.find((point) => point.id.endsWith("-center"));
      const dx = x - (center?.x ?? 0);
      const dy = y - (center?.y ?? 0);
      for (let index = 0; index < points.length; index += 2) {
        points[index] += dx;
        points[index + 1] += dy;
      }
      return { ...element, points };
    }
    const match = suffix.match(/^v(\d+)$/);
    if (match) {
      const vertexIndex = (Number(match[1]) - 1) * 2;
      points[vertexIndex] = x;
      points[vertexIndex + 1] = y;
      return { ...element, points };
    }
  }

  if (element.type === "point") {
    return { ...element, x, y };
  }

  return element;
}
