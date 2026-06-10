/**
 * Toast notification utility (DOM-based, no React component needed).
 * Usage: import { showToast } from './Toast'
 *        showToast({ type: 'success', message: 'Done!' })
 */

let toastContainer: HTMLDivElement | null = null

function ensureContainer() {
  if (toastContainer && document.body.contains(toastContainer)) return toastContainer
  toastContainer = document.createElement('div')
  toastContainer.style.cssText =
    'position:fixed;bottom:24px;right:24px;z-index:99999;display:flex;flex-direction:column;gap:8px;pointer-events:none'
  document.body.appendChild(toastContainer)
  return toastContainer
}

type ToastType = 'success' | 'error' | 'warning' | 'info'

const typeConfig: Record<ToastType, { border: string; icon: string }> = {
  success: { border: 'rgba(0,212,170,0.4)', icon: '\u2713' },
  error: { border: 'rgba(239,68,68,0.4)', icon: '\u2717' },
  warning: { border: 'rgba(201,168,76,0.4)', icon: '\u26A0' },
  info: { border: 'rgba(59,130,246,0.4)', icon: '\u2139' },
}

export function showToast({ type = 'info', message }: { type?: ToastType; message: string }) {
  const container = ensureContainer()
  const cfg = typeConfig[type] || typeConfig.info

  const el = document.createElement('div')
  el.style.cssText = [
    'display:flex;align-items:center;gap:10px',
    'padding:12px 18px;border-radius:10px',
    'font-size:13px;font-weight:500;color:#e2e8f0;font-family:Inter,sans-serif',
    `background:#0a0a0a;border:1px solid ${cfg.border}`,
    'box-shadow:0 8px 32px rgba(0,0,0,0.4)',
    'pointer-events:auto;max-width:420px;min-width:280px',
    'animation:toastSlideIn 0.3s ease',
  ].join(';')

  el.innerHTML = `<span style="flex-shrink:0;font-size:14px">${cfg.icon}</span><span>${message}</span>`
  container.appendChild(el)

  setTimeout(() => {
    el.style.animation = 'toastSlideOut 0.3s ease forwards'
    setTimeout(() => el.remove(), 300)
  }, 4000)
}
