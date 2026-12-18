import DSA02LinkedLists from './DSA02LinkedLists.jsx'

export default function DSALinkedListsLabEntry({ onBack }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'var(--app-bg)', overflow: 'hidden', zIndex: 1700 }}>
      <DSA02LinkedLists onBack={onBack} />
    </div>
  )
}
