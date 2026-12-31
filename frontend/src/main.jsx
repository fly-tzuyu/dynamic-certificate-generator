import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'
import { api } from './api'
import { Shell } from './components'
import { CertificateForm, DeleteDialog, PreviewDialog } from './dialogs'
import { Certificates, Dashboard, ParticipantDetail, Participants } from './pages'
import { WorkspaceProvider, useWorkspace } from './workspace'
import './styles.css'

function App() {
  const { refresh } = useWorkspace()
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState(null)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(timer)
  }, [notice])
  const close = () => setModal(null)
  function completed(message) { close(); refresh(); setNotice({ message }) }
  async function download(item) {
    try {
      const blob = await api.pdf(item.id, 'download')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = `certificate-${item.id}.pdf`
      document.body.appendChild(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      setNotice({ message: 'Unduhan PDF dimulai.' })
    } catch (err) { setNotice({ message: err.message, error: true }) }
  }
  const actions = {
    onPreview: item => setModal({ type: 'preview', item }),
    onDownload: download,
    onEdit: item => setModal({ type: 'edit', item }),
    onDelete: item => setModal({ type: 'delete', item }),
  }
  return <Shell>
    <Routes>
      <Route path="/" element={<Dashboard actions={actions} />} />
      <Route path="/certificates" element={<Certificates actions={actions} />} />
      <Route path="/participants" element={<Participants />} />
      <Route path="/participants/:userId" element={<ParticipantDetail actions={actions} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    {modal?.type === 'edit' && <CertificateForm key={modal.item?.id || 'new'} item={modal.item}
      onClose={close} onSaved={() => completed(modal.item ? 'Sertifikat berhasil diperbarui.' : 'Sertifikat berhasil ditambahkan.')} />}
    {modal?.type === 'delete' && <DeleteDialog item={modal.item} onClose={close}
      onDeleted={() => completed('Sertifikat berhasil dihapus.')} />}
    {modal?.type === 'preview' && <PreviewDialog item={modal.item} onClose={close} onDownload={download} />}
    {notice && <div className={`toast ${notice.error ? 'toast-error' : ''}`} role={notice.error ? 'alert' : 'status'}>
      {notice.error ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
      <span>{notice.message}</span><button className="icon-btn" aria-label="Tutup notifikasi" onClick={() => setNotice(null)}><X size={16} /></button>
    </div>}
  </Shell>
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter><WorkspaceProvider><App /></WorkspaceProvider></BrowserRouter>,
)
