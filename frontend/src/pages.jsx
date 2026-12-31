import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, Award, BarChart3, FileText, Layers3, Search, Users } from 'lucide-react'
import { AddButton, CertificateTable, PageHeading, Pagination, StatePanel } from './components'
import { useWorkspace } from './workspace'

const PAGE_SIZE = 10
const matches = (value, query) => String(value ?? '').toLocaleLowerCase('id').includes(query)
const recentFirst = (a, b) => b.id - a.id

function WorkspaceState() {
  const { loading, error, refresh } = useWorkspace()
  if (loading) return <StatePanel type="loading" title="Memuat workspace">Mengambil data dari backend.</StatePanel>
  if (error) return <StatePanel type="error" title="Data tidak dapat dimuat" onRetry={refresh}>{error}</StatePanel>
  return null
}

function Metric({ icon: Icon, label, value, note, tone }) {
  return <div className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon size={21} strokeWidth={1.8} /></div>
    <div className="metric-label">{label}</div>
    <div className="metric-value">{value}</div>
    <div className="metric-note">{note}</div>
  </div>
}

export function Dashboard({ actions }) {
  const { certificates, events, eventMap, loading, error } = useWorkspace()
  const unique = new Set(certificates.map(item => item.user_id)).size
  const distribution = useMemo(() => {
    const counts = new Map()
    for (const item of certificates) {
      const year = eventMap.get(item.event_id)?.year ?? 'Tanpa tahun'
      counts.set(year, (counts.get(year) || 0) + 1)
    }
    return [...counts].sort(([a], [b]) => typeof a === 'number' && typeof b === 'number'
      ? a - b : typeof a === 'number' ? -1 : 1)
  }, [certificates, eventMap])
  const max = Math.max(1, ...distribution.map(([, count]) => count))
  return <>
    <PageHeading eyebrow="OVERVIEW" title="Dashboard" description="Ringkasan penerbitan sertifikat dan aktivitas peserta." />
    {(loading || error) ? <WorkspaceState /> : <>
      <div className="metrics-grid">
        <Metric icon={Award} label="Total sertifikat" value={certificates.length.toLocaleString('id-ID')} note="Seluruh sertifikat terdaftar" tone="blue" />
        <Metric icon={Users} label="Peserta unik" value={unique.toLocaleString('id-ID')} note="Berdasarkan user ID" tone="indigo" />
        <Metric icon={Layers3} label="Acara" value={events.length.toLocaleString('id-ID')} note="Acara tersedia di database" tone="cyan" />
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading"><div><div className="eyebrow">ANALYTICS</div><h2>Distribusi per tahun</h2></div>
            <span className="panel-icon"><BarChart3 size={19} /></span></div>
          {distribution.length ? <div className="chart" role="img" aria-label={distribution.map(([year, count]) => `${year}: ${count} sertifikat`).join(', ')}>
            {distribution.map(([year, count]) => <div className="chart-column" key={year}>
              <div className="chart-track"><div className="chart-bar" style={{ height: `${Math.max(5, count / max * 100)}%` }}><span>{count}</span></div></div>
              <strong>{year}</strong>
            </div>)}
          </div> : <StatePanel type="empty" title="Belum ada distribusi">Sertifikat akan muncul setelah ditambahkan.</StatePanel>}
        </section>
        <section className="quick-panel">
          <div className="quick-art"><Award size={35} strokeWidth={1.5} /></div>
          <div className="eyebrow">AKSES CEPAT</div>
          <h2>Kelola sertifikat</h2>
          <p>Tambah sertifikat, perbarui data peserta, dan unduh PDF dari satu workspace.</p>
          <Link className="quick-link" to="/certificates">Buka daftar sertifikat <ArrowRight size={17} /></Link>
        </section>
      </div>
      <section className="panel recent-panel">
        <div className="panel-heading"><div><div className="eyebrow">TERBARU</div><h2>Sertifikat terbaru</h2></div>
          <Link className="subtle-link" to="/certificates">Lihat semua <ArrowRight size={16} /></Link></div>
        <CertificateTable items={[...certificates].sort(recentFirst).slice(0, 5)} {...actions} compact />
      </section>
    </>}
  </>
}

export function Certificates({ actions }) {
  const { certificates, events, eventMap, loading, error } = useWorkspace()
  const [search, setSearch] = useState('')
  const [year, setYear] = useState('')
  const [page, setPage] = useState(1)
  const years = [...new Set(events.map(event => event.year))].sort((a, b) => b - a)
  const query = search.trim().toLocaleLowerCase('id')
  const filtered = certificates.filter(item => {
    const event = eventMap.get(item.event_id)
    return (!year || (year === 'unknown' ? !event : String(event?.year) === year)) &&
      (!query || [item.id, item.participant_name, item.user_id, item.book_title, event?.name].some(v => matches(v, query)))
  }).sort(recentFirst)
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  return <>
    <PageHeading eyebrow="WORKSPACE" title="Sertifikat" description="Cari, kelola, dan unduh sertifikat peserta."
      action={<AddButton onClick={() => actions.onEdit(null)} />} />
    {(loading || error) ? <WorkspaceState /> : <section className="panel">
      <div className="list-toolbar">
        <label className="search-box"><Search size={18} /><input placeholder="Cari nama, buku, atau user ID..." value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }} /></label>
        <label className="filter-label">Tahun <select value={year} onChange={e => { setYear(e.target.value); setPage(1) }}>
          <option value="">Semua tahun</option>{years.map(y => <option key={y} value={y}>{y}</option>)}
          <option value="unknown">Tanpa acara</option>
        </select></label>
      </div>
      <CertificateTable items={filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)} {...actions} />
      <Pagination page={current} count={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
    </section>}
  </>
}

export function Participants() {
  const { certificates, loading, error } = useWorkspace()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const people = useMemo(() => {
    const map = new Map()
    for (const item of [...certificates].sort(recentFirst)) {
      const person = map.get(item.user_id) || { id: item.user_id, name: item.participant_name, count: 0 }
      person.count++
      map.set(item.user_id, person)
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'))
  }, [certificates])
  const query = search.trim().toLocaleLowerCase('id')
  const filtered = people.filter(person => matches(person.name, query) || matches(person.id, query))
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  return <>
    <PageHeading eyebrow="WORKSPACE" title="Peserta" description="Direktori peserta berdasarkan user ID." />
    {(loading || error) ? <WorkspaceState /> : <section className="panel">
      <div className="list-toolbar"><label className="search-box"><Search size={18} /><input placeholder="Cari nama atau user ID..."
        value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} /></label></div>
      {!filtered.length ? <StatePanel type="empty" title="Peserta tidak ditemukan">Coba kata pencarian lain.</StatePanel> :
        <div className="people-list">{filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map(person =>
          <Link className="person-row" key={person.id} to={`/participants/${encodeURIComponent(person.id)}`}>
            <span className="avatar">{person.name.slice(0, 1).toUpperCase()}</span>
            <span className="person-info"><strong>{person.name}</strong><small>{person.id}</small></span>
            <span className="year-chip">{person.count} sertifikat</span><ArrowRight size={17} />
          </Link>)}</div>}
      <Pagination page={current} count={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
    </section>}
  </>
}

export function ParticipantDetail({ actions }) {
  const { userId } = useParams()
  const { certificates, loading, error } = useWorkspace()
  const items = certificates.filter(item => item.user_id === userId).sort(recentFirst)
  return <>
    <Link className="back-link" to="/participants"><ArrowDownRight size={16} /> Kembali ke peserta</Link>
    <PageHeading eyebrow="DETAIL PESERTA" title={items[0]?.participant_name || 'Detail peserta'}
      description={`User ID · ${userId}`} />
    {(loading || error) ? <WorkspaceState /> : !items.length ?
      <StatePanel type="empty" title="Peserta tidak ditemukan">Tidak ada sertifikat untuk user ID ini.</StatePanel> :
      <section className="panel recent-panel">
        <div className="panel-heading"><div><div className="eyebrow">RIWAYAT</div><h2>Sertifikat peserta</h2></div>
          <span className="year-chip">{items.length} sertifikat</span></div>
        <CertificateTable items={items} {...actions} />
      </section>}
  </>
}
