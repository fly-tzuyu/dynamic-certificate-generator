const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

function detailMessage(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map(item => item.msg || 'Input tidak valid').join('; ')
  return 'Permintaan gagal diproses.'
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(base + path, {
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Tidak dapat terhubung ke backend. Periksa koneksi dan coba lagi.')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.detail ? detailMessage(body.detail) : `Permintaan gagal (HTTP ${response.status}).`)
  }
  return response
}

export const api = {
  certificates: signal => request('/certificates', { signal }).then(r => r.json()),
  events: signal => request('/events', { signal }).then(r => r.json()),
  create: data => request('/certificates', { method: 'POST', body: JSON.stringify(data) }).then(r => r.json()),
  update: (id, data) => request(`/certificates/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: JSON.stringify(data),
  }).then(r => r.json()),
  remove: id => request(`/certificates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  pdf: (id, mode, signal) => request(`/certificates/${encodeURIComponent(id)}/${mode}`, { signal }).then(r => r.blob()),
}
