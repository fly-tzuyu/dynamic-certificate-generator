import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

const Workspace = createContext(null)
export const useWorkspace = () => useContext(Workspace)

export function WorkspaceProvider({ children }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    Promise.all([api.certificates(controller.signal), api.events(controller.signal)])
      .then(([certificates, events]) => setData({ certificates, events }))
      .catch(err => {
        if (err.name !== 'AbortError') setError(err.message)
      })
    return () => controller.abort()
  }, [revision])

  const value = useMemo(() => ({
    certificates: data?.certificates || [],
    events: data?.events || [],
    eventMap: new Map((data?.events || []).map(event => [event.id, event])),
    loading: !data && !error,
    error,
    refresh,
  }), [data, error, refresh])

  return <Workspace.Provider value={value}>{children}</Workspace.Provider>
}
