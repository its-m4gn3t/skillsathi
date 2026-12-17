import * as React from "react"
import { cn } from "@/lib/utils"

const renderIcon = (icon) => {
  if (!icon) return null
  if (React.isValidElement(icon)) return icon
  const Icon = icon
  return <Icon className="h-6 w-6" aria-hidden="true" />
}

const EmptyState = ({ icon, title, description, action, className }) => (
  <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
    {icon ? (
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
        {renderIcon(icon)}
      </div>
    ) : null}
    {title ? (
      <h3 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h3>
    ) : null}
    {description ? (
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
    ) : null}
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
)

export default EmptyState
