import { REFERENCE_ITEMS } from '../../data/referenceRegistry.js'
import LabelledMenu from './LabelledMenu.jsx'

// The top bar's door to the reference pages. Picking one sends 'oc-open-reference'; AppShell owns the
// overlay that opens over the page.
export default function ReferencesMenu() {
  return (
    <LabelledMenu
      tour="references"
      label="References"
      emoji="📚"
      title="Look something up"
      more="Look up formulas, HTML, symbols and more without leaving your page."
      items={REFERENCE_ITEMS}
      onPick={(item) => window.dispatchEvent(new CustomEvent('oc-open-reference', { detail: { key: item.key } }))}
    />
  )
}
