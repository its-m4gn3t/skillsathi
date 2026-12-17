import * as React from "react"
import { cn } from "@/lib/utils"

const renderIcon = (icon) => {
  if (!icon) return null
  if (React.isValidElement(icon)) return icon
  const Icon = icon
  return <Icon className="h-5 w-5" aria-hidden="true" />
}

const tones = {
  default: {
    card: "border-border bg-card",
    icon: "bg-secondary text-foreground",
  },
  accent: {
    card: "border-primary/25 bg-accent",
    icon: "bg-primary/15 text-primary",
  },
  success: {
    card: "border-success/25 bg-success/10",
    icon: "bg-success/15 text-success",
  },
}

const StatCard = ({ label, value, hint, icon, tone = "default", className }) => {
  const palette = tones[tone] || tones.default
  return (
    <div className={cn("rounded-2xl border p-5 shadow-paper", palette.card, className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none tracking-tight text-foreground">
            {value}
          </p>
          {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
        </div>
        {icon ? (
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", palette.icon)}>
            {renderIcon(icon)}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default StatCard
