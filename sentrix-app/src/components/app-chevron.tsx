import { SymbolView } from "expo-symbols"
import type { ComponentProps } from "react"
import { useTheme } from "../theme-provider"

type ChevronDirection = "down" | "left" | "right" | "up"

const chevronNames: Record<ChevronDirection, ComponentProps<typeof SymbolView>["name"]> = {
  down: { ios: "chevron.down", android: "keyboard_arrow_down", web: "keyboard_arrow_down" },
  left: { ios: "chevron.left", android: "keyboard_arrow_left", web: "keyboard_arrow_left" },
  right: { ios: "chevron.right", android: "keyboard_arrow_right", web: "keyboard_arrow_right" },
  up: { ios: "chevron.up", android: "keyboard_arrow_up", web: "keyboard_arrow_up" },
}

export function AppChevron({
  direction,
  size = 18,
  tintColor,
}: {
  direction: ChevronDirection
  size?: number
  tintColor?: string
}) {
  const { colors } = useTheme()

  return <SymbolView name={chevronNames[direction]} size={size} tintColor={tintColor ?? colors.accent} />
}