import * as React from 'react'

import { cn } from '@/lib/utils'
import { capitalizeFirst } from '@/lib/format-utils'

function Textarea({ className, onChange, onBlur, ...props }: React.ComponentProps<'textarea'>) {
  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    if (e.target.value) {
      const capitalizedValue = capitalizeFirst(e.target.value)
      
      if (capitalizedValue !== e.target.value) {
        e.target.value = capitalizedValue
        
        // Disparar onChange con el valor capitalizado
        const changeEvent = {
          ...e,
          target: {
            ...e.target,
            value: capitalizedValue,
          },
        } as React.ChangeEvent<HTMLTextAreaElement>
        
        onChange?.(changeEvent)
      }
    }
    
    onBlur?.(e)
  }

  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        className,
      )}
      onChange={onChange}
      onBlur={handleBlur}
      {...props}
    />
  )
}

export { Textarea }
