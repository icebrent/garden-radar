import { describe, expect, it } from 'vitest'
import type { AppData } from '../models/types'
import { decodeBackup, encodeBackup, parseUserBackup } from './backup'

const data: AppData = {
  schemaVersion: 2,
  gardens: [{ id: 'g1', name: '阳台菜园', latitude: 35.68, longitude: 139.76, locationLabel: '东京', environment: 'balcony', exposure: 'fullSun', defaultGrowingMethod: 'container', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-08-20T00:00:00Z' }],
  plantings: [{ id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '小番茄', startedAt: '2026-04-01', startType: 'seedling', initialStage: 'seedling', status: 'active', growingMethod: 'container', customRules: { wateringIntervalDays: 2, notes: '观察盆土' }, createdAt: '2026-04-01T00:00:00Z', updatedAt: '2026-04-15T00:00:00Z' }],
  activities: [{ id: 'a1', plantingId: 'p1', type: 'germinated', occurredAt: '2026-04-08', note: '顺利出芽', metadata: { source: 'manual', count: 3, corrected: false }, createdAt: '2026-04-08T00:00:00Z', updatedAt: '2026-04-08T00:00:00Z' }],
  preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' },
}

function rawContainer(value: string) {
  let binary = ''; for (const byte of new TextEncoder().encode(value)) binary += String.fromCharCode(byte)
  const payload = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  let crc = 0xffffffff
  for (const byte of new TextEncoder().encode(payload)) { crc ^= byte; for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)) }
  return `GR1.${payload}.${((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')}`
}

describe('GR1 backup codec', () => {
  it('round-trips all AppData facts and optional fields', () => expect(decodeBackup(encodeBackup(data))).toEqual({ ok: true, data, format: 'gr1' }))
  it('does not include derived, weather, or static crop data', () => { const code = encodeBackup(data); expect(code).not.toContain('weather-cache'); expect(code).not.toContain('allCrops'); expect(decodeBackup(code)).toMatchObject({ ok: true, data }) })
  it('returns structured corruption errors without throwing', () => {
    expect(decodeBackup('IR1.payload.00000000')).toEqual({ ok: false, reason: 'prefix' })
    expect(decodeBackup('GR2.payload.00000000')).toEqual({ ok: false, reason: 'version' })
    const code = encodeBackup(data); expect(decodeBackup(code.replace(/\.[^.]+$/, '.00000000'))).toEqual({ ok: false, reason: 'checksum' })
    expect(decodeBackup('GR1.***.00000000')).toEqual({ ok: false, reason: 'payload' })
    expect(decodeBackup('GR1.payload.bad')).toEqual({ ok: false, reason: 'checksum' })
  })
  it('rejects invalid JSON and invalid AppData after a valid container checksum', () => {
    expect(decodeBackup(rawContainer('not json'))).toEqual({ ok: false, reason: 'payload' })
    expect(decodeBackup(rawContainer('{}'))).toEqual({ ok: false, reason: 'schema' })
  })
  it('migrates legacy schema content through the compatible JSON import path', () => {
    const legacy = { schemaVersion: 1, gardens: [{ id: 'g1', name: '旧菜园', latitude: 35, longitude: 139, environment: 'yard', exposure: 'shade', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }], plantings: [{ id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '旧种植', startedAt: '2026-03-01', startType: 'directSow', stage: 'sown', growingMethod: 'ground', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }], activities: [{ id: 'a1', plantingId: 'p1', type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }], preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' } }
    expect(decodeBackup(rawContainer(JSON.stringify(legacy)))).toMatchObject({ ok: true, data: { schemaVersion: 2 }, format: 'gr1' })
  })
})
