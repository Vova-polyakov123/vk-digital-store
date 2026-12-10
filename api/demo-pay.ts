import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { mutateDb } from './_lib/db';
import { HttpError, methodNotAllowed, noStore, readBody, sendError } from './_lib/http';
import { isDemoPay, resolveViewer } from './_lib/vk';

function text(value: unknown, max: number): string {
  return (typeof value === 'string' ? value : '')
    // oxlint-disable-next-line eslint/no-control-regex
    .replace(/[\u0000-\u001f]/g, '')
    .trim()
    .slice(0, max);
}

/**
 * Демонстрационное подтверждение оплаты. Работает только когда боевые ключи
 * VK Pay не настроены. В боевом режиме эндпоинт всегда отвечает 403.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res);
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');

  try {
    if (!isDemoPay()) {
      throw new HttpError(403, 'Демо-оплата отключена: настроены боевые ключи VK Pay.');
    }

    const body = readBody(req);
    const viewer = resolveViewer(req);
    if (viewer.invalid) throw new HttpError(401, 'Не удалось подтвердить сессию ВКонтакте.');
    if (!viewer.id) throw new HttpError(401, 'Не удалось определить пользователя.');

    const orderId = text(body.orderId, 120);
    if (!orderId) throw new HttpError(400, 'Не указан заказ');

    const result = await mutateDb((db) => {
      const purchase = db.purchases.find((item) => item.orderId === orderId);
      if (!purchase) throw new HttpError(404, 'Заказ не найден');
      if (purchase.userId !== viewer.id) {
        throw new HttpError(403, 'Этот заказ принадлежит другому пользователю');
      }
      if (purchase.status === 'paid') {
        return {
          orderId: purchase.orderId,
          alreadyPaid: true,
          downloadUrl: purchase.token
            ? `/api/download?token=${encodeURIComponent(purchase.token)}`
            : undefined,
        };
      }

      purchase.status = 'paid';
      purchase.token = crypto.randomBytes(32).toString('hex');
      purchase.paidAt = Date.now();
      purchase.transactionId = `demo_${viewer.id}_${Date.now()}`;

      if (purchase.refId && purchase.refId !== purchase.userId) {
        const key = String(purchase.refId);
        db.referrals[key] = (db.referrals[key] || 0) + 1;
      }

      db.notifications.unshift({
        receivedAt: Date.now(),
        orderId: purchase.orderId,
        transactionId: purchase.transactionId,
        amount: purchase.amount,
        status: 'demo_paid',
        message: 'Демонстрационная оплата без списания средств',
      });

      return {
        orderId: purchase.orderId,
        alreadyPaid: false,
        downloadUrl: `/api/download?token=${encodeURIComponent(purchase.token)}`,
      };
    });

    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}
