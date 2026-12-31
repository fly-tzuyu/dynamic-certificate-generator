import test from 'node:test'
import assert from 'node:assert/strict'
import { participantSuggestions } from '../src/participants.js'

const certificates = [
  { id: 1, user_id: 'u1', participant_name: 'Andi' },
  { id: 2, user_id: 'u1', participant_name: 'Andi' },
  { id: 3, user_id: 'u2', participant_name: 'Andi' },
  { id: 4, user_id: 'u3', participant_name: 'Bunga' },
]

test('suggestions group certificates by user ID and keep same-name participants distinct', () => {
  assert.deepEqual(participantSuggestions(certificates, ' anDI '), [
    { id: 'u2', name: 'Andi' }, { id: 'u1', name: 'Andi' },
  ])
})

test('empty and unmatched searches allow manual entry', () => {
  assert.deepEqual(participantSuggestions(certificates, ''), [])
  assert.deepEqual(participantSuggestions(certificates, 'Citra'), [])
})

test('uses the latest name for a user ID and limits suggestions', () => {
  const records = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, user_id: `u${i}`, participant_name: `Nama ${i}` }))
  records.push({ id: 20, user_id: 'u0', participant_name: 'Nama Baru' })
  const suggestions = participantSuggestions(records, 'Nama')
  assert.equal(suggestions.length, 8)
  assert.deepEqual(suggestions[0], { id: 'u0', name: 'Nama Baru' })
})
