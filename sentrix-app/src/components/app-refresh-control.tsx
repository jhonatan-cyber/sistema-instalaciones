import { type ComponentProps } from "react"
import { RefreshControl as NativeRefreshControl } from "react-native"
import { useTheme } from "../theme-provider"

export function RefreshControl(props: ComponentProps<typeof NativeRefreshControl>) {
  const { colors } = useTheme()

  return (
    <NativeRefreshControl
      {...props}
      colors={[colors.accentInk]}
      progressBackgroundColor={colors.surface}
      tintColor={colors.accentInk}
    />
  )
}