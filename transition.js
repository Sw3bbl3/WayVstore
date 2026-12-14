import { requestedMotion } from './preferences.js'

// Keep navigation native. Browsers with cross-document transitions capture both
// pages; older browsers only reveal the destination after it has arrived.
;(() => {
  const root = document.documentElement
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const motionOff = () => {
    if (root.classList.contains('reduced')) return true
    if (root.classList.contains('motion-ok')) return false
    const motion = requestedMotion()
    if (motion !== 'system') return motion === 'reduced'
    return preference.matches
  }
  const route = (path) =>
    /^\/(?:vision\/|aurora\/|contact\/|terms\/|privacy\/)?(?:index\.html)?$/.test(path)
  const native = 'CSSViewTransitionRule' in window || 'onpagereveal' in window
  let curtain, timer
  const clear = () => {
    clearTimeout(timer)
    curtain?.remove()
    curtain = null
  }
  const skip = (event) => {
    if (event.viewTransition && (motionOff() || event.activation?.navigationType === 'traverse')) {
      event.viewTransition.skipTransition()
    }
  }
  addEventListener('pageswap', skip)
  addEventListener('pagereveal', skip)
  addEventListener('pagehide', clear)
  addEventListener('pageshow', (event) => {
    if (event.persisted) clear()
  })

  if (native || motionOff() || !route(location.pathname) || !document.referrer) return
  const previous = new URL(document.referrer)
  if (
    previous.origin !== location.origin ||
    !route(previous.pathname) ||
    previous.pathname === location.pathname ||
    performance.getEntriesByType('navigation')[0]?.type !== 'navigate'
  )
    return

  curtain = document.createElement('div')
  curtain.className = 'wayv-reveal'
  curtain.setAttribute('aria-hidden', 'true')
  curtain.addEventListener('animationend', (event) => {
    if (!event.pseudoElement) clear()
  })
  document.body.append(curtain)
  timer = setTimeout(clear, 720)
})()
