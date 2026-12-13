import { describe, expect, it } from 'vitest'

import { niceTicks } from './chart'

describe('niceTicks', () => {
  it('covers the maximum with round steps', () => {
    expect(niceTicks(8)).toEqual([0, 2, 4, 6, 8])
    expect(niceTicks(9)).toEqual([0, 5, 10])
    expect(niceTicks(1450)).toEqual([0, 500, 1000, 1500])
    expect(niceTicks(3)).toEqual([0, 1, 2, 3])
  })

  it('keeps whole steps for counts', () => {
    expect(niceTicks(2, { integer: true })).toEqual([0, 1, 2])
    expect(niceTicks(2)).toEqual([0, 0.5, 1, 1.5, 2])
  })

  it('still draws an axis when everything is zero', () => {
    expect(niceTicks(0)).toEqual([0, 1])
  })
})
