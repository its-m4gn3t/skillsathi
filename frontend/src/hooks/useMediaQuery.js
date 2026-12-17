import { useEffect, useState } from "react"

const getMediaQueryList = (query) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null
  }
  return window.matchMedia(query)
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    const mediaQueryList = getMediaQueryList(query)
    return mediaQueryList ? mediaQueryList.matches : false
  })

  useEffect(() => {
    const mediaQueryList = getMediaQueryList(query)
    if (!mediaQueryList) return undefined

    const handleChange = (event) => setMatches(event.matches)
    setMatches(mediaQueryList.matches)

    if (typeof mediaQueryList.addEventListener === "function") {
      mediaQueryList.addEventListener("change", handleChange)
      return () => mediaQueryList.removeEventListener("change", handleChange)
    }

    mediaQueryList.addListener(handleChange)
    return () => mediaQueryList.removeListener(handleChange)
  }, [query])

  return matches
}

export default useMediaQuery
