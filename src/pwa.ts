export const UPDATE_READY_EVENT = 'garden-radar:update-ready'

export async function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    const announceWaiting = () => window.dispatchEvent(new CustomEvent(UPDATE_READY_EVENT, { detail: registration }))
    if (registration.waiting && navigator.serviceWorker.controller) announceWaiting()
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) announceWaiting()
      })
    })
  } catch (error) {
    console.error('Garden Radar service worker registration failed', error)
  }
}
export function applyServiceWorkerUpdate(registration: ServiceWorkerRegistration) {
  const waiting = registration.waiting
  if (!waiting) return
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    window.location.reload()
  })
  waiting.postMessage({ type: 'SKIP_WAITING' })
}
