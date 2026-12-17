import { useEffect, useRef, useState } from "react"

export function usePullToRefresh(arg, options = {}) {
  const isConfig = arg !== null && typeof arg === "object"
  const onRefresh = isConfig ? arg.onRefresh : arg
  const threshold = isConfig ? (arg.threshold ?? 72) : (options.threshold ?? 72)
  const enabled = isConfig ? (arg.enabled ?? true) : (options.enabled ?? true)
  const containerRef = useRef(null)
  const onRefreshRef = useRef(onRefresh)
  const [pulling, setPulling] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    onRefreshRef.current = onRefresh
  }, [onRefresh])

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined

    let startY = null
    let distance = 0
    let active = false

    const getScrollTop = () => {
      const container = containerRef.current
      if (container && container.scrollHeight > container.clientHeight + 1) {
        return container.scrollTop
      }
      return window.scrollY || document.documentElement.scrollTop || 0
    }

    const handleTouchStart = (event) => {
      if (refreshing || event.touches.length !== 1 || getScrollTop() > 0) {
        startY = null
        active = false
        return
      }
      startY = event.touches[0].clientY
      distance = 0
      active = true
    }

    const handleTouchMove = (event) => {
      if (!active || startY === null || event.touches.length !== 1) return
      const delta = event.touches[0].clientY - startY
      if (delta > 0 && getScrollTop() <= 0) {
        distance = delta
        setPulling(distance >= threshold)
      } else {
        distance = 0
        setPulling(false)
      }
    }

    const handleTouchEnd = async () => {
      if (!active || startY === null) return
      const shouldRefresh = distance >= threshold && typeof onRefreshRef.current === "function" && !refreshing
      startY = null
      distance = 0
      active = false
      setPulling(false)
      if (!shouldRefresh) return
      setRefreshing(true)
      try {
        await onRefreshRef.current()
      } catch {
        setRefreshing(false)
        return
      }
      setRefreshing(false)
    }

    const handleTouchCancel = () => {
      startY = null
      distance = 0
      active = false
      setPulling(false)
    }

    window.addEventListener("touchstart", handleTouchStart, { passive: true })
    window.addEventListener("touchmove", handleTouchMove, { passive: true })
    window.addEventListener("touchend", handleTouchEnd, { passive: true })
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true })

    return () => {
      window.removeEventListener("touchstart", handleTouchStart)
      window.removeEventListener("touchmove", handleTouchMove)
      window.removeEventListener("touchend", handleTouchEnd)
      window.removeEventListener("touchcancel", handleTouchCancel)
    }
  }, [enabled, refreshing, threshold])

  return { containerRef, pulling, refreshing }
}

export default usePullToRefresh
