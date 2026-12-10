import crypto from 'node:crypto';
import { mutateDb } from './_lib/db';
import { HttpError, methodNotAllowed, noStore, readBody, sendError } from './_lib/http';
import { createAppSign, createMerchantData, createMerchantSign, env, getAppId, getMerchantId, isDemoPay, paymentDescription, resolveViewer, } from './_lib/vk';
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;
function text(value, max) {
    return (typeof value === 'string' ? value : '')
        // oxlint-disable-next-line eslint/no-control-regex
        .replace(/[\u0000-\u001f]/g, '')
        .trim()
        .slice(0, max);
}
function finalPrice(price, promo) {
    if (!promo)
        return Math.max(1, Math.round(price));
    return Math.max(1, Math.round(price * (1 - promo.discountPercent / 100)));
}
export default async function handler(req, res) {
    noStore(res);
    if (req.method !== 'POST')
        return methodNotAllowed(res, 'POST');
    try {
        const body = readBody(req);
        const viewer = resolveViewer(req);
        const demo = isDemoPay();
        if (viewer.invalid) {
            throw new HttpError(401, 'Не удалось подтвердить сессию ВКонтакте. Откройте приложение заново.');
        }
        if (!demo && !viewer.verified) {
            throw new HttpError(401, 'Оплата доступна только внутри приложения ВКонтакте.');
        }
        if (!viewer.id) {
            throw new HttpError(401, 'Не удалось определить пользователя ВКонтакте.');
        }
        const productId = text(body.productId, 80);
        if (!productId)
            throw new HttpError(400, 'Не указан товар');
        const promoCode = text(body.promoCode, 24).toUpperCase();
        const rawRefId = Number(body.refId || 0);
        const refId = Number.isFinite(rawRefId) && rawRefId > 0 && rawRefId !== viewer.id
            ? Math.round(rawRefId)
            : undefined;
        const order = await mutateDb((db) => {
            const product = db.products.find((item) => item.id === productId);
            if (!product)
                throw new HttpError(404, 'Товар не найден или снят с продажи');
            const promo = promoCode
                ? db.promos.find((item) => item.code === promoCode) || null
                : null;
            if (promoCode && !promo)
                throw new HttpError(404, 'Промокод не найден');
            const amount = finalPrice(product.price, promo);
            const now = Date.now();
            // Удаляем только зависшие неоплаченные заказы, чтобы база не разрасталась.
            db.purchases = db.purchases.filter((purchase) => purchase.status === 'paid' || now - purchase.createdAt < PENDING_TTL_MS);
            const orderId = `ord_${now}_${crypto.randomBytes(4).toString('hex')}`;
            const pending = {
                orderId,
                userId: viewer.id,
                productId: product.id,
                title: product.title,
                format: product.format,
                coverUrl: product.coverUrl,
                fileUrl: product.fileUrl,
                amount,
                date: new Date().toLocaleDateString('ru-RU'),
                status: 'pending',
                token: '',
                refId,
                promoCode: promo?.code,
                discountPercent: promo?.discountPercent,
                createdAt: now,
            };
            db.purchases.unshift(pending);
            return {
                orderId,
                amount,
                discountPercent: promo?.discountPercent || 0,
                productTitle: product.title,
            };
        });
        if (demo) {
            return res.status(200).json({
                mode: 'demo',
                ...order,
                description: paymentDescription(order.productTitle),
            });
        }
        const appId = getAppId();
        const merchantId = getMerchantId();
        const privateKey = env('VK_MERCHANT_PRIVATE_KEY');
        const appSecret = env('VK_APP_SECRET');
        if (!appId)
            throw new HttpError(500, 'Не настроен VK_APP_ID');
        if (!merchantId)
            throw new HttpError(500, 'Не настроен VK_MERCHANT_ID');
        if (!privateKey)
            throw new HttpError(500, 'Не настроен приватный ключ продавца');
        if (!appSecret)
            throw new HttpError(500, 'Не настроен VK_APP_SECRET');
        const ts = Math.floor(Date.now() / 1000);
        const description = paymentDescription(order.productTitle);
        const merchantData = createMerchantData(order.orderId, ts, order.amount);
        const merchantSign = createMerchantSign(merchantData, privateKey);
        // Порядок ключей в data важен: подпись приложения считается по этой строке.
        const data = {
            currency: 'RUB',
            merchant_data: merchantData,
            merchant_sign: merchantSign,
            order_id: order.orderId,
            ts,
        };
        const sign = createAppSign({
            amount: order.amount,
            data,
            description,
            merchant_id: merchantId,
            version: 2,
        }, appSecret);
        return res.status(200).json({
            mode: 'live',
            orderId: order.orderId,
            amount: order.amount,
            discountPercent: order.discountPercent,
            productTitle: order.productTitle,
            appId,
            description,
            params: {
                amount: order.amount,
                description,
                merchant_id: merchantId,
                version: 2,
                sign,
                data,
            },
        });
    }
    catch (error) {
        return sendError(res, error);
    }
}
