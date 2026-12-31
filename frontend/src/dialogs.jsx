import { useEffect, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { api } from './api'
import { buttonPrimary, buttonSecondary, Dialog, StatePanel } from './components'
import { ParticipantNameField } from './ParticipantNameField'
import { useWorkspace } from './workspace'

export function CertificateForm({ item, onClose, onSaved }) {
  const { events, certificates } = useWorkspace()
  const [form, setForm] = useState({
    event_id: item?.event_id ? String(item.event_id) : '',
    user_id: item?.user_id || '',
    participant_name: item?.participant_name || '',
    book_title: item?.book_title || '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const change = e => {
    if (e.target.name === 'user_id') setSelectedId(null)
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }
  function changeName(name) {
    setForm(prev => ({ ...prev, participant_name: name, user_id: selectedId ? '' : prev.user_id }))
    setSelectedId(null)
  }
  function selectParticipant(person) {
    setForm(prev => ({ ...prev, participant_name: person.name, user_id: person.id }))
    setSelectedId(person.id)
  }
  async function submit(e) {
    e.preventDefault()
    const eventId = Number(form.event_id)
    if (!Number.isSafeInteger(eventId) || eventId < 1) {
      setError('Pilih acara yang valid.')
      return
    }
    const payload = {
      event_id: eventId, user_id: form.user_id.trim(),
      participant_name: form.participant_name.trim(), book_title: form.book_title.trim(),
    }
    if (!payload.user_id || !payload.participant_name || !payload.book_title) {
      setError('Semua kolom wajib diisi.')
      return
    }
    setBusy(true); setError('')
    try {
      if (item) await api.update(item.id, payload)
      else await api.create(payload)
      onSaved()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <Dialog title={item ? 'Edit sertifikat' : 'Tambah sertifikat'}
    subtitle="Isi data sertifikat dan pilih acara." onClose={busy ? () => {} : onClose}>
    <form onSubmit={submit} className="dialog-body form-stack">
      <ParticipantNameField value={form.participant_name} certificates={certificates}
        onChange={changeName} onSelect={selectParticipant} />
      <label>User ID<input name="user_id" value={form.user_id} onChange={change} maxLength={100} required placeholder="ID unik peserta" /></label>
      <label>Judul buku<input name="book_title" value={form.book_title} onChange={change} maxLength={255} required placeholder="Judul buku" /></label>
      <label>Acara<select name="event_id" value={form.event_id} onChange={change} required>
        <option value="">Pilih acara</option>
        {item && !events.some(e => e.id === item.event_id) && <option value={item.event_id}>Acara #{item.event_id}</option>}
        {events.map(event => <option key={event.id} value={event.id}>{event.name} · {event.year}</option>)}
      </select></label>
      {!events.length && <p className="form-hint">Belum ada acara di database.</p>}
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="dialog-actions"><button type="button" className={buttonSecondary} onClick={onClose} disabled={busy}>Batal</button>
        <button className={buttonPrimary} disabled={busy || !events.length}>{busy ? 'Menyimpan...' : 'Simpan sertifikat'}</button></div>
    </form>
  </Dialog>
}

export function DeleteDialog({ item, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    setBusy(true); setError('')
    try { await api.remove(item.id); onDeleted() }
    catch (err) { setError(err.message); setBusy(false) }
  }
  return <Dialog title="Hapus sertifikat?" subtitle="Tindakan ini tidak dapat dibatalkan." onClose={busy ? () => {} : onClose}>
    <div className="dialog-body">
      <p className="delete-copy">Sertifikat <strong>{item.book_title}</strong> milik <strong>{item.participant_name}</strong> akan dihapus.</p>
      {error && <div className="inline-error" role="alert">{error}</div>}
      <div className="dialog-actions"><button className={buttonSecondary} onClick={onClose} disabled={busy}>Batal</button>
        <button className="btn btn-danger" onClick={remove} disabled={busy}><Trash2 size={16} />{busy ? 'Menghapus...' : 'Hapus sertifikat'}</button></div>
    </div>
  </Dialog>
}

export function PreviewDialog({ item, onClose, onDownload }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl
    api.pdf(item.id, 'preview', controller.signal).then(blob => {
      if (!controller.signal.aborted) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl) }
    }).catch(err => { if (err.name !== 'AbortError') setError(err.message) })
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [item.id])
  return <Dialog title="Preview sertifikat" subtitle={item.book_title} onClose={onClose} wide>
    <div className="preview-body">
      {error ? <StatePanel type="error" title="PDF tidak dapat dimuat">{error}</StatePanel>
        : url ? <iframe src={url} title="Preview PDF sertifikat" className="pdf-frame" />
        : <StatePanel type="loading" title="Menyiapkan PDF">Mohon tunggu sebentar.</StatePanel>}
    </div>
    <div className="dialog-actions preview-actions"><button className={buttonSecondary} onClick={onClose}>Tutup</button>
      <button className={buttonPrimary} onClick={() => onDownload(item)}><Download size={16} /> Unduh PDF</button></div>
  </Dialog>
}
