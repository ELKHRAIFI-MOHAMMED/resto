import { useEffect, useRef, useState } from 'react'

/** True for a moment when `count` grows, so an addition is visibly confirmed. */
export function useCountBump(count: number) {
  const [bump, setBump] = useState(false)
  const previous = useRef(count)
  useEffect(() => {
    if (count > previous.current) {
      setBump(true)
      const timer = window.setTimeout(() => setBump(false), 450)
      previous.current = count
      return () => window.clearTimeout(timer)
    }
    previous.current = count
  }, [count])
  return bump
}
