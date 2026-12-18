import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ClipboardList, FileSpreadsheet, HelpCircle, PhoneCall, Sparkles } from 'lucide-react'

export default function StakeholderDesk({ sprint, askedIds = [], onAskQuestion, onOpenLiveSheet }) {
  const [subTab, setSubTab] = useState('call')
  const [selectedAnomaly, setSelectedAnomaly] = useState(null)
  const st = sprint.stakeholder
  const budgetLeft = Math.max(0, (st?.callBudget ?? 0) - askedIds.length)

  const unlockedRules = (st?.questions || [])
    .filter((q) => askedIds.includes(q.id) && q.unlocksRule)
    .map((q) => q.unlocksRule)

  const hasSheet = Boolean(sprint.spreadsheet)

  return (
    <div className="db-desk">
      <div className="db-subtabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'call'}
          className={subTab === 'call' ? 'active' : ''}
          onClick={() => setSubTab('call')}
        >
          <PhoneCall size={14} /> Stakeholder Call
          <span className={`db-budget-pill ${budgetLeft === 0 ? 'empty' : ''}`}>
            {budgetLeft}/{st?.callBudget ?? 0} left
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'reqs'}
          className={subTab === 'reqs' ? 'active' : ''}
          onClick={() => setSubTab('reqs')}
        >
          <ClipboardList size={14} /> Requirements
          <span className="db-count-pill">
            {(sprint.initialRequirements?.confirmed?.length || 0) + unlockedRules.length}
          </span>
        </button>
        {hasSheet && (
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'sheet'}
            className={subTab === 'sheet' ? 'active' : ''}
            onClick={() => setSubTab('sheet')}
          >
            <FileSpreadsheet size={14} /> Messy Spreadsheet
          </button>
        )}
      </div>

      {subTab === 'call' && st && (
        <div className="db-call-panel">
          <div className="db-caller-card">
            <div className="db-avatar">{st.avatar}</div>
            <div>
              <div className="db-caller-name">
                <strong>{st.name}</strong>
                <span>{st.role}</span>
              </div>
              <p className="db-caller-quote">“{st.greeting}”</p>
            </div>
          </div>

          <div className="db-questions-list">
            {st.questions.map((q) => {
              const asked = askedIds.includes(q.id)
              const disabled = !asked && budgetLeft <= 0
              return (
                <div
                  key={q.id}
                  className={`db-q-card ${asked ? 'asked' : ''} ${asked ? `q-${q.quality}` : ''}`}
                >
                  <div className="db-q-top">
                    <span className="db-q-text">{q.text}</span>
                    {!asked ? (
                      <button
                        type="button"
                        className="db-btn-sm"
                        disabled={disabled}
                        onClick={() => onAskQuestion?.(q)}
                      >
                        {disabled ? 'Out of budget' : 'Ask'}
                      </button>
                    ) : (
                      <span className={`db-q-badge q-${q.quality}`}>
                        {q.quality === 'high' ? 'Key Rule' : q.tag}
                      </span>
                    )}
                  </div>
                  {asked && (
                    <div className="db-q-answer">
                      <p>“{q.answer}”</p>
                      {q.unlocksRule && (
                        <div className="db-rule-unlock">
                          <Sparkles size={13} />
                          <span>Added to Requirements: {q.unlocksRule}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {subTab === 'reqs' && (
        <div className="db-reqs-board">
          <div className="db-req-group">
            <h4><CheckCircle2 size={14} className="db-ico-ok" /> Confirmed Rules</h4>
            <ul>
              {(sprint.initialRequirements?.confirmed || []).map((r, i) => (
                <li key={`init-${i}`}>{r}</li>
              ))}
              {unlockedRules.map((r, i) => (
                <li key={`un-${i}`} className="db-req-new">{r}</li>
              ))}
            </ul>
          </div>

          {sprint.initialRequirements?.assumptions?.length > 0 && (
            <div className="db-req-group">
              <h4><AlertTriangle size={14} className="db-ico-warn" /> Assumptions to Verify</h4>
              <ul>
                {sprint.initialRequirements.assumptions.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {sprint.initialRequirements?.openQuestions?.length > 0 && (
            <div className="db-req-group">
              <h4><HelpCircle size={14} className="db-ico-info" /> Open Questions</h4>
              <ul>
                {sprint.initialRequirements.openQuestions.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {subTab === 'sheet' && hasSheet && (
        <div className="db-sheet-panel">
          <div className="db-sheet-head">
            <FileSpreadsheet size={15} />
            <strong>{sprint.spreadsheet.filename}</strong>
            {onOpenLiveSheet && (
              <button type="button" className="db-btn-sm" onClick={onOpenLiveSheet} style={{ marginLeft: 'auto' }}>
                Open Full Spreadsheet Lab →
              </button>
            )}
          </div>
          <div className="db-table-scroll">
            <table className="db-sheet-table">
              <thead>
                <tr>
                  {sprint.spreadsheet.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sprint.spreadsheet.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => {
                      const anomaly = sprint.spreadsheet.anomalies?.find(
                        (a) => a.row === rIdx && a.col === cIdx,
                      )
                      const isSel =
                        selectedAnomaly &&
                        selectedAnomaly.row === rIdx &&
                        selectedAnomaly.col === cIdx
                      return (
                        <td
                          key={cIdx}
                          className={`${anomaly ? 'db-cell-anomaly' : ''} ${isSel ? 'selected' : ''}`}
                          onClick={() => anomaly && setSelectedAnomaly(anomaly)}
                          title={anomaly?.note}
                        >
                          {cell === '' ? <em className="db-null-cell">(blank)</em> : cell}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selectedAnomaly ? (
            <div className="db-anomaly-callout">
              <AlertTriangle size={15} />
              <span>{selectedAnomaly.note}</span>
            </div>
          ) : (
            <div className="db-anomaly-callout muted">
              Click any highlighted cell above to see why this spreadsheet breaks down at scale.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
