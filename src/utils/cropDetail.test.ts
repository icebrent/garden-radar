import { describe, expect, it } from 'vitest'
import { cropProfileById } from '../data/crops'
import { cropGrowthRules, cropSources } from './cropDetail'

describe('Crop Detail data', () => {
  it('only returns task rules that exist on the profile', () => { const carrot = cropProfileById('carrot')!; expect(cropGrowthRules(carrot).map(item => item.key)).toEqual(['germinationCheck', 'thinningCheck']) })
  it('deduplicates and resolves provenance sources', () => { const tomato = cropProfileById('tomato-cherry')!; expect(cropSources(tomato).map(source => source.id)).toEqual(['umn.tomato']) })
})
