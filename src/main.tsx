import React from 'react';
import ReactDOM from 'react-dom/client';
import bridge from '@vkontakte/vk-bridge';
import { AdaptivityProvider, ConfigProvider } from '@vkontakte/vkui';
import '@vkontakte/vkui/dist/vkui.css';
import App from './App';
import './index.css';
import './App.css';

// Инициализация VK Bridge. Вне ВКонтакте вызов безопасно упадёт в catch.
bridge.send('VKWebAppInit').catch(() => {
  // В обычном браузере мост недоступен — приложение работает в fallback-режиме.
});

/**
 * Слушаем тему оформления от ВКонтакте. Само переключение темы делает App,
 * здесь только сохраняем схему VK как подсказку для первого рендера.
 */
bridge.subscribe((event) => {
  if (event.detail.type === 'VKWebAppUpdateConfig') {
    const data = event.detail.data as { scheme?: string; appearance?: string };
    if (data.scheme) {
      document.documentElement.dataset.vkScheme = data.scheme;
    }
    if (data.appearance) {
      document.documentElement.dataset.vkAppearance = data.appearance;
    }
  }
});

const root = ReactDOM.createRoot(document.getElementById('root')!);

root.render(
  <React.StrictMode>
    <AdaptivityProvider>
      <ConfigProvider>
        <App />
      </ConfigProvider>
    </AdaptivityProvider>
  </React.StrictMode>,
);
