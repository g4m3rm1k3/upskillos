// The Pinecrest lending system's design: the same library as Requirements Studio's example,
// so every class and component serves that PRD's stories (US) and requirements (FR).
import { docOf } from './model.js'

const a = (vis, name, type) => ({ vis, name, type })
const o = (vis, name, params, ret) => ({ vis, name, params, ret })
const v = name => ({ vis: '', name, type: '' })

export function exampleDesign() {
  return docOf({
    version: 1,
    title: 'Pinecrest lending system',
    reqProjectId: '',
    diagrams: [
      {
        id: 'd1', kind: 'class', name: 'Lending: classes',
        nodes: [
          { id: 'n1', name: 'Member', x: 40, y: 60, serves: 'US-01, FR-01, FR-03', attrs: [a('-', 'name', 'Text'), a('-', 'email', 'Email')], ops: [o('+', 'openLoans', '', 'Loan[*]'), o('+', 'canBorrow', '', 'Boolean')], note: 'canBorrow is false at 5 open loans (RULE-01).' },
          { id: 'n2', name: 'Loan', x: 380, y: 60, serves: 'US-02, FR-02, FR-04, FR-08', attrs: [a('-', 'lentOn', 'Date'), a('-', 'due', 'Date'), a('-', 'returnedOn', 'Date [0..1]')], ops: [o('+', 'isOverdue', 'today: Date', 'Boolean'), o('+', 'close', 'on: Date', 'Fine [0..1]')], note: 'due is lentOn + 21 days (RULE-02).' },
          { id: 'n3', name: 'Copy', x: 740, y: 60, serves: 'US-02, US-06', attrs: [a('-', 'barcode', 'Text'), a('-', 'status', 'CopyStatus')], ops: [] },
          { id: 'n4', name: 'Title', x: 740, y: 330, serves: 'US-05, FR-06', attrs: [a('-', 'isbn', 'Text'), a('-', 'name', 'Text')], ops: [] },
          { id: 'n5', name: 'Fine', x: 380, y: 330, serves: 'FR-09', attrs: [a('-', 'amount', 'Money'), a('-', 'paid', 'Boolean')], ops: [] },
          { id: 'n6', name: 'CopyStatus', stereo: 'enumeration', x: 1060, y: 60, attrs: [v('Available'), v('OnLoan'), v('Overdue'), v('Lost')], ops: [] },
          { id: 'n7', name: 'Notifier', stereo: 'interface', x: 40, y: 330, serves: 'US-04', attrs: [], ops: [o('+', 'remind', 'member: Member, loan: Loan', '')] },
          { id: 'n8', name: 'EmailNotifier', x: 40, y: 540, serves: 'FR-05', attrs: [], ops: [o('+', 'remind', 'member: Member, loan: Loan', '')] },
        ],
        edges: [
          { id: 'e1', from: 'n1', to: 'n2', kind: 'association', label: 'holds', fromMult: '1', toMult: '0..5' },
          { id: 'e2', from: 'n2', to: 'n3', kind: 'association', label: 'lends', fromMult: '0..1', toMult: '1' },
          { id: 'e3', from: 'n4', to: 'n3', kind: 'association', label: 'has', fromMult: '1', toMult: '1..*' },
          { id: 'e4', from: 'n2', to: 'n5', kind: 'composition', label: '', fromMult: '1', toMult: '0..1' },
          { id: 'e5', from: 'n3', to: 'n6', kind: 'dependency', label: 'say where it is', fromMult: '', toMult: '' },
          { id: 'e6', from: 'n8', to: 'n7', kind: 'realization', label: '', fromMult: '', toMult: '' },
          { id: 'e7', from: 'n7', to: 'n2', kind: 'dependency', label: 'read the due date', fromMult: '', toMult: '' },
        ],
      },
      {
        id: 'd2', kind: 'component', name: 'System: components',
        nodes: [
          { id: 'n9', name: 'Desk app', stereo: 'component', x: 40, y: 60, does: 'Librarians lend and return copies by scanning them, and register members.', tech: 'Browser app', serves: 'US-01, US-02, US-06' },
          { id: 'n10', name: 'Member site', stereo: 'component', x: 40, y: 260, does: 'Members sign in and see their loans and due dates.', tech: 'Browser app', serves: 'US-03' },
          { id: 'n11', name: 'Lending API', stereo: 'component', x: 380, y: 150, does: 'Records loans, returns and fines, and enforces the loan limit and period.', tech: 'Web server', serves: 'FR-01, FR-02, FR-03, FR-04, FR-08, FR-09' },
          { id: 'n12', name: 'Library database', stereo: 'store', x: 720, y: 150, does: 'Members, copies, titles, loans and fines: the one record across both branches.', tech: 'SQLite (Schema Studio design)', serves: '' },
          { id: 'n13', name: 'Reminder job', stereo: 'component', x: 720, y: 360, does: 'Each morning, finds loans due in 3 days and reminds their members.', tech: 'Scheduled task', serves: 'US-04, FR-05' },
          { id: 'n14', name: 'Email service', stereo: 'external', x: 1040, y: 360, does: 'Delivers email. Run by another company.', tech: '', serves: '' },
          { id: 'n15', name: 'Quarterly report', stereo: 'component', x: 1040, y: 150, does: 'Counts loans per title each quarter for the director.', tech: 'SQL query', serves: 'US-05, FR-06' },
        ],
        edges: [
          { id: 'e8', from: 'n9', to: 'n11', kind: 'uses', label: 'HTTPS: lend, return, register', fromMult: '', toMult: '' },
          { id: 'e9', from: 'n10', to: 'n11', kind: 'uses', label: 'HTTPS: my loans', fromMult: '', toMult: '' },
          { id: 'e10', from: 'n11', to: 'n12', kind: 'dataflow', label: 'loans, returns, fines', fromMult: '', toMult: '' },
          { id: 'e11', from: 'n12', to: 'n13', kind: 'dataflow', label: 'loans due soon', fromMult: '', toMult: '' },
          { id: 'e12', from: 'n13', to: 'n14', kind: 'uses', label: 'send email', fromMult: '', toMult: '' },
          { id: 'e13', from: 'n12', to: 'n15', kind: 'dataflow', label: 'loans per title', fromMult: '', toMult: '' },
        ],
      },
    ],
  })
}
