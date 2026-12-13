import { describe, expect, it } from "vitest";
import {
  getInstallationKitStats,
  normalizeInstallationKitComponents,
  prepareInstallationKitPayload,
} from "./installation-kit-dialog-model";
import type { InstallationKitInput } from "@/modules/installation-kits/application/validations/installation-kit";

describe("installation-kit-dialog-model", () => {
  it("normalizes legacy string components and malformed values", () => {
    expect(
      normalizeInstallationKitComponents([
        "Sensor",
        { name: "DVR", quantity: 2, productId: "product-1" },
        { name: "Camera", quantity: 0, productId: "" },
        null,
      ]),
    ).toEqual([
      { name: "Sensor", quantity: 1 },
      { name: "DVR", quantity: 2, productId: "product-1" },
      { name: "Camera", quantity: 1, productId: undefined },
      { name: "", quantity: 1 },
    ]);
    expect(normalizeInstallationKitComponents(null)).toEqual([
      { name: "", quantity: 1 },
    ]);
  });

  it("counts named components, non-empty features, and total quantities", () => {
    const components = normalizeInstallationKitComponents([
      { name: "Camera", quantity: 2 },
      { name: " ", quantity: 1 },
      { name: "DVR", quantity: 3 },
    ]);

    expect(
      getInstallationKitStats(components, ["Instalación", " ", "Garantía"]),
    ).toEqual({ totalComponents: 2, totalFeatures: 2, totalItems: 6 });
  });

  it("forces active status and filters empty components and features", () => {
    const payload = prepareInstallationKitPayload({
      name: "Kit CCTV",
      description: "",
      price: 500,
      components: [
        { name: "Camera", quantity: 2 },
        { name: " ", quantity: 1 },
      ],
      features: ["Instalación", " ", "Garantía"],
      warranty: "1",
      installationIncluded: true,
      status: "inactive",
    } as InstallationKitInput);

    expect(payload).toMatchObject({
      name: "Kit CCTV",
      status: "active",
      components: [{ name: "Camera", quantity: 2 }],
      features: ["Instalación", "Garantía"],
    });
  });
});
