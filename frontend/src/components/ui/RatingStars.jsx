import { useState } from "react"
import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

const stars = [1, 2, 3, 4, 5]

const RatingStars = ({ value = 0, onChange, readOnly = false, size = 16, className }) => {
  const [hovered, setHovered] = useState(null)

  if (readOnly) {
    const filledCount = Math.round(Number(value) || 0)
    return (
      <span
        role="img"
        aria-label={`${value} out of 5 stars`}
        className={cn("inline-flex items-center gap-0.5", className)}
      >
        {stars.map((star) => (
          <Star
            key={star}
            aria-hidden="true"
            style={{ width: size, height: size }}
            className={cn(
              "shrink-0",
              star <= filledCount ? "fill-primary text-primary" : "fill-transparent text-muted-foreground/40"
            )}
          />
        ))}
      </span>
    )
  }

  const activeValue = hovered ?? (Number(value) || 0)
  const filledCount = Math.round(activeValue)

  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} onMouseLeave={() => setHovered(null)}>
      {stars.map((star) => {
        const filled = star <= filledCount
        return (
          <button
            key={star}
            type="button"
            aria-label={`Rate ${star} out of 5`}
            onClick={() => onChange?.(star)}
            onMouseEnter={() => setHovered(star)}
            onFocus={() => setHovered(star)}
            onBlur={() => setHovered(null)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95"
          >
            <Star
              aria-hidden="true"
              style={{ width: size, height: size }}
              className={cn(
                "shrink-0",
                filled ? "fill-primary text-primary" : "fill-transparent text-muted-foreground/40"
              )}
            />
          </button>
        )
      })}
    </span>
  )
}

export default RatingStars
