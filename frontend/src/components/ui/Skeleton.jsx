import { cn } from "@/lib/utils"

const Skeleton = ({ className, ...props }) => (
  <div
    aria-hidden="true"
    className={cn("animate-pulse rounded-xl bg-muted motion-reduce:animate-none", className)}
    {...props}
  />
)

export { Skeleton }
export default Skeleton
