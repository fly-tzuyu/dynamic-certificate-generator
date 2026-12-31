export function participantSuggestions(certificates, query) {
  const search = query.trim().toLocaleLowerCase('id')
  if (!search) return []

  const participants = new Map()
  for (const certificate of [...certificates].sort((a, b) => b.id - a.id)) {
    const id = certificate.user_id?.trim()
    const name = certificate.participant_name?.trim()
    if (id && name && !participants.has(id)) participants.set(id, { id, name })
  }
  return [...participants.values()]
    .filter(person => person.name.toLocaleLowerCase('id').includes(search))
    .slice(0, 8)
}
