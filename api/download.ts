import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(req: VercelRequest, res: VercelResponse) {
  const { token, fileUrl } = req.query;
  if (!token || typeof token !== 'string') {
    return res.status(403).json({ error: 'Недействительный токен доступа' });
  }
  if (fileUrl && typeof fileUrl === 'string' && fileUrl.startsWith('http')) {
    return res.redirect(302, fileUrl);
  }
  return res.status(200).json({
    success: true,
    message: 'Доступ подтвержден! В админ-панели укажите прямую ссылку на PDF/ZIP файл.'
  });
}
