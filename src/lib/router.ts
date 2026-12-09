import { useSyncExternalStore } from 'react'

/**
 * Navegación por hash (#/ruta): funciona en GitHub Pages sin configurar
 * nada en el servidor y sin conexión desde la PWA.
 */

function currentPath(): string {
  return window.location.hash.replace(/^#/, '') || '/'
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoutePath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  if (currentPath() === path) return
  if (options.replace) {
    history.replaceState(null, '', `#${path}`)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    window.location.hash = path
  }
}

/** matchPath('/courses/:id', '/courses/abc') → { id: 'abc' } */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = path.split('/').filter(Boolean)
  if (patternParts.length !== pathParts.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < patternParts.length; i++) {
    const part = patternParts[i]
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(pathParts[i])
    else if (part !== pathParts[i]) return null
  }
  return params
}
