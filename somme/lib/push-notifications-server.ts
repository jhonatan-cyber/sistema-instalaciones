import webpush from 'web-push';
import { prisma } from '@/lib/prisma';
import { logger } from "@/lib/server/logger";

let vapidReady = false;
const pushLogPrefix = '🔔 [PUSH]';

function ensureVapidConfigured(): boolean {
    if (vapidReady) return true;

    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@somme.app';

    if (!publicKey || !privateKey) {
        logger.error(`${pushLogPrefix} VAPID keys no configuradas - las notificaciones push no funcionarán`);
        return false;
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidReady = true;
  
    return true;
}

interface PushPayload {
    title: string;
    body: string;
    icon?: string;
    url?: string;
    tag?: string;
    data?: Record<string, unknown>;
    vibrate?: number[];
    silent?: boolean;
    requireInteraction?: boolean;
}

interface PushSendResult {
    success: boolean;
    sent: number;
    failed: number;
    reason?: 'no_subscriptions' | 'vapid_not_configured';
    error?: unknown;
}

export async function sendPushNotification(userId: string, payload: PushPayload): Promise<PushSendResult> {
    try {
        if (!ensureVapidConfigured()) {
            return { success: false, sent: 0, failed: 0, reason: 'vapid_not_configured' };
        }

        const subscriptions = await prisma.pushSubscription.findMany({
            where: { userId },
        });

        if (subscriptions.length === 0) {
            return { success: false, sent: 0, failed: 0, reason: 'no_subscriptions' };
        }

        const payloadString = JSON.stringify(payload);
        const results = await Promise.all(
            subscriptions.map(async (sub: { endpoint: string; p256dh: string; auth: string; id: string }) => {
                try {
                    await webpush.sendNotification(
                        {
                            endpoint: sub.endpoint,
                            keys: {
                                p256dh: sub.p256dh,
                                auth: sub.auth,
                            },
                        },
                        payloadString
                    );
                    return { sent: 1, failed: 0 };
                } catch (error) {
                    const err = error as { message?: string; statusCode?: number };
                    logger.error(`❌ ${pushLogPrefix} Error enviando notificación:`, err?.message || error);

                    if (err?.statusCode === 410 || err?.statusCode === 404) {
                        await prisma.pushSubscription
                            .delete({ where: { id: sub.id } })
                            .catch((deleteError) => logger.error(deleteError));
                    }

                    return { sent: 0, failed: 1 };
                }
            })
        );

        const sent = results.reduce((total, item) => total + item.sent, 0);
        const failed = results.reduce((total, item) => total + item.failed, 0);

        return { success: true, sent, failed };
    } catch (error) {
        logger.error(`❌ ${pushLogPrefix} Error en sendPushNotification:`, error);
        return { success: false, sent: 0, failed: 0, error };
    }
}

export async function sendPushNotificationToRole(roleName: string, payload: PushPayload) {
    // Implementación para enviar a todos los usuarios de un rol
    const users = await prisma.user.findMany({
        where: { role: { name: roleName } },
        select: { id: true }
    });

    const results = await Promise.all(users.map((user) => sendPushNotification(user.id, payload)));
    const totalSent = results.reduce((total, result) => total + (result.sent || 0), 0);
    const totalFailed = results.reduce((total, result) => total + (result.failed || 0), 0);

    return { success: true, totalSent, totalFailed };
}
