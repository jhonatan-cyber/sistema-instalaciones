import type * as React from 'react'
import type * as ToastPrimitives from '@radix-ui/react-toast'

type ForwardRefComponent<Primitive extends React.ElementType> = React.ForwardRefExoticComponent<
  React.ComponentPropsWithoutRef<Primitive> &
    React.RefAttributes<React.ElementRef<Primitive>>
>

export type ToastProps = React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> & {
  variant?: 'default' | 'destructive'
}

export type ToastActionElement = React.ReactElement<typeof ToastAction>

export declare const ToastProvider: typeof ToastPrimitives.Provider
export declare const ToastViewport: ForwardRefComponent<typeof ToastPrimitives.Viewport>
export declare const Toast: React.ForwardRefExoticComponent<
  ToastProps & React.RefAttributes<React.ElementRef<typeof ToastPrimitives.Root>>
>
export declare const ToastTitle: ForwardRefComponent<typeof ToastPrimitives.Title>
export declare const ToastDescription: ForwardRefComponent<typeof ToastPrimitives.Description>
export declare const ToastClose: ForwardRefComponent<typeof ToastPrimitives.Close>
export declare const ToastAction: ForwardRefComponent<typeof ToastPrimitives.Action>