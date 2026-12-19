// Where each commit goes in a drawing of the history. Used by the editor panel and the graph view.

/**
 * Gives every commit a lane: main's line is lane 0, and each other branch gets the next one, down
 * to the first commit that has a lane already. `tips` is a list of [name, hash], and `commits` is
 * every commit to draw, newest first.
 * Returns `laneOf` and `labelsOn` (Maps from hash to lane, and to the names that point there).
 */
export function layoutGraph(git, commits, tips) {
  const laneOf = new Map(), labelsOn = new Map()
  let lane = 0
  for (const [name, tip] of [['main', git.branches.main], ...tips.filter(([name]) => name !== 'main')]) {
    const isNew = Boolean(tip) && !laneOf.has(tip)
    for (let hash = tip; hash && !laneOf.has(hash); hash = git.getCommit(hash)?.parent) laneOf.set(hash, lane)
    if (isNew || name === 'main') lane++
  }
  for (const { hash } of commits) if (!laneOf.has(hash)) laneOf.set(hash, 0)   // only HEAD leads to it
  for (const [name, tip] of tips) if (tip) labelsOn.set(tip, [...(labelsOn.get(tip) ?? []), name])
  return { laneOf, labelsOn, maxLane: Math.max(0, ...laneOf.values()) }
}

/** The lines to draw between `commits`: from each one to its parent, and to the tip of the branch it merged. */
export function graphEdges(commits) {
  const rowOf = new Map(commits.map(({ hash }, row) => [hash, row]))
  return commits.flatMap(({ hash, parent, mergeParent }, fromRow) => [
    { key: hash, from: hash, to: parent, isMerge: false },
    { key: `${hash}-merge`, from: hash, to: mergeParent, isMerge: true },
  ].filter(({ to }) => rowOf.has(to)).map(edge => ({ ...edge, fromRow, toRow: rowOf.get(edge.to) })))
}
