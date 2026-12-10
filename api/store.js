import crypto from 'node:crypto';
import { getDb, getStorageMode, isPersistentStorage, mutateDb } from './_lib/db';
import { HttpError, methodNotAllowed, noStore, readBody, sendError } from './_lib/http';
import { getAppId, getGroupId, getSupportConfig, resolveViewer } from './_lib/vk';
import { CATEGORIES } from './_lib/types';
const MAX_ADMIN_ORDERS = 100;
function text(value, max, fallback = '') {
    const result = typeof value === 'string' ? value : fallback;
    return result
        // oxlint-disable-next-line eslint/no-control-regex
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, max);
}
function integer(value, min, max, fallback) {
    const parsed = Math.round(Number(value));
    if (!Number.isFinite(parsed))
        return fallback;
    return Math.min(max, Math.max(min, parsed));
}
function safeUrl(value) {
    const url = text(value, 2000);
    if (!url)
        return '';
    if (url.startsWith('//'))
        throw new HttpError(400, 'Ссылка не должна начинаться с //');
    if (url.startsWith('/'))
        return url;
    if (/^https:\/\//i.test(url))
        return url;
    throw new HttpError(400, 'Ссылка должна начинаться с https:// или /');
}
function productInput(input, existing) {
    const title = text(input?.title, 80, existing?.title || '');
    if (!title)
        throw new HttpError(400, 'Укажите название товара');
    const category = CATEGORIES.includes(input?.category)
        ? input.category
        : existing?.category || 'Гайды';
    const description = text(input?.description, 4000, existing?.description || '');
    const shortDescription = text(input?.shortDescription || input?.description, 220, existing?.shortDescription || '');
    const rawHighlights = Array.isArray(input?.highlights)
        ? input.highlights
        : typeof input?.highlights === 'string'
            ? input.highlights.split('\n')
            : existing?.highlights || [];
    const highlights = rawHighlights
        .map((item) => text(item, 180))
        .filter(Boolean)
        .slice(0, 15);
    const price = integer(input?.price, 1, 1_000_000, existing?.price || 1);
    const format = text(input?.format, 16, existing?.format || 'PDF').toUpperCase() || 'PDF';
    const size = text(input?.size, 40, existing?.size || '');
    const coverUrl = safeUrl(input?.coverUrl ?? existing?.coverUrl);
    const fileUrl = safeUrl(input?.fileUrl ?? existing?.fileUrl);
    if (!fileUrl)
        throw new HttpError(400, 'Укажите ссылку на файл товара');
    const badge = text(input?.badge, 24, existing?.badge || '');
    return {
        id: existing?.id || `p_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        title,
        category,
        description,
        shortDescription,
        highlights,
        price,
        format,
        size,
        coverUrl,
        fileUrl,
        badge: badge || undefined,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: existing ? Date.now() : undefined,
    };
}
function publicProduct(product, sales) {
    return {
        id: product.id,
        title: product.title,
        category: product.category,
        description: product.description,
        shortDescription: product.shortDescription,
        highlights: product.highlights,
        price: product.price,
        format: product.format,
        size: product.size,
        coverUrl: product.coverUrl,
        badge: product.badge,
        createdAt: product.createdAt,
        sales,
    };
}
function adminProduct(product, sales) {
    return { ...publicProduct(product, sales), fileUrl: product.fileUrl };
}
function publicPurchase(purchase) {
    return {
        orderId: purchase.orderId,
        productId: purchase.productId,
        title: purchase.title,
        format: purchase.format,
        coverUrl: purchase.coverUrl,
        amount: purchase.amount,
        date: purchase.date,
        status: purchase.status,
        downloadUrl: purchase.status === 'paid' && purchase.token
            ? `/api/download?token=${encodeURIComponent(purchase.token)}`
            : undefined,
    };
}
function adminOrder(purchase) {
    return {
        ...publicPurchase(purchase),
        userId: purchase.userId,
        token: purchase.token,
        transactionId: purchase.transactionId,
        promoCode: purchase.promoCode,
        createdAt: purchase.createdAt,
        paidAt: purchase.paidAt,
    };
}
function publicReview(review) {
    return {
        id: review.id,
        productId: review.productId,
        userName: review.userName,
        text: review.text,
        rating: review.rating,
        date: review.date,
    };
}
function computeStats(db) {
    const paid = db.purchases.filter((purchase) => purchase.status === 'paid');
    const revenue = paid.reduce((sum, purchase) => sum + purchase.amount, 0);
    const customers = new Set(paid.map((purchase) => purchase.userId)).size;
    return {
        sales: paid.length,
        revenue,
        averageCheck: paid.length ? Math.round(revenue / paid.length) : 0,
        pending: db.purchases.filter((purchase) => purchase.status === 'pending').length,
        products: db.products.length,
        reviews: db.reviews.length,
        customers,
    };
}
function buildStorePayload(db, viewer) {
    const salesByProduct = new Map();
    for (const purchase of db.purchases) {
        if (purchase.status !== 'paid')
            continue;
        salesByProduct.set(purchase.productId, (salesByProduct.get(purchase.productId) || 0) + 1);
    }
    const products = db.products.map((product) => {
        const sales = salesByProduct.get(product.id) || 0;
        return viewer.isAdmin ? adminProduct(product, sales) : publicProduct(product, sales);
    });
    const myPurchases = viewer.id
        ? db.purchases
            .filter((purchase) => purchase.userId === viewer.id)
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(publicPurchase)
        : [];
    let admin;
    if (viewer.isAdmin) {
        admin = {
            stats: computeStats(db),
            orders: [...db.purchases]
                .sort((a, b) => b.createdAt - a.createdAt)
                .slice(0, MAX_ADMIN_ORDERS)
                .map(adminOrder),
            referrals: db.referrals,
            notifications: db.notifications.slice(0, 20),
            storage: getStorageMode(),
            persistent: isPersistentStorage(),
        };
    }
    return {
        mode: viewer.demo ? 'demo' : 'live',
        viewer,
        appId: getAppId(),
        groupId: getGroupId(),
        support: getSupportConfig(),
        products,
        promos: db.promos.map((promo) => ({ code: promo.code, discountPercent: promo.discountPercent })),
        reviews: [...db.reviews].sort((a, b) => b.createdAt - a.createdAt).slice(0, 300).map(publicReview),
        purchases: myPurchases,
        referralCount: viewer.id ? db.referrals[String(viewer.id)] || 0 : 0,
        admin,
        serverTime: Date.now(),
    };
}
export default async function handler(req, res) {
    noStore(res);
    try {
        const body = readBody(req);
        const viewer = resolveViewer(req);
        if (req.method === 'GET') {
            const db = await getDb(true);
            return res.status(200).json(buildStorePayload(db, viewer));
        }
        if (req.method !== 'POST')
            return methodNotAllowed(res, 'GET, POST');
        if (viewer.invalid) {
            throw new HttpError(401, 'Не удалось подтвердить сессию ВКонтакте. Откройте приложение заново.');
        }
        if (!viewer.demo && !viewer.verified) {
            throw new HttpError(401, 'Подтвердите вход через ВКонтакте.');
        }
        const action = text(body.action, 40);
        const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
        if (action === 'add_review') {
            if (!viewer.id)
                throw new HttpError(401, 'Не удалось определить пользователя');
            const review = await mutateDb((db) => {
                const productId = text(payload.productId, 80);
                const product = db.products.find((item) => item.id === productId);
                if (!product)
                    throw new HttpError(404, 'Товар не найден');
                const owned = db.purchases.some((purchase) => purchase.userId === viewer.id &&
                    purchase.productId === productId &&
                    purchase.status === 'paid');
                if (!owned)
                    throw new HttpError(403, 'Отзыв можно оставить только после покупки');
                const reviewText = text(payload.text, 800);
                if (reviewText.length < 3)
                    throw new HttpError(400, 'Отзыв слишком короткий');
                if (db.reviews.some((item) => item.userId === viewer.id && item.productId === productId)) {
                    throw new HttpError(409, 'Вы уже оставили отзыв об этом товаре');
                }
                const entry = {
                    id: `r_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
                    productId,
                    userId: viewer.id,
                    userName: text(payload.userName, 60, 'Участник клуба') || 'Участник клуба',
                    text: reviewText,
                    rating: integer(payload.rating, 1, 5, 5),
                    date: new Date().toLocaleDateString('ru-RU'),
                    createdAt: Date.now(),
                };
                db.reviews.unshift(entry);
                return publicReview(entry);
            });
            return res.status(200).json({ ok: true, review });
        }
        if (!viewer.isAdmin) {
            throw new HttpError(403, 'Доступ только для владельца клуба');
        }
        if (action === 'add_product') {
            const product = await mutateDb((db) => {
                const created = productInput(payload);
                db.products.unshift(created);
                return created;
            });
            return res.status(200).json({ ok: true, product });
        }
        if (action === 'update_product') {
            const product = await mutateDb((db) => {
                const id = text(payload.id, 80);
                const index = db.products.findIndex((item) => item.id === id);
                if (index === -1)
                    throw new HttpError(404, 'Товар не найден');
                const updated = productInput(payload, db.products[index]);
                db.products[index] = updated;
                return updated;
            });
            return res.status(200).json({ ok: true, product });
        }
        if (action === 'delete_product') {
            await mutateDb((db) => {
                const id = text(payload.id, 80);
                if (!id)
                    throw new HttpError(400, 'Не указан товар');
                db.products = db.products.filter((item) => item.id !== id);
                db.reviews = db.reviews.filter((review) => review.productId !== id);
            });
            return res.status(200).json({ ok: true });
        }
        if (action === 'add_promo') {
            const promo = await mutateDb((db) => {
                const code = text(payload.code, 24).toUpperCase();
                if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
                    throw new HttpError(400, 'Промокод: 3–24 символа, только A-Z, 0-9, _ и -');
                }
                const discountPercent = integer(payload.discountPercent, 1, 90, 10);
                const entry = { code, discountPercent, createdAt: Date.now() };
                db.promos = [entry, ...db.promos.filter((item) => item.code !== code)];
                return entry;
            });
            return res.status(200).json({ ok: true, promo });
        }
        if (action === 'delete_promo') {
            await mutateDb((db) => {
                const code = text(payload.code, 24).toUpperCase();
                db.promos = db.promos.filter((promo) => promo.code !== code);
            });
            return res.status(200).json({ ok: true });
        }
        if (action === 'delete_review') {
            await mutateDb((db) => {
                const id = text(payload.id, 80);
                db.reviews = db.reviews.filter((review) => review.id !== id);
            });
            return res.status(200).json({ ok: true });
        }
        if (action === 'confirm_order') {
            const result = await mutateDb((db) => {
                const orderId = text(payload.orderId, 120);
                const purchase = db.purchases.find((item) => item.orderId === orderId);
                if (!purchase)
                    throw new HttpError(404, 'Заказ не найден');
                if (purchase.status === 'paid') {
                    return { orderId: purchase.orderId, alreadyPaid: true };
                }
                purchase.status = 'paid';
                purchase.token = purchase.token || crypto.randomBytes(32).toString('hex');
                purchase.paidAt = Date.now();
                purchase.transactionId = `manual_${viewer.id}_${Date.now()}`;
                if (purchase.refId && purchase.refId !== purchase.userId) {
                    const key = String(purchase.refId);
                    db.referrals[key] = (db.referrals[key] || 0) + 1;
                }
                db.notifications.unshift({
                    receivedAt: Date.now(),
                    orderId: purchase.orderId,
                    transactionId: purchase.transactionId,
                    amount: purchase.amount,
                    status: 'manual_paid',
                    message: `Подтверждено администратором ${viewer.id}`,
                });
                return { orderId: purchase.orderId, alreadyPaid: false };
            });
            return res.status(200).json({ ok: true, ...result });
        }
        throw new HttpError(400, 'Неизвестное действие');
    }
    catch (error) {
        return sendError(res, error);
    }
}
