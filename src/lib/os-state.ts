import { useState, useCallback, useRef } from 'react'

export const B = '#1a8fff'

export interface AppDef {
  id: string
  label: string
  icon: string
  pinned?: boolean
}

export interface WindowState {
  id: string
  appId: string
  x: number
  y: number
  w: number
  h: number
  minimized: boolean
  maximized: boolean
  zIndex: number
  prevBounds?: { x: number; y: number; w: number; h: number }
}

export interface IconState {
  id: string
  x: number
  y: number
  selected: boolean
}

export interface Notification {
  id: string
  title: string
  body: string
  time: number
  read: boolean
  type: 'trade' | 'ai' | 'system' | 'alert'
}

export const APPS: AppDef[] = [
  { id: 'ai', label: 'My AI', icon: 'M14 4a10 10 0 100 20 10 10 0 000-20zM14 11a3 3 0 110 6 3 3 0 010-6zM14 4v3M14 21v3M4 14h3M21 14h3', pinned: true },
  { id: 'markets', label: 'Markets', icon: 'M4 22l5-7 4 4 5-9 5 6', pinned: true },
  { id: 'spot', label: 'Spot Trading', icon: 'M4 4h20v20H4zM4 14h20M10 4v20', pinned: true },
  { id: 'perps', label: 'Perp DEX', icon: 'M4 4h20v20H4zM8 20V12M12 20V8M16 20V14M20 20V10', pinned: true },
  { id: 'portfolio', label: 'Portfolio', icon: 'M14 4a10 10 0 100 20 10 10 0 000-20zM14 4v10h10', pinned: true },
  { id: 'surgegpt', label: 'SurgeGPT', icon: 'M4 5h20v16H4zM9 13h10M9 17h6M14 7.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z', pinned: true },
  { id: 'sandbox', label: 'Sandbox', icon: 'M4 8h20v14H4zM8 8V5h12v3M10 14h8M10 17h5', pinned: true },
  { id: 'training', label: 'Train Atlas', icon: 'M14 4l8 4v8l-8 4-8-4V8l8-4zM14 12v8M6 8l8 4 8-4', pinned: true },
  { id: 'intelligence', label: 'Intelligence', icon: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5', pinned: true },
  { id: 'wallet', label: 'Wallet', icon: 'M4 6h18a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zM2 10h22M18 14.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z', pinned: true },
]

const GRID = 80

function loadJSON<T>(key: string, fallback: T): T {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback } catch { return fallback }
}
function saveJSON(key: string, val: unknown) { localStorage.setItem(key, JSON.stringify(val)) }

function defaultIconPositions(): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {}
  APPS.forEach((app, i) => {
    const col = Math.floor(i / 7)
    const row = i % 7
    pos[app.id] = { x: 16 + col * GRID, y: 16 + row * GRID }
  })
  return pos
}

export function useOSState() {
  const [windows, setWindows] = useState<WindowState[]>(() => loadJSON('surgeos_windows_v2', []))
  const nextZ = useRef(100)

  const openWindow = useCallback((appId: string) => {
    setWindows(prev => {
      const existing = prev.find(w => w.appId === appId && !w.minimized)
      if (existing) return prev.map(w => w.id === existing.id ? { ...w, zIndex: ++nextZ.current, minimized: false } : w)
      const minimized = prev.find(w => w.appId === appId && w.minimized)
      if (minimized) return prev.map(w => w.id === minimized.id ? { ...w, minimized: false, zIndex: ++nextZ.current } : w)
      const mobile = window.innerWidth < 768
      return [...prev, { id: `${appId}_${Date.now()}`, appId, x: mobile ? 0 : 100 + Math.random() * 100, y: mobile ? 0 : 40 + Math.random() * 60, w: mobile ? window.innerWidth : 800, h: mobile ? window.innerHeight - 56 : 520, minimized: false, maximized: mobile, zIndex: ++nextZ.current }]
    })
  }, [])

  const closeWindow = useCallback((id: string) => {
    setWindows(prev => { const next = prev.filter(w => w.id !== id); saveJSON('surgeos_windows_v2', next.map(w => ({ ...w, maximized: false }))); return next })
  }, [])

  const minimizeWindow = useCallback((id: string) => {
    setWindows(prev => { const next = prev.map(w => w.id === id ? { ...w, minimized: true } : w); saveJSON('surgeos_windows_v2', next.map(w => ({ ...w, maximized: false }))); return next })
  }, [])

  const maximizeWindow = useCallback((id: string) => {
    setWindows(prev => {
      const next = prev.map(w => {
        if (w.id !== id) return w
        if (w.maximized) { const r = w.prevBounds || { x: 100, y: 40, w: 800, h: 520 }; return { ...w, maximized: false, x: r.x, y: r.y, w: r.w, h: r.h, prevBounds: undefined, zIndex: ++nextZ.current } }
        return { ...w, maximized: true, prevBounds: { x: w.x, y: w.y, w: w.w, h: w.h }, x: 0, y: 0, w: window.innerWidth, h: window.innerHeight - 76, zIndex: ++nextZ.current }
      })
      saveJSON('surgeos_windows_v2', next.map(w => ({ ...w, maximized: false })))
      return next
    })
  }, [])

  const focusWindow = useCallback((id: string) => { setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: ++nextZ.current } : w)) }, [])
  const updateWindow = useCallback((id: string, patch: Partial<WindowState>) => {
    setWindows(prev => { const next = prev.map(w => w.id === id ? { ...w, ...patch } : w); saveJSON('surgeos_windows_v2', next.map(w => ({ ...w, maximized: false }))); return next })
  }, [])

  const [iconPositions, setIconPositions] = useState<Record<string, { x: number; y: number }>>(() => loadJSON('surgeos_icons_v5', defaultIconPositions()))
  const [selectedIcons, setSelectedIcons] = useState<Set<string>>(new Set())
  const moveIcon = useCallback((id: string, x: number, y: number) => { setIconPositions(prev => { const next = { ...prev, [id]: { x, y } }; saveJSON('surgeos_icons_v5', next); return next }) }, [])
  const snapToGrid = useCallback(() => { setIconPositions(prev => { const next: Record<string, { x: number; y: number }> = {}; Object.entries(prev).forEach(([id, pos]) => { next[id] = { x: Math.round(pos.x / GRID) * GRID + 16, y: Math.round(pos.y / GRID) * GRID + 16 } }); saveJSON('surgeos_icons_v5', next); return next }) }, [])
  const resetIcons = useCallback(() => { const d = defaultIconPositions(); setIconPositions(d); saveJSON('surgeos_icons_v5', d) }, [])

  const [iconLabels, setIconLabels] = useState<Record<string, string>>(() => loadJSON('surgeos_labels', {}))
  const renameIcon = useCallback((id: string, label: string) => { setIconLabels(prev => { const next = { ...prev, [id]: label }; saveJSON('surgeos_labels', next); return next }) }, [])
  const getLabel = useCallback((id: string) => { return iconLabels[id] || APPS.find(a => a.id === id)?.label || id }, [iconLabels])

  const [theme, setTheme] = useState(() => localStorage.getItem('surgeos_theme') || 'black')
  const applyTheme = useCallback((id: string) => { setTheme(id); localStorage.setItem('surgeos_theme', id) }, [])

  const [notifications, setNotifications] = useState<Notification[]>(() => loadJSON('surgeos_notifs', [
    { id: '1', title: 'Atlas Online', body: 'Your personal intelligence is active and monitoring markets.', time: Date.now() - 60000, read: false, type: 'ai' as const },
    { id: '2', title: 'SOL Momentum', body: 'Take profit triggered at $187.40. +4.2% gain.', time: Date.now() - 300000, read: false, type: 'trade' as const },
    { id: '3', title: 'Regime Shift', body: 'Market shifted to bull_high_vol. Strategies adjusted.', time: Date.now() - 600000, read: true, type: 'alert' as const },
  ]))
  const markRead = useCallback((id: string) => { setNotifications(prev => { const next = prev.map(n => n.id === id ? { ...n, read: true } : n); saveJSON('surgeos_notifs', next); return next }) }, [])
  const clearNotifications = useCallback(() => { setNotifications([]); saveJSON('surgeos_notifs', []) }, [])

  return {
    windows, openWindow, closeWindow, minimizeWindow, maximizeWindow, focusWindow, updateWindow,
    iconPositions, selectedIcons, setSelectedIcons, moveIcon, snapToGrid, resetIcons, iconLabels, renameIcon, getLabel,
    theme, applyTheme,
    notifications, markRead, clearNotifications,
  }
}
