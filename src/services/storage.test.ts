import { describe, expect, it } from 'vitest'
import { freshData, isAppData, loadData, loadDataWithStatus, migrateData, parseImport, saveData, STORAGE_KEY } from './storage'

const legacy = { schemaVersion: 1, gardens: [{ id: 'g1', name: '旧菜园', latitude: 35, longitude: 139, environment: 'yard', exposure: 'shade', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }], plantings: [{ id: 'p1', cropId: 'tomato-cherry', gardenId: 'g1', name: '旧种植', startedAt: '2026-03-01', startType: 'directSow', stage: 'sown', growingMethod: 'ground', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }], activities: [{ id: 'a1', plantingId: 'p1', type: 'sowed', occurredAt: '2026-03-01', createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-01T00:00:00Z' }], preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' } }

describe('storage', () => {
  it('accepts current schema v2 data', () => expect(isAppData(freshData())).toBe(true))
  it('rejects the removed watered activity type', () => {
    const current = migrateData(legacy)!
    expect(isAppData({ ...current, activities: [{ ...current.activities[0], type: 'watered' }] })).toBe(false)
  })
  it('rejects invalid relationships', () => expect(isAppData({ ...freshData(), preferences: { ...freshData().preferences, primaryGardenId: 'missing' } })).toBe(false))
  it('migrates supported v1 values and normalizes renamed enums', () => expect(migrateData(legacy)).toMatchObject({ schemaVersion: 2, gardens: [{ environment: 'outdoor', exposure: 'lowSun' }], plantings: [{ initialStage: 'sowing', status: 'active', growingMethod: 'inGround' }] }))
  it('loads v1 from the legacy key when v2 is absent', () => { const storage = { getItem: (key: string) => key === 'garden-radar:data:v1' ? JSON.stringify(legacy) : null }; expect(loadData(storage)).toMatchObject({ schemaVersion: 2, plantings: [{ id: 'p1' }] }) })
  it('keeps invalid persisted data from becoming current data', () => { const storage = { getItem: (key: string) => key === STORAGE_KEY ? '{"schemaVersion":2,"gardens":"invalid"}' : null }; expect(loadData(storage).gardens).toEqual([]) })
  it('reports corrupted JSON and storage read failures', () => { expect(loadDataWithStatus({ getItem: () => '{' }).error).toBe('parse'); expect(loadDataWithStatus({ getItem: () => { throw new Error('denied') } }).error).toBe('read') })
  it('does not mutate existing data when import validation fails', () => { const current = freshData(); expect(parseImport('{}').ok).toBe(false); expect(current).toEqual(freshData()) })
  it('parses supported imports and rejects invalid JSON or schema', () => { expect(parseImport(JSON.stringify(legacy)).ok).toBe(true); expect(parseImport('{').ok).toBe(false); expect(parseImport('{}').ok).toBe(false) })
  it('refuses invalid writes', () => expect(() => saveData({ schemaVersion: 2 } as never, { setItem: () => undefined })).toThrow(/Refusing/))
})
