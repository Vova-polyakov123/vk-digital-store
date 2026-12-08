import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const payload = req.body || {};
  const secret = process.env.VK_APP_SECRET || '';
  const token = crypto.createHmac('sha256', secret).update(`${payload.orderId || Date.now()}`).digest('hex');

  return res.status(200).json({ result: true, downloadToken: token });
}
