import { cn } from "@/lib/utils"

const sizes = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-4xl",
}

const PriceTag = ({ amount, suffix = "session", size = "sm", className }) => {
  const numeric = Number(amount)
  const safeAmount = Number.isFinite(numeric) ? numeric : 0
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: Number.isInteger(safeAmount) ? 0 : 2,
  }).format(safeAmount)

  return (
    <span className={cn("inline-flex items-baseline gap-1 whitespace-nowrap", className)}>
      <span className={cn("font-display font-semibold tracking-tight text-foreground", sizes[size] || sizes.sm)}>
        {formatted}
      </span>
      {suffix ? <span className="text-xs font-medium text-muted-foreground">/ {suffix}</span> : null}
    </span>
  )
}

export default PriceTag
