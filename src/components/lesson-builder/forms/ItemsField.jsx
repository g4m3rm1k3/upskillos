// The run of text, pictures, visualizations and callouts that makes up a section, in page order.

import { lazy, Suspense, useState } from 'react'
import LiveSvgPreview from '../blocks/LiveSvgPreview.jsx'
import { newItem, newNotebook } from '../state/lessonState'
import { Button, ItemButtons, Labelled, TextArea } from './controls.jsx'
import Form, { splitParagraphs } from './Form.jsx'
import RawData from './RawData.jsx'
import { CALLOUT_TYPES, PYTHON_CELLS } from './sectionForms.js'

const SvgSourceEditor = lazy(() => import('../blocks/SvgSourceEditor.jsx'))
const VizSourceEditor = lazy(() => import('../blocks/VizSourceEditor.jsx'))

const NAMES = { prose: 'Text', image: 'Picture', viz: 'Visualization', callout: 'Callout', other: 'Other' }

const IMAGE_FIELDS = [
  { key: 'importPath', label: 'File, from the lesson’s folder', kind: 'code', placeholder: '../diagrams/my-diagram.svg' },
  { key: 'alt', label: 'What it shows, for people who can’t see it', kind: 'text' },
  { key: 'caption', label: 'Caption', kind: 'text' },
]
const VIZ_FIELDS = [
  { key: 'vizId', label: 'Visualization id', kind: 'code', placeholder: 'LALesson01_Vectors' },
  { key: 'title', label: 'Title', kind: 'text' },
  { key: 'caption', label: 'Caption', kind: 'text' },
  { key: 'mathBridge', label: 'How it connects to the math', kind: 'prose' },
]
const CALLOUT_FIELDS = [
  { key: 'calloutType', label: 'Kind', kind: 'select', options: CALLOUT_TYPES },
  { key: 'title', label: 'Title', kind: 'text' },
  { key: 'body', label: 'Text', kind: 'prose' },
]
const NOTEBOOK_CELLS = { ...PYTHON_CELLS, key: 'initialCells' }

function ProseItem({ item, onChange }) {
  // Splitting the text into paragraphs and joining it again gives back what was typed.
  return <TextArea aria-label="Text" value={item.paragraphs.join('\n\n')} onChange={text => onChange({ paragraphs: splitParagraphs(text) })} />
}

function ImageItem({ item, onChange, courseId }) {
  const [editing, setEditing] = useState(false)
  const folder = `src/courses/${courseId}/diagrams`
  const file = item.importPath && `${folder}/${item.importPath.split('/').pop()}`
  const openScratchpad = () => window.dispatchEvent(new CustomEvent('oc-open-scratchpad', { detail: { dir: folder, ...(file && { filePath: file }) } }))
  return (
    <div className="space-y-3">
      <Form fields={IMAGE_FIELDS} value={item} onChange={onChange} />
      {import.meta.env.DEV && file && <LiveSvgPreview path={file} />}
      <div className="flex gap-2">
        <Button onClick={openScratchpad}>Draw in the Scratchpad</Button>
        <Button disabled={!file} onClick={() => setEditing(true)}>Edit the SVG</Button>
      </div>
      {editing && <Suspense fallback={null}><SvgSourceEditor filePath={file} onClose={() => setEditing(false)} /></Suspense>}
    </div>
  )
}

function VizItem({ item, onChange, courseId }) {
  const [editing, setEditing] = useState(false)
  const isNotebook = Array.isArray(item.props.initialCells)
  return (
    <div className="space-y-4">
      <Form fields={VIZ_FIELDS} value={item} onChange={onChange} />
      {isNotebook
        ? <Form fields={[NOTEBOOK_CELLS]} value={item.props} onChange={props => onChange({ props })} />
        : <RawData label="Settings (JSON)" value={item.props} onChange={props => onChange({ props })} />}
      {item.vizId && !isNotebook && <Button onClick={() => setEditing(true)}>Edit its code</Button>}
      {editing && <Suspense fallback={null}><VizSourceEditor vizId={item.vizId} courseId={courseId} onClose={() => setEditing(false)} /></Suspense>}
    </div>
  )
}

const ITEM_FORMS = {
  prose: ProseItem,
  image: ImageItem,
  viz: VizItem,
  callout: ({ item, onChange }) => <Form fields={CALLOUT_FIELDS} value={item} onChange={onChange} />,
  other: ({ item, onChange }) => <RawData label="Data (JSON)" value={item.data} onChange={data => onChange({ data })} />,
}

const ADDABLE = {
  blocks: ['prose', 'image', 'viz', 'callout'],
  children: ['viz'],
}

export default function ItemsField({ section, list, courseId, dispatch }) {
  const items = section[list]
  const place = { sectionId: section._id, list }
  const add = item => dispatch({ type: 'ADD_ITEM', ...place, item })
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const ItemForm = ITEM_FORMS[item.type]
        const at = { ...place, itemId: item._id }
        return (
          <section key={item._id} aria-label={NAMES[item.type]} className="rounded-lg border border-app-line bg-app-panel">
            <header className="flex items-center justify-between border-b border-app-line px-3 py-1">
              <span className="text-xs font-medium text-app-muted">{item.type === 'other' && item.data?.type ? item.data.type : NAMES[item.type]}</span>
              <ItemButtons
                name={NAMES[item.type].toLowerCase()} index={index} count={items.length}
                onMove={by => dispatch({ type: 'MOVE_ITEM', ...at, by })}
                onRemove={() => dispatch({ type: 'REMOVE_ITEM', ...at })}
              />
            </header>
            <div className="p-3">
              <ItemForm item={item} courseId={courseId} onChange={updates => dispatch({ type: 'UPDATE_ITEM', ...at, updates })} />
            </div>
          </section>
        )
      })}
      <div className="flex flex-wrap gap-2">
        {ADDABLE[list].map(type => <Button key={type} onClick={() => add(newItem(type))}>+ {NAMES[type]}</Button>)}
        <Button onClick={() => add(newNotebook())}>+ Python notebook</Button>
      </div>
    </div>
  )
}

/** Older sections keep their text apart from their visualizations. */
export function ProseField({ section, onChange }) {
  return (
    <Labelled label="Text. A blank line starts a new paragraph.">
      <TextArea value={(section.prose ?? []).join('\n\n')} onChange={text => onChange({ prose: splitParagraphs(text) })} />
    </Labelled>
  )
}
