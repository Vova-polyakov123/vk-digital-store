import React from 'react';
import ReactDOM from 'react-dom/client';
import bridge from '@vkontakte/vk-bridge';
import { AdaptivityProvider, ConfigProvider } from '@vkontakte/vkui';
import '@vkontakte/vkui/dist/vkui.css';
import App from './App';
import './index.css';
import './App.css';

bridge.send('VKWebAppInit').catch(() => {
  // Вне ВКонтакте мост недоступен — приложение работает в демо-режиме.
});

/**
 * ВКонтакте присылает тему оформления. Мы не переключаем интерфейс на светлую:
 * Luxury Dark & Gold — часть фирменного стиля клуба.
 */
bridge.subscribe((event) => {
  if (event.detail.type === 'VKWebAppUpdateConfig') {
    const data = event.detail.data as { scheme?: string };
    if (data.scheme) {
      document.documentElement.dataset.vkScheme = data.scheme;
    }
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdaptivityProvider>
      <ConfigProvider colorScheme="dark">
        <App />
      </ConfigProvider>
    </AdaptivityProvider>
  </React.StrictMode>,
);
