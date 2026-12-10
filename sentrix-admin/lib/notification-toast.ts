import { toast } from "sonner"

interface NotificationToastData {
  title: string
  body: string
  link?: string
}

export function showRealtimeNotificationToast(
  notification: NotificationToastData,
  onNavigate: (link: string) => void,
) {
  const link = notification.link

  toast(notification.title || "Nueva notificación", {
    description: notification.body,
    action: link
      ? {
          label: "Ver",
          onClick: () => onNavigate(link),
        }
      : undefined,
  })
}