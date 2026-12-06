import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { forwardRef } from "react"

interface MobileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
  mobileSize?: "sm" | "md" | "lg"
}

export const MobileButton = forwardRef<HTMLButtonElement, MobileButtonProps>(
  ({ className, mobileSize = "md", children, ...props }, ref) => {
    const mobileSizeClasses = {
      sm: "min-h-[44px] min-w-[44px] text-sm px-3 py-2",
      md: "min-h-[48px] min-w-[48px] text-base px-4 py-3",
      lg: "min-h-[52px] min-w-[52px] text-lg px-6 py-4",
    }

    return (
      <Button
        ref={ref}
        className={cn(
          "touch-manipulation",
          mobileSizeClasses[mobileSize],
          className
        )}
        {...props}
      >
        {children}
      </Button>
    )
  }
)

MobileButton.displayName = "MobileButton"
