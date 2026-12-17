import { Coins } from "lucide-react"
import { cn } from "@/lib/utils"

const PointsChip = ({ points = 0, onClick, className }) => {
  const classes = cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/20 bg-accent text-sm font-semibold text-accent-foreground",
    onClick &&
      "min-h-[44px] px-4 transition-colors hover:bg-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]",
    className
  )

  const content = (
    <>
      <Coins className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{points} pts</span>
    </>
  )

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    )
  }

  return <span className={cn("px-3 py-1.5", classes)}>{content}</span>
}

export default PointsChip
