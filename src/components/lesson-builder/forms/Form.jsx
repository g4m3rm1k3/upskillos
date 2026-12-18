// Draws the fields described in sectionForms.js and reports each change as a new value.

import { useState } from 'react'
import CodeField from '../CodeField.jsx'
import Choices from './Choices.jsx'
import { INPUT, Labelled, TextArea } from './controls.jsx'
import ListField from './ListField.jsx'
import { texError } from './texError.js'

const asText = value => (Array.isArray(value) ? value.join('\n\n') : String(value ?? ''))

function TextField({ field, value, onChange }) {
  const mono = field.kind === 'code' ? 'font-mono' : ''
  return <input value={asText(value)} placeholder={field.placeholder} onChange={event => onChange(event.target.value)} className={`${INPUT} ${mono}`} />
}

function NumberField({ value, onChange }) {
  const change = event => onChange(event.target.value === '' ? '' : Number(event.target.value))
  return <input type="number" value={value ?? ''} onChange={change} className={`${INPUT} max-w-32`} />
}

function SelectField({ field, value, onChange }) {
  const options = field.options.map(option => (Array.isArray(option) ? option : [option, option]))
  // A lesson may use a value this list doesn't have. It is kept, and offered.
  if (value && !options.some(([key]) => key === value)) options.push([value, value])
  return (
    <select value={value ?? options[0][0]} onChange={event => onChange(event.target.value)} className={`${INPUT} max-w-60`}>
      {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  )
}

/** Markdown. Some lessons keep it as a list of paragraphs, and then it stays one. */
function ProseField({ field, value, onChange }) {
  const change = text => onChange(Array.isArray(value) ? splitParagraphs(text) : text)
  return <TextArea value={asText(value)} placeholder={field.placeholder} onChange={change} />
}

function LatexField({ field, value, onChange }) {
  const error = texError(value)
  return (
    <>
      <TextArea value={asText(value)} placeholder={field.placeholder} onChange={onChange} className="font-mono" spellCheck={false} />
      {error && <span className="text-xs text-app-error">{error}</span>}
    </>
  )
}

export function splitParagraphs(text) {
  return text === '' ? [] : text.split(/\n[ \t]*\n/)
}

/** A list typed as text. What was typed is kept while typing, so a trailing comma or line survives. */
function SplitField({ field, value, onChange, separator, join }) {
  const items = Array.isArray(value) ? value : value ? [value] : []
  const [typed, setTyped] = useState(null)
  const change = text => {
    setTyped(text)
    onChange(text.split(separator).map(item => item.trim()).filter(Boolean))
  }
  const shared = { value: typed ?? items.join(join), placeholder: field.placeholder, onBlur: () => setTyped(null) }
  return join === '\n'
    ? <TextArea {...shared} onChange={change} />
    : <input {...shared} onChange={event => change(event.target.value)} className={INPUT} />
}

const FIELD_KINDS = {
  text: TextField,
  code: TextField,
  number: NumberField,
  select: SelectField,
  prose: ProseField,
  latex: LatexField,
  lines: props => <SplitField {...props} separator={'\n'} join={'\n'} />,
  tags: props => <SplitField {...props} separator="," join=", " />,
  program: ({ field, value, onChange }) => <CodeField value={value} language={field.language} onChange={onChange} />,
}

function FieldRow({ field, value, onChange }) {
  const set = next => onChange({ ...value, [field.key]: next })
  if (field.kind === 'list') return <ListField field={field} items={value[field.key] ?? []} onChange={set} />
  if (field.kind === 'choices') return <Choices label={field.label} question={value} onChange={onChange} />
  const Field = FIELD_KINDS[field.kind]
  return (
    <Labelled label={field.label}>
      <Field field={field} value={value[field.key]} onChange={set} />
    </Labelled>
  )
}

export default function Form({ fields, value, onChange }) {
  const shown = fields.filter(field => !field.when || field.when(value))
  return (
    <div className="space-y-4">
      {shown.map(field => <FieldRow key={`${field.key}-${field.kind}`} field={field} value={value} onChange={onChange} />)}
    </div>
  )
}
