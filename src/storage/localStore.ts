/**
 * Lectura y escritura de JSON en localStorage sin romper la app si algo falla.
 */

export function readJson<T>(key: string, fallback: T): T {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return fallback
  }
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    // Guarda el contenido dañado aparte para no perderlo al volver a escribir.
    try {
      localStorage.setItem(`${key}:corrupt:${Date.now()}`, raw)
    } catch {
      // Sin espacio: no se puede hacer más.
    }
    return fallback
  }
}

/** Escribe (o borra si es null). Lanza un error si no hay espacio. */
export function writeJson(key: string, value: unknown): void {
  if (value === null || value === undefined) {
    localStorage.removeItem(key)
  } else {
    localStorage.setItem(key, JSON.stringify(value))
  }
}

/** Tamaño aproximado (bytes) de las claves de la app. */
export function storageBytesUsed(prefix = 'golf:'): number {
  let total = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) total += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2
    }
  } catch {
    return 0
  }
  return total
}

/** Pide al navegador que no borre los datos si falta espacio. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

export async function isStoragePersisted(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persisted) return null
    return await navigator.storage.persisted()
  } catch {
    return null
  }
}
