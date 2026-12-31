import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import {
  Award, BookOpen, ChevronLeft, ChevronRight, Download, Eye, LayoutDashboard,
  Menu, Pencil, Plus, RefreshCw, Trash2, Users, X, AlertCircle, FileText,
} from 'lucide-react'
import { useWorkspace } from './workspace'

export const buttonPrimary = 'btn btn-primary'
export const buttonSecondary = 'btn btn-secondary'

export function Shell({ children }) {
  const [menu, setMenu] = useState(false)
  const { loading, error } = useWorkspace()
  const { pathname } = useLocation()
  useEffect(() => setMenu(false), [pathname])
  const label = pathname.startsWith('/certificates') ? 'Sertifikat'
    : pathname.startsWith('/participants') ? 'Peserta' : 'Dashboard'
  const links = [
    ['/', 'Dashboard', LayoutDashboard],
    ['/certificates', 'Sertifikat', FileText],
    ['/participants', 'Peserta', Users],
  ]
  return <div className="app-shell">
    {menu && <button className="mobile-scrim" aria-label="Tutup menu" onClick={() => setMenu(false)} />}
    <aside className={`sidebar ${menu ? 'sidebar-open' : ''}`}>
      <Link to="/" className="brand">
        <span className="brand-mark"><Award size={25} strokeWidth={2.2} /></span>
        <span><strong>Certificate</strong><small>Console</small></span>
      </Link>
      <div className="sidebar-section">WORKSPACE</div>
      <nav className="nav-links" aria-label="Navigasi utama">
        {links.map(([to, name, Icon]) => <NavLink key={to} to={to} end={to === '/'}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Icon size={19} strokeWidth={1.9} />{name}
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-card">
          <span className="workspace-icon"><BookOpen size={19} /></span>
          <div><strong>Certificate workspace</strong><small>FastAPI · PostgreSQL</small></div>
        </div>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar">
        <button className="menu-toggle" aria-label="Buka menu" onClick={() => setMenu(true)}><Menu size={21} /></button>
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{label}</strong></div>
        <div className={`connection ${error ? 'connection-error' : ''}`}>
          <i />{loading ? 'Menghubungkan' : error ? 'Koneksi bermasalah' : 'API terhubung'}
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  </div>
}

export function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
    {action}
  </div>
}

export function StatePanel({ type, title, children, onRetry }) {
  const Icon = type === 'error' ? AlertCircle : type === 'loading' ? RefreshCw : FileText
  return <div className={`state-panel state-${type}`} role={type === 'error' ? 'alert' : 'status'}>
    <span className={`state-icon ${type === 'loading' ? 'animate-spin' : ''}`}><Icon size={21} /></span>
    <strong>{title}</strong><p>{children}</p>
    {onRetry && <button className={buttonSecondary} onClick={onRetry}><RefreshCw size={15} /> Coba lagi</button>}
  </div>
}

export function Dialog({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={`dialog ${wide ? 'dialog-wide' : ''}`}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="dialog-head">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      <button className="icon-btn" aria-label="Tutup" onClick={onClose}><X size={19} /></button>
    </div>
    {children}
  </dialog>
}

export function CertificateTable({ items, onPreview, onDownload, onEdit, onDelete, compact = false }) {
  const { eventMap } = useWorkspace()
  if (!items.length) return <StatePanel type="empty" title="Belum ada sertifikat">Tidak ada sertifikat yang cocok untuk ditampilkan.</StatePanel>
  return <div className="table-scroll"><table className="data-table">
    <thead><tr><th>Sertifikat / buku</th><th>Peserta</th><th>Acara</th><th className="text-right">Aksi</th></tr></thead>
    <tbody>{items.map(item => {
      const event = eventMap.get(item.event_id)
      return <tr key={item.id}>
        <td><div className="cell-title"><span className="file-tile"><FileText size={17} /></span>
          <span><strong>{item.book_title}</strong><small>#{item.id}</small></span></div></td>
        <td><Link className="person-link" to={`/participants/${encodeURIComponent(item.user_id)}`}>{item.participant_name}</Link>
          <small className="cell-sub">{item.user_id}</small></td>
        <td><span className="event-name">{event?.name || `Acara #${item.event_id}`}</span>
          {event && <span className="year-chip">{event.year}</span>}</td>
        <td><div className="row-actions">
          <button className="icon-btn" title="Preview PDF" aria-label={`Preview sertifikat ${item.id}`} onClick={() => onPreview(item)}><Eye size={17} /></button>
          <button className="icon-btn" title="Unduh PDF" aria-label={`Unduh sertifikat ${item.id}`} onClick={() => onDownload(item)}><Download size={17} /></button>
          {!compact && <>
            <button className="icon-btn" title="Edit" aria-label={`Edit sertifikat ${item.id}`} onClick={() => onEdit(item)}><Pencil size={16} /></button>
            <button className="icon-btn danger-hover" title="Hapus" aria-label={`Hapus sertifikat ${item.id}`} onClick={() => onDelete(item)}><Trash2 size={16} /></button>
          </>}
        </div></td>
      </tr>
    })}</tbody>
  </table></div>
}

export function Pagination({ page, count, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil(count / pageSize))
  return <div className="pagination">
    <span>{count ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, count)} dari ${count}` : '0 hasil'}</span>
    <div><button className="icon-btn" disabled={page <= 1} aria-label="Halaman sebelumnya" onClick={() => onChange(page - 1)}><ChevronLeft size={18} /></button>
      <strong>{page} / {pages}</strong>
      <button className="icon-btn" disabled={page >= pages} aria-label="Halaman berikutnya" onClick={() => onChange(page + 1)}><ChevronRight size={18} /></button></div>
  </div>
}

export function AddButton({ onClick }) {
  return <button className={buttonPrimary} onClick={onClick}><Plus size={17} /> Tambah sertifikat</button>
}
