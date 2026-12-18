import { Workbook } from '../spreadsheet-lab/engine/workbook.js'
import { indexToCol } from '../spreadsheet-lab/engine/address.js'

const HEADER_STYLE = { bold: true, fill: '#e0f2fe' }
const ANOMALY_STYLE = { fill: '#fef3c7', bold: true }
const NOTE_HEAD_STYLE = { bold: true, fill: '#f1f5f9' }

function sanitizeIdent(raw, fallback = 'col') {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!clean) return fallback
  return /^\d/.test(clean) ? `c_${clean}` : clean
}

function sqlLiteral(val) {
  if (val === null || val === undefined || val === '') return 'NULL'
  if (typeof val === 'number' && Number.isFinite(val)) return String(val)
  const s = String(val)
  if (/^-?\d+(\.\d+)?$/.test(s.trim())) return s.trim()
  return `'${s.replace(/'/g, "''")}'`
}

/**
 * Convert a sprint's messy spreadsheet definition into a real Spreadsheet Lab Workbook
 * with highlighted anomaly cells, formulas that expose spreadsheet limits, and notes.
 */
export function workbookFromSprintSheet(spreadsheet) {
  if (!spreadsheet) return new Workbook()
  const cells = {}
  const colWidths = {}

  const headers = spreadsheet.headers || []
  const rows = spreadsheet.rows || []
  const anomalies = spreadsheet.anomalies || []

  headers.forEach((h, c) => {
    const col = indexToCol(c)
    cells[`${col}1`] = { input: String(h), style: HEADER_STYLE }
    colWidths[c] = Math.max(95, Math.min(220, String(h).length * 10 + 28))
  })

  rows.forEach((row, rIdx) => {
    const excelRow = rIdx + 2
    row.forEach((val, cIdx) => {
      const col = indexToCol(cIdx)
      const isAnom = anomalies.some((a) => a.row === rIdx && a.col === cIdx)
      const str = val == null ? '' : String(val)
      cells[`${col}${excelRow}`] = isAnom
        ? { input: str, style: ANOMALY_STYLE }
        : { input: str }
      colWidths[cIdx] = Math.max(colWidths[cIdx] || 95, Math.min(240, str.length * 8 + 20))
    })
  })

  // Put interactive anomaly notes & a live diagnostic formula beside the data
  const noteColIdx = headers.length + 1
  const noteCol = indexToCol(noteColIdx)
  colWidths[noteColIdx] = 360
  cells[`${noteCol}1`] = { input: 'Audit Notes (Why this sheet breaks)', style: NOTE_HEAD_STYLE }
  anomalies.forEach((a, idx) => {
    const ref = `${indexToCol(a.col)}${a.row + 2}`
    cells[`${noteCol}${idx + 2}`] = { input: `${ref}: ${a.note}` }
  })

  // Add a live row-count formula so learners can experiment with real Excel formulas
  const formulaRow = Math.max(rows.length + 3, anomalies.length + 3)
  cells[`${noteCol}${formulaRow}`] = { input: 'Total non-blank rows in col B:', style: { bold: true } }
  cells[`${indexToCol(noteColIdx + 1)}${formulaRow}`] = {
    input: `=COUNTA(B2:B${rows.length + 1})`,
    style: { bold: true, fill: '#dcfce7' },
  }

  const sheetName = (spreadsheet.filename || 'Legacy Sheet').replace(/\.[^.]+$/, '').slice(0, 28)

  return Workbook.fromJSON({
    version: 1,
    sheets: [
      {
        name: sheetName,
        colWidths,
        cells,
      },
    ],
  })
}

/**
 * Extract the active sheet's table (row 1 headers + rows 2..N) into a SQLite
 * CREATE TABLE + INSERT staging script so learners can migrate spreadsheet data into SQL.
 */
export function sqlFromWorkbookSheet(wb, sheetId, tableName = 'imported_sheet') {
  const sheet = wb.sheet(sheetId) ?? wb.sheets[0]
  if (!sheet) return '-- Empty workbook'
  const { rows, cols } = sheet.bounds()
  if (rows < 1 || cols < 1) return '-- Empty sheet'

  // Detect contiguous header columns in row 0
  const headers = []
  let maxCol = 0
  for (let c = 0; c < cols; c++) {
    const v = wb.valueAt(sheet, 0, c)
    if (v === null || v === undefined || String(v).trim() === '') break
    headers.push(sanitizeIdent(v, `col_${c + 1}`))
    maxCol = c + 1
  }
  if (!headers.length) return '-- Add column headers in row 1 first'

  // Deduplicate header names
  const seen = new Map()
  const uniqueHeaders = headers.map((h) => {
    const n = (seen.get(h) || 0) + 1
    seen.set(h, n)
    return n === 1 ? h : `${h}_${n}`
  })

  const dataRows = []
  for (let r = 1; r < rows; r++) {
    const vals = []
    let anyVal = false
    for (let c = 0; c < maxCol; c++) {
      const v = wb.valueAt(sheet, r, c)
      if (v !== null && v !== undefined && String(v).trim() !== '') anyVal = true
      vals.push(v)
    }
    if (anyVal) dataRows.push(vals)
  }

  const cleanTable = sanitizeIdent(tableName || sheet.name, 'imported_sheet')
  const colDefs = uniqueHeaders.map((h) => `  ${h} TEXT`).join(',\n')
  const lines = [
    `-- Imported from Spreadsheet tab "${sheet.name}" (${dataRows.length} rows)`,
    `DROP TABLE IF EXISTS ${cleanTable};`,
    `CREATE TABLE ${cleanTable} (\n${colDefs}\n);`,
  ]

  if (dataRows.length > 0) {
    const valueTuples = dataRows
      .map((r) => `  (${r.map(sqlLiteral).join(', ')})`)
      .join(',\n')
    lines.push(
      `INSERT INTO ${cleanTable} (${uniqueHeaders.join(', ')}) VALUES\n${valueTuples};`,
    )
  }
  lines.push(`SELECT * FROM ${cleanTable};`)
  return lines.join('\n')
}

/**
 * Write a sql.js query result ({ columns, values }) into a sheet tab in an existing Workbook.
 * Replaces the sheet's contents if a sheet with `sheetName` already exists, or creates a new one.
 * Returns the sheet id.
 */
export function loadSqlResultIntoWorkbook(wb, sheetName, columns, values) {
  const safeName = (sheetName || 'SQL Query').trim().slice(0, 31) || 'SQL Query'
  let target = wb.sheet(safeName)
  if (!target) {
    target = wb.addSheet(safeName)
  } else {
    // Clear existing cells on that sheet so refreshes are clean
    const { rows, cols } = target.bounds()
    const clears = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (wb.getCell(target.id, r, c)) {
          clears.push({ sheetId: target.id, row: r, col: c, input: '', style: undefined, format: undefined })
        }
      }
    }
    if (clears.length) wb.setCells(clears)
  }

  const edits = []
  columns.forEach((colName, c) => {
    edits.push({
      sheetId: target.id,
      row: 0,
      col: c,
      input: String(colName),
      style: HEADER_STYLE,
    })
  })

  values.forEach((row, rIdx) => {
    row.forEach((val, cIdx) => {
      edits.push({
        sheetId: target.id,
        row: rIdx + 1,
        col: cIdx,
        input: val === null || val === undefined ? '' : String(val),
      })
    })
  })

  if (edits.length) wb.setCells(edits)
  return target.id
}

/**
 * Ready-to-query sample SQLite databases for Spreadsheet Lab's SQL Connection panel.
 */
export const SAMPLE_SQL_CONNECTIONS = [
  {
    id: 'harborline',
    label: 'Harborline Craft Supply (3NF)',
    description: 'Suppliers, customers, products, orders, order_items, plus customer_revenue & dormant_customers views.',
    defaultQuery: `SELECT
  c.full_name AS Customer,
  c.city AS City,
  COUNT(DISTINCT o.id) AS Orders,
  ROUND(SUM(oi.quantity * oi.unit_price), 2) AS Revenue
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items oi ON oi.order_id = o.id
WHERE o.status != 'cancelled'
GROUP BY c.id
ORDER BY Revenue DESC;`,
    seedSql: `CREATE TABLE suppliers (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL);
CREATE TABLE customers (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT, city TEXT);
CREATE TABLE products (id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, name TEXT NOT NULL, current_price REAL NOT NULL, supplier_id INTEGER NOT NULL REFERENCES suppliers(id));
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), order_date TEXT NOT NULL, status TEXT NOT NULL);
CREATE TABLE order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL, unit_price REAL NOT NULL);

INSERT INTO suppliers VALUES (1, 'Nordic Forge', 'Norway'), (2, 'Kyoto Paperworks', 'Japan');
INSERT INTO customers VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Samira Okafor', 'samira@atelier.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', '555-0199', 'Portland'),
  (4, 'Liam Brooks', 'liam@makerhub.org', '555-0177', 'Tacoma');
INSERT INTO products VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 1),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 1),
  (3, 'JRN-03', 'Linen Journal', 18.00, 2);
INSERT INTO orders VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'paid'),
  (104, 3, '2025-03-22', 'cancelled');
INSERT INTO order_items VALUES
  (1, 101, 1, 2, 45.00),
  (2, 101, 2, 1, 22.50),
  (3, 102, 3, 4, 18.00),
  (4, 103, 1, 1, 45.00),
  (5, 104, 2, 3, 22.50);`,
  },
  {
    id: 'pulsefit',
    label: 'PulseFit Clinic (3NF)',
    description: 'Patients, therapists, appointments, treatments, and appointment_treatments.',
    defaultQuery: `SELECT
  a.appt_date AS Date,
  p.full_name AS Patient,
  t.full_name AS Therapist,
  t.specialty AS Specialty,
  SUM(at.fee_charged) AS Total_Fee
FROM appointments a
JOIN patients p ON p.id = a.patient_id
JOIN therapists t ON t.id = a.therapist_id
JOIN appointment_treatments at ON at.appointment_id = a.id
GROUP BY a.id
ORDER BY a.appt_date;`,
    seedSql: `CREATE TABLE patients (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE);
CREATE TABLE therapists (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, specialty TEXT NOT NULL);
CREATE TABLE appointments (id INTEGER PRIMARY KEY, patient_id INTEGER NOT NULL REFERENCES patients(id), therapist_id INTEGER NOT NULL REFERENCES therapists(id), appt_date TEXT NOT NULL);
CREATE TABLE treatments (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, standard_fee REAL NOT NULL);
CREATE TABLE appointment_treatments (id INTEGER PRIMARY KEY, appointment_id INTEGER NOT NULL REFERENCES appointments(id), treatment_id INTEGER NOT NULL REFERENCES treatments(id), fee_charged REAL NOT NULL);

INSERT INTO patients VALUES (1, 'Jordan Lee', 'jordan@mail.com'), (2, 'Mina Sato', 'mina@web.co');
INSERT INTO therapists VALUES (1, 'Dr. Ortiz', 'Knee Rehab'), (2, 'Dr. Kim', 'Spine');
INSERT INTO appointments VALUES (1, 1, 1, '2025-04-02'), (2, 1, 2, '2025-04-03'), (3, 2, 1, '2025-04-04');
INSERT INTO treatments VALUES (1, 'Ultrasound', 60.00), (2, 'Mobility', 90.00), (3, 'Decompression', 110.00);
INSERT INTO appointment_treatments VALUES (1, 1, 1, 60.00), (2, 1, 2, 90.00), (3, 2, 3, 110.00), (4, 3, 2, 90.00);`,
  },
]
