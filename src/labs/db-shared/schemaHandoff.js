// The Database Design Lab hands the tables a learner built to Schema Studio, which opens them as a
// new project (diagram, normal forms, document). The schema is the introspected one both labs read
// (db-shared/dbEngine.js introspectSchema), parked in local storage for the one hop between windows.
const KEY = 'oc-schema-handoff'

/** Park the schema; returns the query that opens Schema Studio on it. */
export function handSchemaToStudio(schema, { name, sprint, stage }) {
  try { localStorage.setItem(KEY, JSON.stringify({ schema, name, sprint, stage })) } catch { return null }
  return `?from=database-lab&import=handoff&sprint=${encodeURIComponent(sprint)}&stage=${encodeURIComponent(stage ?? 1)}`
}

/** Take the parked schema (once), or null. */
export function takeSchemaHandoff() {
  try {
    const raw = localStorage.getItem(KEY)
    localStorage.removeItem(KEY)
    const h = raw && JSON.parse(raw)
    return h && Array.isArray(h.schema?.tables) && h.schema.tables.length ? h : null
  } catch { return null }
}
