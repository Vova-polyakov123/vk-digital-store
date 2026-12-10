import { getDb } from './_lib/db';
import { HttpError, methodNotAllowed, noStore, sendError } from './_lib/http';
function safeFileUrl(value) {
    const url = value.trim();
    if (!url)
        return null;
    if (url.startsWith('//'))
        return null;
    if (url.startsWith('/'))
        return url;
    if (/^https:\/\//i.test(url))
        return url;
    return null;
}
export default async function handler(req, res) {
    noStore(res);
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.method !== 'GET')
        return methodNotAllowed(res, 'GET');
    try {
        const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
        if (!/^[a-f0-9]{64}$/i.test(token)) {
            throw new HttpError(403, 'Недействительный токен доступа');
        }
        const db = await getDb(true);
        const purchase = db.purchases.find((item) => item.token === token);
        if (!purchase)
            throw new HttpError(404, 'Ссылка не найдена или устарела');
        if (purchase.status !== 'paid') {
            throw new HttpError(403, 'Платёж ещё не подтверждён. Попробуйте через минуту.');
        }
        const product = db.products.find((item) => item.id === purchase.productId);
        const fileUrl = safeFileUrl(purchase.fileUrl || product?.fileUrl || '');
        if (!fileUrl) {
            throw new HttpError(404, 'Файл временно недоступен. Напишите в поддержку.');
        }
        return res.redirect(302, fileUrl);
    }
    catch (error) {
        return sendError(res, error);
    }
}
