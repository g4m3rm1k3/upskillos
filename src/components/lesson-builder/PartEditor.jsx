// The middle column: the form for the part of the lesson that is selected.

import Form from './forms/Form.jsx'
import ItemsField, { ProseField } from './forms/ItemsField.jsx'
import { Button } from './forms/controls.jsx'
import { CALLOUTS, EQUATIONS, HOOK, IDENTITY, SECTION_FORMS } from './forms/sectionForms.js'
import { FIXED_PARTS } from './LessonOutline.jsx'
import { sectionInfo } from './state/sectionTypes'

const MENTAL_MODEL = [{ key: 'mentalModel', label: 'Short statements to remember', kind: 'list', item: 'statement', blank: '' }]

function changedFields(before, after) {
  return Object.keys(after).filter(key => after[key] !== before[key])
}

/** Intuition, math and rigor: text, pictures and visualizations, then callouts. */
function ContentSection({ section, courseId, dispatch }) {
  const update = updates => dispatch({ type: 'UPDATE_SECTION', id: section._id, updates })
  const fields = section.type === 'math' ? [EQUATIONS, CALLOUTS] : [CALLOUTS]
  const items = { section, courseId, dispatch }
  return (
    <div className="space-y-6">
      {section.blocks ? <ItemsField {...items} list="blocks" /> : (
        <>
          <ProseField section={section} onChange={update} />
          {section.type !== 'math' && (
            <p className="text-sm text-app-muted">
              The visualizations below come after all of the text.{' '}
              <Button onClick={() => dispatch({ type: 'CONVERT_TO_BLOCKS', sectionId: section._id })}>Mix text and pictures</Button>
            </p>
          )}
          <ItemsField {...items} list="children" />
        </>
      )}
      <Form fields={fields} value={section} onChange={update} />
    </div>
  )
}

function SectionForm({ section, courseId, dispatch }) {
  if (['intuition', 'math', 'rigor'].includes(section.type)) return <ContentSection section={section} courseId={courseId} dispatch={dispatch} />
  const change = updates => dispatch({ type: 'UPDATE_SECTION', id: section._id, updates })
  return <Form fields={SECTION_FORMS[section.type]} value={section} onChange={change} />
}

function FixedForm({ part, state, dispatch }) {
  if (part === 'mentalModel') {
    return <Form fields={MENTAL_MODEL} value={state} onChange={next => dispatch({ type: 'SET_MENTAL_MODEL', value: next.mentalModel })} />
  }
  const [fields, value, type] = part === 'hook' ? [HOOK, state.hook, 'SET_HOOK'] : [IDENTITY, state.meta, 'SET_META']
  const change = next => changedFields(value, next).forEach(key => dispatch({ type, key, value: next[key] }))
  return <Form fields={fields} value={value} onChange={change} />
}

export default function PartEditor({ part, state, dispatch }) {
  const section = state.sections.find(({ type }) => type === part)
  const fixed = FIXED_PARTS.find(({ id }) => id === part) ?? FIXED_PARTS[0]
  const { icon, label } = section ? sectionInfo(part) : fixed
  return (
    <div className="mx-auto max-w-3xl space-y-5 p-6">
      <h1 className="text-xl font-semibold text-app-text"><span aria-hidden>{icon}</span> {label}</h1>
      {section
        ? <SectionForm key={section._id} section={section} courseId={state.chapterId.replace(/-\d+$/, '')} dispatch={dispatch} />
        : <FixedForm key={fixed.id} part={fixed.id} state={state} dispatch={dispatch} />}
    </div>
  )
}
