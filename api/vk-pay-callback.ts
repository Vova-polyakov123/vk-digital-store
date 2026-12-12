import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { mutateDb } from './_lib/db.js';
import { HttpError, methodNotAllowed, noStore, readBody, sendError } from './_lib/http.js';
import {
  decodeBase64Json,
  getPayClientId,
  isDemoPay,
  getPayPublicKey,
  verifyPayNotification,
} from './_lib/vk.js';

interface PayBody {
  transaction_id?: string | number;
  notify_type?: string;
  amount?: string | number;
  currency?: string;
  status?: string;
  merchant_param?: { order_id?: string | number };
  order_id?: string | number;
  merchant_data?: string;
}

function payHeader(status: 'OK' | 'ERROR', error?: { code: string; message: string }) {
  const header: Record<string, unknown> = {
    status,
    ts: Math.floor(Date.now() / 1000),
    client_id: getPayClientId(),
  };
  if (error) header.error = error;
  return header;
}

function okResponse(res: VercelResponse, transactionId: string, notifyType: string) {
  const ackType = notifyType === 'payment' ? 'payment_delivered' : notifyType || 'payment_delivered';
  return res.status(200).json({
    body: { transaction_id: transactionId, notify_type: ackType },
    header: payHeader('OK'),
  });
}

function errorResponse(
  res: VercelResponse,
  transactionId: string,
  notifyType: string,
  code: string,
  message: string,
) {
  return res.status(200).json({
    body: { transaction_id: transactionId, notify_type: notifyType || 'payment' },
    header: payHeader('ERROR', { code, message }),
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  noStore(res);
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');

  try {
    if (isDemoPay()) {
      throw new HttpError(403, 'Callback отключён: VK Pay работает в демо-режиме.');
    }

    const body = readBody(req);
    const data = typeof body.data === 'string' ? body.data : '';
    const signature = typeof body.signature === 'string'
      ? body.signature.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/')
      : '';
    if (!data || !signature) throw new HttpError(400, 'Некорректное уведомление VK Pay');

    const publicKey = getPayPublicKey();
    if (!publicKey) {
      throw new HttpError(503, 'Не настроен публичный ключ VK Pay (VK_PAY_PUBLIC_KEY)');
    }
    if (!verifyPayNotification(data, signature, publicKey)) {
      throw new HttpError(403, 'Подпись VK Pay недействительна');
    }

    const payload = decodeBase64Json(data);
    if (!payload || typeof payload !== 'object') {
      throw new HttpError(400, 'Не удалось декодировать данные VK Pay');
    }

    const payBody: PayBody = payload.body && typeof payload.body === 'object' ? payload.body : payload;
    const transactionId = String(payBody.transaction_id || '').trim().slice(0, 120);
    const notifyType = String(payBody.notify_type || 'payment').trim().slice(0, 60);
    const status = String(payBody.status || '').toUpperCase();
    const currency = String(payBody.currency || 'RUB').toUpperCase();
    const orderId = String(
      payBody.merchant_param?.order_id || payBody.order_id || '',
    ).trim().slice(0, 120);

    if (!transactionId) throw new HttpError(400, 'В уведомлении нет transaction_id');
    if (!orderId) throw new HttpError(400, 'В уведомлении нет order_id');

    if (status === 'HOLD') {
      return okResponse(res, transactionId, notifyType);
    }
    if (status !== 'PAID') {
      return errorResponse(
        res,
        transactionId,
        notifyType,
        'ERR_STATUS',
        `Неподдерживаемый статус платежа: ${status || 'неизвестно'}`,
      );
    }

    const receivedAmount = Math.round(Number(payBody.amount));
    if (!Number.isFinite(receivedAmount) || receivedAmount <= 0) {
      return errorResponse(res, transactionId, notifyType, 'ERR_AMOUNT', 'Некорректная сумма платежа');
    }

    let result: { alreadyPaid: boolean };
    try {
      result = await mutateDb((db) => {
        const purchase = db.purchases.find((item) => item.orderId === orderId);
        if (!purchase) throw new HttpError(404, 'Заказ не найден');
        if (purchase.status === 'paid') {
          return { alreadyPaid: true };
        }
        if (currency !== 'RUB') {
          throw new HttpError(409, 'Неподдерживаемая валюта платежа');
        }
        if (receivedAmount !== Math.round(purchase.amount)) {
          throw new HttpError(409, 'Сумма платежа не совпадает с суммой заказа');
        }

        purchase.status = 'paid';
        purchase.token = purchase.token || crypto.randomBytes(32).toString('hex');
        purchase.transactionId = transactionId;
        purchase.paidAt = Date.now();

        if (purchase.refId && purchase.refId !== purchase.userId) {
          const key = String(purchase.refId);
          db.referrals[key] = (db.referrals[key] || 0) + 1;
        }

        db.notifications.unshift({
          receivedAt: Date.now(),
          orderId: purchase.orderId,
          transactionId,
          amount: purchase.amount,
          status: 'vk_pay_paid',
          message: 'Платёж подтверждён уведомлением VK Pay',
        });

        return { alreadyPaid: false };
      });
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) {
        console.warn('[vk-pay] business error', { orderId, amount: receivedAmount, message: error.message });
        const code = error.message.includes('Сумма') ? 'ERR_AMOUNT' : 'ERR_ARGUMENTS';
        return errorResponse(res, transactionId, notifyType, code, error.message);
      }
      throw error;
    }

    return okResponse(res, transactionId, result.alreadyPaid ? notifyType : 'payment_delivered');
  } catch (error) {
    return sendError(res, error);
  }
}
