import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import bridge from '@vkontakte/vk-bridge';
import type { AnyReceiveMethodName, ParentConfigData, VKBridgeEvent } from '@vkontakte/vk-bridge';
import { AdaptivityProvider, AppRoot, ConfigProvider } from '@vkontakte/vkui';
import '@vkontakte/vkui/dist/vkui.css';
import './styles.css';
import App from './App';

type ColorScheme = 'light' | 'dark';

// VK Mini Apps требует инициализации до первого рендера.
void bridge.send('VKWebAppInit').catch(() => undefined);

const detectColorScheme = (): ColorScheme => {
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
};

const resolveColorScheme = (config: ParentConfigData): ColorScheme => {
  if (config.appearance === 'dark' || config.appearance === 'light') {
    return config.appearance;
  }
  return /dark|gray/i.test(config.scheme ?? '') ? 'dark' : 'light';
};

function Root() {
  const [colorScheme, setColorScheme] = useState<ColorScheme>(detectColorScheme);

  useEffect(() => {
    const handleBridgeEvent = (event: VKBridgeEvent<AnyReceiveMethodName>) => {
      if (event.detail.type !== 'VKWebAppUpdateConfig') return;
      setColorScheme(resolveColorScheme(event.detail.data));
    };

    bridge.subscribe(handleBridgeEvent);

    void bridge
      .send('VKWebAppGetConfig')
      .then((config) => setColorScheme(resolveColorScheme(config)))
      .catch(() => undefined);

    return () => bridge.unsubscribe(handleBridgeEvent);
  }, []);

  return (
    <ConfigProvider colorScheme={colorScheme}>
      <AdaptivityProvider>
        <AppRoot>
          <App />
        </AppRoot>
      </AdaptivityProvider>
    </ConfigProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
