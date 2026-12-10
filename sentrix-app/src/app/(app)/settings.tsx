import { SettingsView } from "../../features/account/settings-view"
import { useTheme } from "../../theme-provider"

export default function SettingsScreen() {
  const { mode, toggleTheme } = useTheme()
  return <SettingsView mode={mode} onToggleTheme={toggleTheme} />
}