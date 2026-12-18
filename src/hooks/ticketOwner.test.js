import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { closingFields, isTicketOwner, OWNER_UID, TICKET_COLLECTIONS } from './ticketOwner.js'

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')

describe('isTicketOwner', () => {
  it('is true only for the owner account', () => {
    expect(isTicketOwner({ uid: OWNER_UID })).toBe(true)
    expect(isTicketOwner({ uid: 'someone-else' })).toBe(false)
  })

  it('is false when nobody is signed in', () => {
    expect(isTicketOwner(null)).toBe(false)
    expect(isTicketOwner(undefined)).toBe(false)
    expect(isTicketOwner({})).toBe(false)
  })
})

describe('closingFields', () => {
  it('records who closed the ticket and when', () => {
    const when = { marker: 'server time' }
    expect(closingFields({ uid: OWNER_UID, displayName: 'Mike' }, when)).toEqual({
      status: 'closed',
      closedAt: when,
      closedByUid: OWNER_UID,
      closedByName: 'Mike',
    })
  })

  it('never leaves the closer unnamed', () => {
    expect(closingFields({ uid: OWNER_UID, displayName: null }, 0).closedByName).toBe('Owner')
  })
})

describe('firestore.rules agrees with the client', () => {
  it('names the same owner account', () => {
    expect(rules).toContain(`request.auth.uid == '${OWNER_UID}'`)
  })

  it('lets a close change exactly the fields closingFields writes', () => {
    const match = rules.match(/hasOnly\(\[([^\]]+)\]\)/)
    expect(match, 'hasOnly([...]) in isOwnerClosingTicket').not.toBeNull()
    const allowed = match[1].split(',').map(k => k.trim().replace(/'/g, '')).sort()
    expect(allowed).toEqual(Object.keys(closingFields({ uid: 'x' }, 0)).sort())
  })

  it('allows closing in every ticket collection, and deleting in none', () => {
    for (const name of Object.values(TICKET_COLLECTIONS)) {
      const block = rules.split(`match /${name}/{`)[1]?.split('\n    }')[0]
      expect(block, name).toBeDefined()
      expect(block, name).toContain('allow update: if isOwnerClosingTicket();')
      expect(block, name).toContain('allow delete: if false;')
    }
  })
})
