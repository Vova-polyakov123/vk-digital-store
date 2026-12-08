import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { productId, title, amount, vkUserId } = req.body || {};
  const merchantId = process.env.VK_MERCHANT_ID;
  const privateKey = process.env.VK_MERCHANT_PRIVATE_KEY;

  if (!merchantId || !privateKey) {
    return res.status(200).json({
      mode: 'demo',
      orderId: `demo_${Date.now()}`,
      productId,
      vkUserId
    });
  }

  const orderId = `ord_${Date.now()}_${vkUserId || 0}`;
  const data = JSON.stringify({ orderId, productId, vkUserId });
  const signStr = `action=pay-to-service&amount=${amount}&data=${data}&description=${title}&merchant_id=${merchantId}${privateKey}`;
  const sign = crypto.createHash('md5').update(signStr).digest('hex');

  return res.status(200).json({
    mode: 'live',
    merchant_id: Number(merchantId),
    amount,
    description: title,
    data,
    sign
  });
}
