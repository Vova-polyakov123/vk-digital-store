import bridge from '@vkontakte/vk-bridge';
import type { MaterialsData, VKUser } from '../types';

export const SHARE_LINK = 'https://vk.com/app54953155';

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('VK Bridge timeout')), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });

const parseVkId = (value: string | null): number => {
  const id = Number(value);
  return Number.isFinite(id) && id > 0 ? id : 0;
};

export const getLaunchUserId = (): number => {
  const queryId = parseVkId(new URLSearchParams(window.location.search).get('vk_user_id'));
  if (queryId) return queryId;

  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  return parseVkId(new URLSearchParams(hash).get('vk_user_id'));
};

export const fetchVKUser = async (): Promise<VKUser | null> => {
  try {
    const info = await withTimeout(bridge.send('VKWebAppGetUserInfo'), 2500);
    return {
      id: Number(info.id) || 0,
      firstName: info.first_name || 'Пользователь',
      lastName: info.last_name || '',
      photo: info.photo_200 || info.photo_100 || '',
    };
  } catch {
    const launchId = getLaunchUserId();
    if (!launchId) return null;

    return {
      id: launchId,
      firstName: 'Пользователь',
      lastName: `#${launchId}`,
      photo: '',
    };
  }
};

export type ShareResult = 'vk' | 'native' | 'copied';

const copyToClipboard = async (text: string): Promise<void> => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Переходим к устаревшему способу копирования.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand('copy');
  textarea.remove();

  if (!copied) throw new Error('Clipboard is unavailable');
};

export const shareApp = async (): Promise<ShareResult> => {
  try {
    await withTimeout(bridge.send('VKWebAppShare', { link: SHARE_LINK }), 8000);
    return 'vk';
  } catch {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Цифровой магазин', url: SHARE_LINK });
        return 'native';
      } catch {
        // Пользователь мог отменить системное окно — пробуем скопировать ссылку.
      }
    }

    await copyToClipboard(SHARE_LINK);
    return 'copied';
  }
};

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await copyToClipboard(text);
    return true;
  } catch {
    return false;
  }
};

const safeFileName = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'materials';

export const downloadMaterials = (materials: MaterialsData) => {
  if (materials.fileUrl) {
    window.open(materials.fileUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const lines = [
    materials.title,
    materials.subtitle ? `\n${materials.subtitle}` : '',
    '',
    'Что внутри:',
    ...materials.contents.map((item) => `• ${item}`),
    '',
    'Спасибо за покупку! Материалы всегда доступны в приложении в разделе «Мои покупки».',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFileName(materials.title)}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
