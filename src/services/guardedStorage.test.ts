import { describe, expect, it } from 'vitest'
import { commitData, freshData, LEGACY_STORAGE_KEY, loadDataWithStatus, STORAGE_KEY } from './storage'

function memory(raw?: string) {
  const values = new Map<string, string>()
  if (raw !== undefined) values.set(STORAGE_KEY, raw)
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe('guarded local writes', () => {
  it.each(['edit', 'restore', 'reset'] as const)('blocks stale %s even before the storage event', async mode => {
    const storage = memory()
    const base = loadDataWithStatus(storage)
    const newer = JSON.stringify(freshData())
    storage.setItem(STORAGE_KEY, newer)
    expect(await commitData(base, freshData(), mode, storage)).toEqual({ ok: false, reason: 'conflict' })
    expect(storage.getItem(STORAGE_KEY)).toBe(newer)
  })

  it('detects deletion and changes to the legacy key', async () => {
    const storage = memory(JSON.stringify(freshData()))
    const base = loadDataWithStatus(storage)
    storage.removeItem(STORAGE_KEY)
    expect(await commitData(base, freshData(), 'edit', storage)).toMatchObject({ reason: 'conflict' })
    const empty = loadDataWithStatus(storage)
    storage.setItem(LEGACY_STORAGE_KEY, 'changed')
    expect(await commitData(empty, freshData(), 'edit', storage)).toMatchObject({ reason: 'conflict' })
  })

  it.each(['', '{', '{"schemaVersion":999}'])('keeps damaged bytes until explicit replacement (%s)', async raw => {
    const storage = memory(raw)
    const base = loadDataWithStatus(storage)
    expect(await commitData(base, freshData(), 'edit', storage)).toMatchObject({ reason: 'damaged' })
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)
    expect(base.snapshot.raw).toBe(raw)
    const restored = await commitData(base, freshData(), 'restore', storage)
    expect(restored.ok).toBe(true)
    if (restored.ok) expect(restored.next).toEqual(loadDataWithStatus(storage))
  })

  it('never allows replacement after failed reads', async () => {
    const storage = memory(JSON.stringify(freshData()))
    const bad = { ...storage, getItem: () => { throw new Error('denied') } }
    for (const mode of ['edit', 'restore', 'reset'] as const) {
      expect(await commitData(loadDataWithStatus(bad), freshData(), mode, storage)).toMatchObject({ reason: 'read' })
      expect(await commitData(loadDataWithStatus(storage), freshData(), mode, bad)).toMatchObject({ reason: 'read' })
    }
    expect(storage.getItem(STORAGE_KEY)).toBe(JSON.stringify(freshData()))
  })

  it('removes legacy data only on reset and prevents fallback after losing v2', async () => {
    const storage = memory()
    const legacy = JSON.stringify({ ...freshData(), schemaVersion: 1 })
    storage.setItem(LEGACY_STORAGE_KEY, legacy)
    storage.setItem('unrelated', 'keep')
    for (const mode of ['edit', 'restore'] as const) {
      expect((await commitData(loadDataWithStatus(storage), freshData(), mode, storage)).ok).toBe(true)
      expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(legacy)
    }
    expect((await commitData(loadDataWithStatus(storage), freshData(), 'reset', storage)).ok).toBe(true)
    storage.removeItem(STORAGE_KEY)
    expect(loadDataWithStatus(storage).snapshot.raw).toBeNull()
    expect(storage.getItem('unrelated')).toBe('keep')
  })

  it('reports incomplete cleanup without losing the committed v2 snapshot', async () => {
    const storage = memory()
    storage.setItem(LEGACY_STORAGE_KEY, 'old')
    const denied = { ...storage, removeItem: () => { throw new Error('denied') } }
    const result = await commitData(loadDataWithStatus(storage), freshData(), 'reset', denied)
    expect(result).toEqual({ ok: true, next: loadDataWithStatus(storage), legacyCleanupFailed: true })
    expect(storage.getItem(STORAGE_KEY)).toBe(JSON.stringify(freshData()))
  })

  it('preserves the original snapshot when reset fails', async () => {
    const storage = memory('damaged')
    storage.setItem(LEGACY_STORAGE_KEY, 'old')
    const base = loadDataWithStatus(storage)
    const full = { ...storage, setItem: () => { throw new Error('quota') } }
    expect(await commitData(base, freshData(), 'reset', full)).toMatchObject({ reason: 'write' })
    expect(storage.getItem(STORAGE_KEY)).toBe('damaged')
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe('old')
    expect(await commitData(base, freshData(), 'reset', storage)).toMatchObject({ ok: true })
  })
})
