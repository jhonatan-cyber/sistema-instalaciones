import { describe, expect, it } from "vitest";
import {
  formatProjectType,
  getStatusMeta,
  normalizeStatus,
} from "./quote-requests-model";

describe("store quote requests model", () => {
  it("normalizes all processing statuses for the dashboard filters", () => {
    expect(normalizeStatus("new")).toBe("new");
    expect(normalizeStatus("reviewing")).toBe("in_progress");
    expect(normalizeStatus("quoted")).toBe("in_progress");
    expect(normalizeStatus("contacted")).toBe("in_progress");
    expect(normalizeStatus("rejected")).toBe("closed");
  });

  it("keeps the existing labels for project types and status badges", () => {
    expect(formatProjectType("residential")).toBe("Residencial");
    expect(formatProjectType("industrial")).toBe("Industrial");
    expect(formatProjectType("unknown")).toBe("Comercial");
    expect(getStatusMeta("closed")).toMatchObject({ label: "Cerrada" });
  });
});
