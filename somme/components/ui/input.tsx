import * as React from 'react'

import { cn } from '@/lib/utils'
import { capitalizeWords } from '@/lib/format-utils'

// Tipos de input que NO deben capitalizarse
const NO_CAPITALIZE_TYPES = ['email', 'password', 'number', 'tel', 'url', 'search', 'date', 'time', 'datetime-local', 'month', 'week', 'color', 'file', 'hidden']

function Input({ className, type, onChange, onBlur, disableAutoCapitalize = false, ...props }: React.ComponentProps<'input'> & { disableAutoCapitalize?: boolean }) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const inputType = type || 'text'
    
    // Solo capitalizar si no es un tipo que no debe capitalizarse
    if (!disableAutoCapitalize && !NO_CAPITALIZE_TYPES.includes(inputType) && e.target.value) {
      const capitalizedValue = capitalizeWords(e.target.value)
      
      if (capitalizedValue !== e.target.value) {
        e.target.value = capitalizedValue
        
        // Crear un nuevo evento con el valor capitalizado
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            value: capitalizedValue,
          },
        } as React.FocusEvent<HTMLInputElement>
        
        // Disparar onChange con el valor capitalizado
        const changeEvent = {
          ...e,
          target: {
            ...e.target,
            value: capitalizedValue,
          },
        } as React.ChangeEvent<HTMLInputElement>
        
        onChange?.(changeEvent)
      }
    }
    
    onBlur?.(e)
  }

  return (
    <input
      ref={inputRef}
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        className,
      )}
      onChange={onChange}
      onBlur={handleBlur}
      {...props}
    />
  )
}

export { Input }
