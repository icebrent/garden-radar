import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData } from '../models/types'
import { loadData, saveData } from '../services/storage'

interface AppDataContextValue { data: AppData; replaceData: (data: AppData) => void }
const AppDataContext = createContext<AppDataContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)
  const firstRender = useRef(true)
  useEffect(() => { if (firstRender.current) { firstRender.current = false; return }; saveData(data) }, [data])
  const value = useMemo(() => ({ data, replaceData: setData }), [data])
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() { const value = useContext(AppDataContext); if (!value) throw new Error('useAppData must be used inside AppDataProvider'); return value }
