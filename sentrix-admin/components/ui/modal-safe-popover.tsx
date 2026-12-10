"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

const ModalSafePopover = PopoverPrimitive.Root

const ModalSafePopoverTrigger = PopoverPrimitive.Trigger

const ModalSafePopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, children, ...props }, ref) => {
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  const content = (
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-[99999] w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        className
      )}
      style={{
        zIndex: 99999,
        position: 'fixed'
      }}
      {...props}
    >
      {children}
    </PopoverPrimitive.Content>
  )

  // Render directly to body using portal
  return createPortal(
    <PopoverPrimitive.Portal>
      {content}
    </PopoverPrimitive.Portal>,
    document.body
  )
})
ModalSafePopoverContent.displayName = PopoverPrimitive.Content.displayName

export { ModalSafePopover, ModalSafePopoverTrigger, ModalSafePopoverContent }