import type { ComponentProps, ReactElement } from 'react'
import type * as CheckboxPrimitive from '@radix-ui/react-checkbox'

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root>

export declare function Checkbox(props: CheckboxProps): ReactElement