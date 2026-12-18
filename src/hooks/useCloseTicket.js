import { useCallback } from 'react'
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext.jsx'
import { closingFields, isTicketOwner, TICKET_COLLECTIONS } from './ticketOwner.js'

// Closes a ticket on the Feedback board, recording who closed it and when.
// `canClose` is true only for the owner; the database refuses anyone else anyway.
export function useCloseTicket() {
  const { user } = useAuth()
  const canClose = isTicketOwner(user)

  const close = useCallback(async (item) => {
    if (!canClose) throw new Error('Only the owner can close tickets.')
    const collectionName = TICKET_COLLECTIONS[item.kind]
    if (!collectionName) throw new Error(`Unknown ticket kind: ${item.kind}`)
    await updateDoc(doc(db, collectionName, item.id), closingFields(user, serverTimestamp()))
  }, [canClose, user])

  return { close, canClose }
}
