import { afterEach, describe, expect, it, vi } from 'vitest'
import { gzipSync, gunzipSync } from 'fflate'
import type { AppData } from '../models/types'
import { decodeBackup, decodeBackupFile, encodeBackup, encodeBackupFile, readBackupFile, toBackupCode, MAX_BACKUP_CHARACTERS, MAX_JSON_BYTES } from './backup'
import { saveData } from './storage'
const data: AppData = {
  schemaVersion: 2,
  gardens: [{ id: 'g1', name: '阳台菜园', latitude: 35.68, longitude: 139.76, locationLabel: '东京', environment: 'balcony', exposure: 'fullSun', defaultGrowingMethod: 'container', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-08-20T00:00:00Z' }],
  plantings: [{ id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄', startedAt: '2026-04-01', startType: 'seedling', initialStage: 'seedling', status: 'active', growingMethod: 'container', customRules: { wateringIntervalDays: 2, notes: '观察盆土' }, createdAt: '2026-04-01T00:00:00Z', updatedAt: '2026-04-15T00:00:00Z' }],
  activities: [{ id: 'a1', plantingId: 'p1', type: 'germinated', occurredAt: '2026-04-08', note: '顺利出芽', metadata: { source: 'manual', count: 3, corrected: false }, createdAt: '2026-04-08T00:00:00Z', updatedAt: '2026-04-08T00:00:00Z' }],
  preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' },
}

const envelope = (changes = {}) => ({ format: 'AULOS_BACKUP', version: 1, app: 'garden-radar', schemaVersion: 2, exportedAt: '2026-10-11T00:00:00.000Z', data, ...changes })
const raw = (value: unknown) => gzipSync(new TextEncoder().encode(JSON.stringify(value)))
afterEach(() => vi.unstubAllGlobals())

describe('B1G backups', () => {
  it('round-trips complete business data with Chinese, Japanese and special characters', async () => {
    const sample = structuredClone(data); sample.gardens[0].name = '阳台・菜園 🌱 <>& \n'
    const code = await encodeBackup(sample)
    expect(code).toMatch(/^B1G\.[A-Za-z0-9_-]+$/)
    expect(await decodeBackup(code)).toEqual({ ok: true, data: sample })
  })
  it('exports a standard envelope and an interoperable binary Gzip file', async () => {
    const bytes = await encodeBackupFile(data)
    const value = JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
    expect(value).toMatchObject(envelope({ exportedAt: expect.any(String) }))
    expect(Object.keys(value.data)).toEqual(['schemaVersion', 'gardens', 'plantings', 'activities', 'preferences'])
    expect(await readBackupFile(new Blob([bytes.slice().buffer]))).toEqual({ ok: true, data })
    expect(await readBackupFile(new Blob([toBackupCode(bytes)]))).toEqual({ ok: true, data })
  })
  it('rejects other apps, unsupported versions and all legacy formats', async () => {
    expect(await decodeBackup('B1I.abc')).toEqual({ ok: false, reason: 'app' })
    expect(await decodeBackup('B2G.abc')).toEqual({ ok: false, reason: 'version' })
    for (const code of ['GR1.abc.00000000', JSON.stringify(data), 'B1G.***', 'B1G.a']) expect((await decodeBackup(code)).ok).toBe(false)
    for (const changes of [{ app: 'item-radar' }, { version: 2 }, { format: 'OTHER' }, { exportedAt: '2026-02-30T00:00:00Z' }, { schemaVersion: 1 }, { data: { ...data, schemaVersion: 1 } }, { data: { ...data, preferences: { ...data.preferences, primaryGardenId: 'missing' } } }]) expect((await decodeBackupFile(raw(envelope(changes)))).ok).toBe(false)
  })
  it.each([false, true])('rejects corruption and truncation (fallback=%s)', async fallback => {
    if (fallback) vi.stubGlobal('DecompressionStream', undefined)
    const bytes = raw(envelope())
    const corrupt = bytes.slice(); corrupt[corrupt.length - 8] ^= 1
    const wrongLength = bytes.slice(); wrongLength[wrongLength.length - 4] ^= 1
    for (const broken of [corrupt, wrongLength, bytes.slice(0, -5), bytes.slice(0, 12)]) expect((await decodeBackupFile(broken)).ok).toBe(false)
    expect((await decodeBackup(toBackupCode(bytes).slice(0, -6))).ok).toBe(false)
    expect((await decodeBackupFile(gzipSync(new TextEncoder().encode('not json')))).ok).toBe(false)
    expect((await decodeBackupFile(gzipSync(new Uint8Array([255])))).ok).toBe(false)
  })
  it('cross-decodes native and fallback Gzip', async () => {
    const native = await encodeBackupFile(data)
    vi.stubGlobal('CompressionStream', undefined); vi.stubGlobal('DecompressionStream', undefined)
    expect(await decodeBackupFile(native)).toEqual({ ok: true, data })
    const fallback = await encodeBackupFile(data)
    vi.unstubAllGlobals()
    expect(await decodeBackupFile(fallback)).toEqual({ ok: true, data })
  })
  it('restores a large real schema sample', async () => {
    const large = structuredClone(data)
    large.activities = Array.from({ length: 6000 }, (_, index) => ({ ...data.activities[0], id: `activity-${index}`, note: '菜園记录 🌱 日本語' }))
    const code = await encodeBackup(large)
    expect(await decodeBackup(code)).toEqual({ ok: true, data: large })
    expect(code.length).toBeLessThan(JSON.stringify(large).length / 3)
  })
  it.each([false, true])('aborts oversized decompression even with forged size trailer (fallback=%s)', async fallback => {
    if (fallback) vi.stubGlobal('DecompressionStream', undefined)
    const bomb = gzipSync(new Uint8Array(MAX_JSON_BYTES + 100_000).fill(65))
    new DataView(bomb.buffer).setUint32(bomb.length - 4, 1, true)
    expect(await decodeBackupFile(bomb)).toEqual({ ok: false, reason: 'size' })
  })
  it('checks size before decoding or reading and rejects oversized exports', async () => {
    expect(await decodeBackup('A'.repeat(MAX_BACKUP_CHARACTERS + 1))).toEqual({ ok: false, reason: 'size' })
    const file = new Blob([new Uint8Array(MAX_BACKUP_CHARACTERS + 1)])
    const stream = vi.spyOn(file, 'stream')
    expect(await readBackupFile(file)).toEqual({ ok: false, reason: 'size' }); expect(stream).not.toHaveBeenCalled()
    const large = structuredClone(data); large.gardens[0].name = '大'.repeat(MAX_JSON_BYTES / 2)
    await expect(encodeBackup(large)).rejects.toThrow('size')
  })
  it('does not write during import validation or hide persistence failure', async () => {
    const setItem = vi.fn(() => { throw new Error('quota') })
    const before = structuredClone(data)
    expect((await decodeBackupFile(raw(envelope({ data: {} })))).ok).toBe(false)
    expect(setItem).not.toHaveBeenCalled(); expect(data).toEqual(before)
    const result = await decodeBackup(await encodeBackup(data))
    if (!result.ok) throw new Error('Expected valid backup')
    expect(() => saveData(result.data, { setItem })).toThrow('quota')
    expect(data).toEqual(before)
  })
})
