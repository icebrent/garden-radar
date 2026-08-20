import { describe, expect, it } from 'vitest'
import { freshData, isAppData, loadData, saveData } from './storage'

describe('storage', () => {
  it('accepts fresh schema v1 data', () => expect(isAppData(freshData())).toBe(true))
  it('keeps invalid persisted data from becoming current data', () => { const storage = { getItem: () => '{"schemaVersion":1,"gardens":"invalid"}' }; expect(loadData(storage).gardens).toEqual([]) })
  it('refuses invalid writes', () => expect(() => saveData({ schemaVersion: 1 } as never, { setItem: () => undefined })).toThrow(/Refusing/))
})
