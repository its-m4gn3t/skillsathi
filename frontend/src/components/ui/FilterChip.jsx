import * as React from "react"
import { cn } from "@/lib/utils"

const renderIcon = (icon) => {
  if (!icon) return null
  if (React.isValidElement(icon)) return icon
  const Icon = icon
  return <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
}

const FilterChip = ({ active = false, onClick, children, icon, className, ...props }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={Boolean(active)}
    className={cn(
      "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-sm"
        : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent",
      className
    )}
    {...props}
  >
    {renderIcon(icon)}
    <span>{children}</span>
  </button>
)

export default FilterChip
