/** Clean axis steps (1, 2 or 5 × a power of ten) covering 0..max in about four ticks. */
export function niceTicks(max: number, { count = 4, integer = false } = {}): number[] {
  if (max <= 0) return [0, 1]
  const rough = max / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const nice =
    [1, 2, 5, 10].map((factor) => factor * power).find((value) => value >= rough) ?? power
  // Counts (orders) never get fractional ticks.
  const step = integer ? Math.max(1, nice) : nice
  const ticks = []
  for (let index = 0; index * step < max + step; index += 1) ticks.push(index * step)
  return ticks
}
