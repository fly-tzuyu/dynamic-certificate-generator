import { useId, useMemo, useState } from 'react'
import { participantSuggestions } from './participants'

export function ParticipantNameField({ value, certificates, onChange, onSelect }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const suggestions = useMemo(() => participantSuggestions(certificates, value), [certificates, value])
  const visible = open && suggestions.length > 0

  function select(person) {
    onSelect(person)
    setOpen(false)
    setActive(-1)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && visible) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setActive(-1)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!suggestions.length) return
      event.preventDefault()
      setOpen(true)
      setActive(current => event.key === 'ArrowDown'
        ? (current + 1) % suggestions.length
        : current <= 0 ? suggestions.length - 1 : current - 1)
    } else if (event.key === 'Enter' && visible && active >= 0) {
      event.preventDefault()
      select(suggestions[active])
    }
  }

  return <div className="participant-field">
    <label htmlFor={`${id}-name`}>Nama peserta</label>
    <input id={`${id}-name`} name="participant_name" value={value} maxLength={255} required
      placeholder="Ketik nama peserta" autoComplete="off" role="combobox" aria-autocomplete="list"
      aria-expanded={visible} aria-controls={`${id}-list`}
      aria-activedescendant={visible && active >= 0 ? `${id}-option-${active}` : undefined}
      onFocus={() => setOpen(true)} onBlur={() => { setOpen(false); setActive(-1) }}
      onKeyDown={handleKeyDown} onChange={event => {
        onChange(event.target.value)
        setOpen(true)
        setActive(-1)
      }} />
    {visible && <ul id={`${id}-list`} className="participant-suggestions" role="listbox" aria-label="Saran peserta">
      {suggestions.map((person, index) => <li key={person.id} id={`${id}-option-${index}`}
        role="option" aria-selected={index === active} className={index === active ? 'selected' : ''}
        onPointerDown={event => event.preventDefault()} onClick={() => select(person)}>
        <strong>{person.name}</strong><small>User ID · {person.id}</small>
      </li>)}
    </ul>}
    <small className="form-hint">Pilih peserta yang sudah ada untuk mengisi User ID otomatis.</small>
  </div>
}
