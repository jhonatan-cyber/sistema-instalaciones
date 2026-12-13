import type { InstallationKitInput } from "@/modules/installation-kits/application/validations/installation-kit";

export type InstallationKitComponent =
  InstallationKitInput["components"][number];

export function normalizeInstallationKitComponents(
  components: unknown,
): InstallationKitComponent[] {
  if (!Array.isArray(components)) return [{ name: "", quantity: 1 }];

  return components.map((component) => {
    if (typeof component === "string") {
      return { name: component, quantity: 1 };
    }
    if (typeof component === "object" && component !== null) {
      const value = component as {
        name?: string;
        quantity?: number;
        productId?: string;
      };
      return {
        name: value.name || "",
        quantity: value.quantity || 1,
        productId: value.productId || undefined,
      };
    }
    return { name: "", quantity: 1 };
  });
}

export function getInstallationKitStats(
  components: InstallationKitComponent[],
  features: string[],
) {
  return {
    totalComponents: components.filter((component) => component.name.trim())
      .length,
    totalFeatures: features.filter((feature) => feature.trim()).length,
    totalItems: components.reduce(
      (total, component) => total + (Number(component.quantity) || 0),
      0,
    ),
  };
}

export function prepareInstallationKitPayload(
  data: InstallationKitInput,
): InstallationKitInput {
  return {
    ...data,
    status: "active",
    components: data.components.filter((component) => component.name.trim()),
    features: data.features?.filter((feature) => feature.trim()) || [],
  };
}
