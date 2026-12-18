// Who may close a ticket, and what closing one writes.
//
// A ticket is a public `bugs` or `suggestions` document (see useReportBug.js and
// useSuggestions.js). Anyone signed in can open one; only the app's owner can close it.
// firestore.rules enforces the same thing on the server, with the same user ID as
// OWNER_UID below: ticketOwner.test.js fails if the two ever differ.

// The owner's Firebase Authentication user ID (not a secret: it only names an account).
export const OWNER_UID = 'REPLACE_WITH_OWNER_UID'

export function isTicketOwner(user) {
  return Boolean(user?.uid) && user.uid === OWNER_UID
}

// The exact fields a close adds. firestore.rules accepts an update only if it changes
// these four and nothing else, so the opener's uid, name and text can never be edited.
export function closingFields(user, timestamp) {
  return {
    status: 'closed',
    closedAt: timestamp,
    closedByUid: user.uid,
    closedByName: user.displayName || 'Owner',
  }
}

// Firestore collection that holds each kind of ticket on the Feedback board.
export const TICKET_COLLECTIONS = { bug: 'bugs', suggestion: 'suggestions' }
