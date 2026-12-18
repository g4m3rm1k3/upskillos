import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Lock, Play, RotateCcw, ShieldAlert, ShieldCheck, Zap } from 'lucide-react'

const SAMPLE_CUSTOMERS = [
  { id: 1, full_name: 'Alex Rivera', email: 'alex.r@studio.co', role: 'customer' },
  { id: 2, full_name: 'Samira Okafor', email: 'samira@atelier.io', role: 'customer' },
  { id: 3, full_name: 'Maya Chen', email: 'maya@harborline.co', role: 'admin' },
]

const ROLES = [
  {
    id: 'report_analyst',
    label: 'report_analyst (Read-only BI)',
    expected: { SELECT: true, INSERT: false, UPDATE: false, DELETE: false, DROP: false },
  },
  {
    id: 'sales_clerk',
    label: 'sales_clerk (Creates orders)',
    expected: { SELECT: true, INSERT: true, UPDATE: false, DELETE: false, DROP: false },
  },
  {
    id: 'db_admin',
    label: 'db_admin (Schema owner)',
    expected: { SELECT: true, INSERT: true, UPDATE: true, DELETE: true, DROP: true },
  },
]

const PERMS = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP']

export default function AcidSecuritySim({ simFlags = {}, onUpdateFlags }) {
  // 1. ACID Transaction Stepper state
  const [useTx, setUseTx] = useState(false)
  const [txStep, setTxStep] = useState(0) // 0=ready, 1=deducted, 2=crashed, 3=resolved
  const [stock, setStock] = useState(10)
  const [ordersCount, setOrdersCount] = useState(1)
  const [txLog, setTxLog] = useState(['Ready: Brass Compass stock = 10, Orders = 1.'])

  // 2. SQL Injection playground state
  const [emailInput, setEmailInput] = useState("' OR '1'='1")
  const [parameterized, setParameterized] = useState(false)
  const [testedAttack, setTestedAttack] = useState(false)

  // 3. RBAC matrix state
  const [grants, setGrants] = useState({
    report_analyst: { SELECT: true, INSERT: true, UPDATE: false, DELETE: true, DROP: false },
    sales_clerk: { SELECT: true, INSERT: true, UPDATE: true, DELETE: true, DROP: false },
    db_admin: { SELECT: true, INSERT: true, UPDATE: true, DELETE: true, DROP: true },
  })
  const [rbacFeedback, setRbacFeedback] = useState(null)

  function resetTx() {
    setTxStep(0)
    setStock(10)
    setOrdersCount(1)
    setTxLog(['Ready: Brass Compass stock = 10, Orders = 1.'])
  }

  function stepTx() {
    if (txStep === 0) {
      setStock(7)
      setTxStep(1)
      setTxLog((l) => [
        ...l,
        useTx ? 'BEGIN TRANSACTION;' : '-- Auto-commit mode (NO transaction)',
        'Step 1: UPDATE products SET stock_qty = stock_qty - 3 WHERE id = 1;  → stock is now 7.',
      ])
    } else if (txStep === 1) {
      setTxStep(2)
      setTxLog((l) => [
        ...l,
        'Step 2: INSERT INTO orders (...)  → 💥 CRASH! Payment gateway timed out mid-write!',
      ])
    } else if (txStep === 2) {
      if (useTx) {
        setStock(10)
        setTxStep(3)
        setTxLog((l) => [
          ...l,
          'ROLLBACK; → Inventory automatically restored to 10! Zero phantom stock loss (Atomicity).',
        ])
        onUpdateFlags?.({ acidPassed: true })
      } else {
        setTxStep(3)
        setTxLog((l) => [
          ...l,
          '❌ CORRUPTED DATA: Stock stayed at 7, yet Orders is still 1! 3 Brass Compasses vanished.',
        ])
      }
    }
  }

  // Evaluate SQLi query
  const isInjected = !parameterized && /'\s*or\s*'1'\s*=\s*'1|'\s*or\s*1\s*=\s*1/i.test(emailInput)
  const queryRows = isInjected
    ? SAMPLE_CUSTOMERS
    : SAMPLE_CUSTOMERS.filter((c) => c.email.toLowerCase() === emailInput.trim().toLowerCase())

  function handleRunSqli() {
    if (isInjected) {
      setTestedAttack(true)
    }
    if (parameterized && /'|or/i.test(emailInput)) {
      onUpdateFlags?.({ sqliPassed: true })
    }
  }

  function togglePerm(roleId, perm) {
    setGrants((prev) => ({
      ...prev,
      [roleId]: { ...prev[roleId], [perm]: !prev[roleId][perm] },
    }))
    setRbacFeedback(null)
  }

  function auditRbac() {
    const errors = []
    for (const r of ROLES) {
      for (const p of PERMS) {
        if (Boolean(grants[r.id][p]) !== Boolean(r.expected[p])) {
          errors.push(
            `${r.id} should ${r.expected[p] ? 'HAVE' : 'NOT have'} ${p}.`,
          )
        }
      }
    }
    if (errors.length === 0) {
      setRbacFeedback({ ok: true, msg: 'Audit passed! Every role follows the Principle of Least Privilege.' })
      onUpdateFlags?.({ rbacPassed: true })
    } else {
      setRbacFeedback({ ok: false, msg: errors.slice(0, 3).join(' ') })
    }
  }

  return (
    <div className="db-sim-stack">
      {/* 1. ACID TRANSACTION STEPPER */}
      <section className="db-sim-card">
        <div className="db-sim-head">
          <div>
            <h4><Zap size={15} /> 1. ACID Transaction Crash Simulator</h4>
            <p className="db-muted">
              Watch what happens when checkout crashes after deducting inventory — first without a transaction, then with <code>BEGIN / ROLLBACK</code>.
            </p>
          </div>
          {simFlags.acidPassed && (
            <span className="db-badge-pass"><CheckCircle2 size={14} /> Verified</span>
          )}
        </div>

        <div className="db-sim-controls">
          <label className="db-toggle">
            <input
              type="checkbox"
              checked={useTx}
              onChange={(e) => {
                setUseTx(e.target.checked)
                resetTx()
              }}
            />
            <span>Wrap checkout in <code>BEGIN ... ROLLBACK</code> transaction</span>
          </label>
          <div className="db-btn-row">
            <button type="button" className="db-btn-primary" onClick={stepTx} disabled={txStep >= 3}>
              <Play size={13} /> {txStep === 0 ? 'Step 1: Deduct Stock' : txStep === 1 ? 'Step 2: Simulate Crash' : 'Step 3: Resolve'}
            </button>
            <button type="button" className="db-btn-ghost" onClick={resetTx}>
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>

        <div className="db-acid-state">
          <div className={`db-metric-box ${stock !== 10 && txStep === 3 ? 'danger' : ''}`}>
            <span>Brass Compass Stock</span>
            <strong>{stock}</strong>
          </div>
          <div className="db-metric-box">
            <span>Orders Recorded</span>
            <strong>{ordersCount}</strong>
          </div>
          <div className={`db-metric-box ${txStep === 3 ? (useTx ? 'ok' : 'danger') : ''}`}>
            <span>Database Integrity</span>
            <strong>
              {txStep < 3 ? 'In Progress' : useTx ? 'Atomic (Clean)' : 'Corrupted!'}
            </strong>
          </div>
        </div>

        <pre className="db-sim-log">{txLog.join('\n')}</pre>
      </section>

      {/* 2. SQL INJECTION DEFENSE */}
      <section className="db-sim-card">
        <div className="db-sim-head">
          <div>
            <h4><ShieldAlert size={15} /> 2. SQL Injection vs Parameterized Queries</h4>
            <p className="db-muted">
              Try the classic <code>&apos; OR &apos;1&apos;=&apos;1</code> payload in unsafe mode, then flip on Parameterized Queries (<code>?</code>) and run it again.
            </p>
          </div>
          {simFlags.sqliPassed && (
            <span className="db-badge-pass"><CheckCircle2 size={14} /> Verified</span>
          )}
        </div>

        <div className="db-sim-controls">
          <input
            type="text"
            className="db-sqli-input"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Enter customer email or attack payload"
          />
          <label className="db-toggle">
            <input
              type="checkbox"
              checked={parameterized}
              onChange={(e) => setParameterized(e.target.checked)}
            />
            <span>Use Parameterized Query (<code>?</code>)</span>
          </label>
          <button type="button" className="db-btn-primary" onClick={handleRunSqli}>
            Test Query
          </button>
        </div>

        <div className={`db-sqli-sql ${isInjected ? 'danger' : 'safe'}`}>
          {parameterized ? (
            <code>SELECT id, full_name, email FROM customers WHERE email = ?   -- bound param: [{JSON.stringify(emailInput)}]</code>
          ) : (
            <code>SELECT id, full_name, email FROM customers WHERE email = &apos;{emailInput}&apos;;</code>
          )}
        </div>

        <div className="db-sqli-result">
          {isInjected ? (
            <div className="db-sqli-alert danger">
              <AlertTriangle size={15} />
              <span>
                <strong>DATA BREACH!</strong> The attacker bypassed the WHERE clause and dumped all {queryRows.length} customer records (including admin Maya Chen)! Now enable <b>Parameterized Query</b> and click <b>Test Query</b>.
              </span>
            </div>
          ) : (
            <div className="db-sqli-alert safe">
              <ShieldCheck size={15} />
              <span>
                {parameterized
                  ? `Safe! Input was treated strictly as a literal string — returned ${queryRows.length} matching row(s).${testedAttack ? '' : ''}`
                  : `Returned ${queryRows.length} row(s). Try the payload ' OR '1'='1 to see why string concatenation is dangerous.`}
              </span>
            </div>
          )}
          {queryRows.length > 0 && (
            <table className="db-mini-table">
              <thead>
                <tr><th>id</th><th>full_name</th><th>email</th><th>role</th></tr>
              </thead>
              <tbody>
                {queryRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td><td>{r.full_name}</td><td>{r.email}</td><td>{r.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* 3. RBAC LEAST PRIVILEGE */}
      <section className="db-sim-card">
        <div className="db-sim-head">
          <div>
            <h4><Lock size={15} /> 3. Role-Based Access Control (Least Privilege)</h4>
            <p className="db-muted">
              Lock down permissions based on Marcus Bell’s policy: analysts read only; sales clerks read + insert orders (never delete/drop); only <code>db_admin</code> has full control.
            </p>
          </div>
          {simFlags.rbacPassed && (
            <span className="db-badge-pass"><CheckCircle2 size={14} /> Verified</span>
          )}
        </div>

        <table className="db-mini-table db-rbac-table">
          <thead>
            <tr>
              <th>Role</th>
              {PERMS.map((p) => <th key={p}>{p}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROLES.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.label}</strong></td>
                {PERMS.map((p) => (
                  <td key={p}>
                    <input
                      type="checkbox"
                      checked={Boolean(grants[r.id][p])}
                      onChange={() => togglePerm(r.id, p)}
                      aria-label={`${r.id} ${p}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="db-btn-row" style={{ marginTop: 10 }}>
          <button type="button" className="db-btn-primary" onClick={auditRbac}>
            Audit Security Policy
          </button>
          {rbacFeedback && (
            <span className={rbacFeedback.ok ? 'db-text-ok' : 'db-text-err'}>
              {rbacFeedback.msg}
            </span>
          )}
        </div>
      </section>
    </div>
  )
}
