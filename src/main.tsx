import React from 'react';
import ReactDOM from 'react-dom/client';
import bridge from '@vkontakte/vk-bridge';
import { ConfigProvider, AdaptivityProvider } from '@vkontakte/vkui';
import '@vkontakte/vkui/dist/vkui.css';
import App from './App';

bridge.send('VKWebAppInit').catch(() => {});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdaptivityProvider>
      <ConfigProvider colorScheme="dark">
        <App />
      </ConfigProvider>
    </AdaptivityProvider>
  </React.StrictMode>
);
