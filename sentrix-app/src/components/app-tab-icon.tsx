import type { ComponentProps } from "react"
import { SymbolView } from "expo-symbols"
import type { ColorValue } from "react-native"

type SymbolName = ComponentProps<typeof SymbolView>["name"]

export function AppTabIcon({
  color,
  name,
}: {
  color: ColorValue
  name: SymbolName
}) {
  return <SymbolView name={name} size={25} tintColor={color} />
}