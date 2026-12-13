import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PWAInstallPrompt } from "./pwa-install-prompt";

const mocks = vi.hoisted(() => {
  const storeAnalytics = vi.fn();
  return {
    toast: vi.fn(),
    storeAnalytics,
    serviceWorker: { storeAnalytics },
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));
vi.mock("@/lib/pwa-service-worker", () => ({
  usePWAServiceWorker: () => ({
    isReady: true,
    version: "2.0.0",
    serviceWorker: mocks.serviceWorker,
  }),
}));
vi.mock("@/lib/server/logger", () => ({ logger: { error: vi.fn() } }));

function createBeforeInstallPrompt(
  outcome: "accepted" | "dismissed" = "accepted",
) {
  const event = new Event("beforeinstallprompt", {
    cancelable: true,
  }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{
      outcome: "accepted" | "dismissed";
      platform: string;
    }>;
  };
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome, platform: "web" });
  return event;
}

describe("PWAInstallPrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.stubGlobal("navigator", {
      userAgent: "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile",
      platform: "Android",
      onLine: true,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the install prompt and records accepted installation", async () => {
    render(<PWAInstallPrompt />);

    const installEvent = createBeforeInstallPrompt();
    fireEvent(window, installEvent);
    expect(await screen.findByText("Instalar SENTRIX")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Instalar" }));

    await waitFor(() => expect(installEvent.prompt).toHaveBeenCalledOnce());
    expect(mocks.storeAnalytics).toHaveBeenCalledWith(
      "pwa_install_accepted",
      expect.objectContaining({ platform: "Android" }),
    );
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Instalando aplicación..." }),
    );
    expect(localStorage.getItem("pwa-install-prompt-seen")).toBe("true");
  });

  it("hides prompts and confirms success when the appinstalled event fires", async () => {
    render(<PWAInstallPrompt />);
    const installEvent = createBeforeInstallPrompt();
    fireEvent(window, installEvent);
    expect(await screen.findByText("Instalar SENTRIX")).toBeInTheDocument();

    fireEvent(window, new Event("appinstalled"));

    expect(await screen.findByText("PWA Instalada")).toBeInTheDocument();
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "¡App instalada exitosamente!" }),
    );
    expect(mocks.storeAnalytics).toHaveBeenCalledWith(
      "pwa_installed",
      expect.objectContaining({ platform: "Android" }),
    );
  });
});
