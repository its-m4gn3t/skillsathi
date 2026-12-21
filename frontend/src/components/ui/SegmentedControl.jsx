import * as React from "react"
import { cn } from "@/lib/utils"

const renderIcon = (icon, className) => {
  if (!icon) return null
  if (React.isValidElement(icon)) return icon
  const Icon = icon
  return <Icon className={className} aria-hidden="true" />
}

const SegmentedControl = ({ options = [], value, onChange, className }) => (
  <div
    role="tablist"
    className={cn(
      "inline-flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border/70 bg-secondary/70 p-1 no-scrollbar sm:w-auto",
      className
    )}
  >
    {options.map((option) => {
      const active = option.value === value
      return (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange?.(option.value)}
          className={cn(
            "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            active
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
          )}
        >
          {renderIcon(option.icon, "h-4 w-4 shrink-0")}
          <span>{option.label}</span>
        </button>
      )
    })}
  </div>
)

export default SegmentedControl
