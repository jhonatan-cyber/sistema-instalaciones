import { router } from "expo-router"
import { MobileModulesCatalogView } from "../../../features/modules/modules-view"
import type { MobileModuleDefinition } from "../../../features/modules/module-view-model"

export default function ModulesScreen() {
  function openModule(module: MobileModuleDefinition) {
    router.push({ pathname: "/modules/[module]", params: { module: module.id } })
  }

  return <MobileModulesCatalogView onSelect={openModule} />
}