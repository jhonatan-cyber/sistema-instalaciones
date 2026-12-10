import { useLocalSearchParams } from "expo-router"
import { useAuth } from "../../auth/auth-provider"
import { LearningView } from "../../features/learning/learning-view"

export default function LearningScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>()
  const { user } = useAuth()
  const requestedSection = Array.isArray(section) ? section[0] : section
  const initialSection = requestedSection === "guides" ? "guides" : "glossary"

  return (
    <LearningView
      initialSection={initialSection}
      key={initialSection}
      ownerId={user?.id ?? ""}
    />
  )
}