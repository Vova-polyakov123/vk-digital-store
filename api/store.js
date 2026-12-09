let memDb = { products: [], promos: [], purchases: [], reviews: [], referrals: {} };
async function loadGitHubDb() {
    const token = process.env.GH_DB_TOKEN;
    const repo = 'Vova-polyakov123/vk-digital-store';
    if (!token)
        return memDb;
    try {
        const r = await fetch(`https://github.com{repo}/contents/db.json`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' }
        });
        if (!r.ok)
            return memDb;
        const j = await r.json();
        const content = Buffer.from(j.content, 'base64').toString('utf8');
        memDb = JSON.parse(content);
        return memDb;
    }
    catch {
        return memDb;
    }
}
async function saveGitHubDb(data) {
    memDb = data;
    const token = process.env.GH_DB_TOKEN;
    const repo = 'Vova-polyakov123/vk-digital-store';
    if (!token)
        return;
    try {
        let sha;
        const getRes = await fetch(`https://github.com{repo}/contents/db.json`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' }
        });
        if (getRes.ok) {
            const j = await getRes.json();
            sha = j.sha;
        }
        await fetch(`https://github.com{repo}/contents/db.json`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: 'chore: update store db', content: Buffer.from(JSON.stringify(data, null, 2)).toString('base64'), sha })
        });
    }
    catch { }
}
export default async function handler(req, res) {
    const db = await loadGitHubDb();
    if (req.method === 'GET')
        return res.status(200).json(db);
    if (req.method === 'POST') {
        const { action, payload } = req.body || {};
        if (action === 'add_product')
            db.products = [payload, ...db.products];
        if (action === 'del_product')
            db.products = db.products.filter((p) => p.id !== payload.id);
        if (action === 'add_promo')
            db.promos = [payload, ...db.promos.filter((c) => c.code !== payload.code)];
        if (action === 'del_promo')
            db.promos = db.promos.filter((c) => c.code !== payload.code);
        if (action === 'add_purchase') {
            db.purchases = [payload, ...db.purchases];
            if (payload.refId && payload.refId !== payload.userId) {
                db.referrals[payload.refId] = (db.referrals[payload.refId] || 0) + 1;
            }
        }
        if (action === 'add_review')
            db.reviews = [payload, ...db.reviews];
        await saveGitHubDb(db);
        return res.status(200).json(db);
    }
    return res.status(405).end();
}
