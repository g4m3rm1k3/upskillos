import { describe, expect, it } from 'vitest'
import { closeTo, crudMatrix, crudWords, impliedCrud, mappingIssues, renameThing, thingKey } from './mapping.js'
import { rolesToScratch, scratchOf, sendToScratch } from './scratch.js'
import { newColumn, newTable } from './model.js'

const st = (text, ...touches) => ({ text, data: '', attrs: '', touches: touches.map(([thing, crud]) => ({ thing, crud: crud.split('') })) })
const data = processes => ({ processes, candidates: [] })
const design = (tables = []) => ({ tables })
const texts = issues => issues.map(x => x.text)

describe('the process data map', () => {
  it('treats spellings of one thing as one', () => {
    expect(thingKey('Menu items')).toBe(thingKey('menu_item'))
    expect(thingKey('MenuItem')).toBe('menuitem')
    expect(thingKey('Address')).toBe('address')
  })

  it('reads the verbs of a step', () => {
    expect([...impliedCrud('The receptionist finds the owner, or registers them')].sort()).toEqual(['C', 'R'])
    expect([...impliedCrud('They mark it received and add the quantity to the stock')]).toEqual(['U'])
    expect([...impliedCrud('The manager cancels the order')]).toEqual(['D'])
    expect(crudWords(['R', 'C'])).toBe('creates and reads')
  })

  it('builds the process × thing table', () => {
    const m = crudMatrix(data([
      { name: 'Order', steps: [st('Place an order', ['Order', 'C'], ['Customer', 'R'])] },
      { name: 'Sign up', steps: [st('Register', ['customers', 'C'])] },
    ]))
    expect(m.things).toEqual(['Order', 'Customer'])
    expect(m.rows).toEqual([{ process: 'P1 Order', cells: ['C', 'R'] }, { process: 'P2 Sign up', cells: ['', 'C'] }])
  })

  it('finds things never created, never used, and used before they are created', () => {
    const issues = texts(mappingIssues(design(), data([
      { name: 'A', steps: [st('Look up the order', ['Order', 'R']), st('Create the order', ['Order', 'C'])] },
      { name: 'B', steps: [st('Show the menu', ['Menu', 'R']), st('Create a note', ['Note', 'C'])] },
    ])))
    expect(issues.some(t => t.startsWith('Nothing creates Menu'))).toBe(true)
    expect(issues.some(t => t.startsWith('Note is created but never read'))).toBe(true)
    expect(issues).toContain('P1 step 1 uses Order before step 2 creates it.')
    expect(issues.some(t => t.startsWith('Nothing creates Order'))).toBe(false)
  })

  it('hints at attributes, crowded steps, words that disagree and untouched tables', () => {
    const t = newTable('customer', 0, 0)
    t.columns.push(newColumn('phone'))
    const issues = mappingIssues(design([t, newTable('audit', 0, 0)]), data([
      { name: 'A', steps: [
        st('Record the customer', ['Customer', 'C'], ['phone', 'C']),
        st('Look at everything', ['Customer', 'R'], ['W', 'R'], ['X', 'R'], ['Y', 'R']),
        st('Delete the customer', ['Customer', 'R']),
      ] },
    ]))
    const all = texts(issues)
    expect(all.some(x => x.includes('“phone” looks like an attribute'))).toBe(true)
    expect(all).toContain('P1 step 2 touches 4 things; consider splitting it into smaller steps.')
    expect(all.some(x => x.startsWith('P1 step 3 sounds like it deletes'))).toBe(true)
    expect(all).toContain('No process touches the table audit.')
    expect(issues.find(x => x.text.startsWith('P1 step 3')).step).toBe(2)
  })
})

describe('spellings of a thing', () => {
  it('spots a near miss but leaves short and different names alone', () => {
    expect(closeTo('Cusomer', ['Address', 'Customer'])).toBe('Customer')
    expect(closeTo('Customers', ['Customer'])).toBe('')
    expect(closeTo('Pet', ['Vet'])).toBe('')
    expect(closeTo('Stock item', ['Stock order'])).toBe('')
  })

  it('warns about two spellings, and Rename everywhere merges them', () => {
    const d = data([{ name: 'A', steps: [
      { ...st('Record the customer', ['Cusomer', 'C'], ['Address', 'R']), attrsFor: 'Cusomer' },
      st('Look up the customer', ['Customer', 'R'], ['Cusomer', 'U']),
    ] }])
    expect(texts(mappingIssues(design(), d))).toContain('“Customer” and “Cusomer” look like the same thing spelled two ways. Pick one, or use Rename everywhere on the one that’s wrong.')
    const fixed = renameThing(d, 'Cusomer', 'Customer')
    expect(fixed.processes[0].steps[0].touches.map(t => t.thing)).toEqual(['Customer', 'Address'])
    expect(fixed.processes[0].steps[0].attrsFor).toBe('Customer')
    expect(fixed.processes[0].steps[1].touches).toEqual([{ thing: 'Customer', crud: ['R', 'U'] }])
    expect(texts(mappingIssues(design(), fixed)).some(t => t.includes('spelled two ways'))).toBe(false)
  })
})

describe('sending to Scratch', () => {
  it('adds new items with where they came from, and skips repeats and existing columns', () => {
    const t = newTable('owner', 0, 0)
    t.columns.push(newColumn('phone'))
    let d = { tables: [t] }
    let res = sendToScratch(d, [{ name: 'owner name', group: 'Owner', from: 'P1 step 1' }, { name: 'phone', group: 'Owner', from: 'P1 step 1' }])
    expect(res.added).toBe(1)
    expect(res.skipped).toBe(1)
    expect(scratchOf(res.design).items[0]).toMatchObject({ name: 'owner name', group: 'Owner', from: 'P1 step 1' })
    res = sendToScratch(res.design, [{ name: 'Owner Name', group: 'owners', from: 'P2 step 1' }])
    expect(res.added).toBe(0)
  })

  it('sends the roles: a Role group, and the roles as sheet rows when the sheet is blank', () => {
    const roles = [{ role: 'Clerk', for: ['Front desk'] }, { role: 'Manager', for: [] }, { role: '' }]
    const res = rolesToScratch({ tables: [] }, roles)
    const s = scratchOf(res.design)
    expect(s.items.map(i => `${i.group}: ${i.name}`)).toEqual(['Role: role name'])
    expect(s.items[0].note).toBe('The roles: Clerk, Manager')
    expect(s.sheet).toEqual({ headings: ['role name', 'for'], rows: [['Clerk', 'Front desk'], ['Manager', '']] })
    const again = rolesToScratch(res.design, roles)
    expect([again.added, again.rows]).toEqual([0, 0])
  })
})
