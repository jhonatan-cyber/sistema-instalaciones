export type SWResponse = {
  [key: string]: unknown;
  success?: boolean;
  error?: string | { message?: string };
  message?: string;
  version?: string;
  data?: unknown;
  isOnline?: boolean;
  offline?: boolean;
};

export async function sendServiceWorkerMessage(
  registration: ServiceWorkerRegistration | null,
  type: string,
  data?: Record<string, unknown>,
): Promise<SWResponse> {
  if (!registration?.active) {
    for (let index = 0; index < 5; index++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (registration?.active) break;
    }

    if (!registration?.active) {
      return {
        success: true,
        offline: true,
        message: "SW no disponible",
      };
    }
  }

  return new Promise((resolve, reject) => {
    let timeoutId: NodeJS.Timeout | null = null;
    let isResolved = false;

    const cleanup = () => {
      isResolved = true;
      if (timeoutId) clearTimeout(timeoutId);
    };

    const handleSuccess = (response: SWResponse) => {
      if (isResolved) return;
      cleanup();
      resolve(response);
    };

    const handleError = (error: string | Error) => {
      if (isResolved) return;
      cleanup();
      reject(error instanceof Error ? error : new Error(error));
    };

    try {
      const messageChannel = new MessageChannel();
      const port1 = messageChannel.port1;

      port1.onmessage = (event: MessageEvent) => {
        try {
          if (!event?.data) {
            handleError("Respuesta vacía del Service Worker");
            return;
          }

          const response = (event.data ?? {}) as SWResponse;

          if ("error" in response && response.error) {
            handleError(
              typeof response.error === "string"
                ? response.error
                : response.error.message || "Error del Service Worker",
            );
            return;
          }

          if ("success" in response && response.success === true) {
            handleSuccess(response);
          } else if ("success" in response && response.success === false) {
            const errorMessage = (() => {
              if ("error" in response && typeof response.error === "string") {
                return response.error;
              }
              if (
                "error" in response &&
                response.error &&
                typeof response.error === "object" &&
                "message" in response.error
              ) {
                return response.error.message || "Error del Service Worker";
              }
              if (
                "message" in response &&
                typeof response.message === "string"
              ) {
                return response.message;
              }
              return "Error desconocido del Service Worker";
            })();
            handleError(errorMessage);
          } else {
            handleSuccess(response);
          }
        } catch (error) {
          handleError(
            error instanceof Error
              ? error.message
              : "Error procesando respuesta",
          );
        }
      };

      timeoutId = setTimeout(() => {
        if (!isResolved) {
          handleError("Timeout esperando respuesta del Service Worker (5s)");
        }
      }, 5000);

      registration.active!.postMessage({ type, ...data }, [
        messageChannel.port2,
      ]);
    } catch (error) {
      handleError(
        error instanceof Error
          ? error.message
          : "Error enviando mensaje al Service Worker",
      );
    }
  });
}
