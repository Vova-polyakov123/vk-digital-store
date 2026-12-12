import { useRef } from 'react';
import {
  ChevronDown,
  Download,
  HelpCircle,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';

interface HelpTabProps {
  adminDemo: boolean;
  onToggleAdminDemo: () => void;
  onShare: () => void;
}

const FAQ = [
  {
    q: 'Как получить товар после покупки?',
    a: 'Нажмите «Купить / Получить» в карточке товара. Доступ откроется сразу — материалы появятся во вкладке «Мои покупки» и сохранятся на этом устройстве.',
  },
  {
    q: 'Где скачать файлы?',
    a: 'В разделе «Мои покупки» у каждого товара есть кнопки «Открыть материалы» и «Скачать». Файл с материалами можно сохранить на устройство в один клик.',
  },
  {
    q: 'Покупка сохранится, если я закрою приложение?',
    a: 'Да. Покупка дублируется в локальное хранилище браузера и, если настроен Supabase, в вашу историю покупок. После повторного входа во вкладке «Мои покупки» останется тот же список.',
  },
  {
    q: 'Можно ли вернуть цифровой товар?',
    a: 'Цифровые материалы доступны сразу после покупки, поэтому возврат возможен только при технической ошибке. Напишите в поддержку сообщества, в котором открыто приложение, — постараемся помочь.',
  },
  {
    q: 'Как поделиться приложением с друзьями?',
    a: 'Нажмите иконку «Поделиться» в правом верхнем углу или кнопку «Поделиться» в карточке товара. Внутри ВКонтакте откроется окно выбора получателей, в браузере ссылка скопируется в буфер обмена.',
  },
];

export function HelpTab({ adminDemo, onToggleAdminDemo, onShare }: HelpTabProps) {
  const tapsRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const handleVersionTap = () => {
    tapsRef.current += 1;

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      tapsRef.current = 0;
    }, 1800);

    if (tapsRef.current >= 5) {
      tapsRef.current = 0;
      onToggleAdminDemo();
    }
  };

  return (
    <section className="panel" aria-labelledby="help-title">
      <div className="page-head">
        <div>
          <h2 id="help-title" className="page-title">
            Помощь
          </h2>
          <p className="page-sub">Ответы на частые вопросы и связь с поддержкой.</p>
        </div>
        <span className="page-badge">
          <HelpCircle size={15} /> Центр помощи
        </span>
      </div>

      <div className="help-highlight">
        <div className="help-highlight-icon">
          <MessageCircle size={24} />
        </div>
        <div className="help-highlight-text">
          <h3>Не нашли ответ?</h3>
          <p>Напишите в сообщество, в котором открыто приложение, — поддержка ответит в порядке очереди.</p>
        </div>
        <button type="button" className="button button--light button--sm" onClick={onShare}>
          <Sparkles size={15} />
          Поделиться
        </button>
      </div>

      <div className="help-grid">
        <div className="help-mini">
          <Download size={19} />
          <strong>Мгновенный доступ</strong>
          <span>Файлы доступны сразу после покупки</span>
        </div>
        <div className="help-mini">
          <Smartphone size={19} />
          <strong>Работает в ВК</strong>
          <span>Телефон, планшет и десктоп</span>
        </div>
        <div className="help-mini">
          <RefreshCw size={19} />
          <strong>Обновления</strong>
          <span>Гайды обновляются бесплатно</span>
        </div>
        <div className="help-mini">
          <Wallet size={19} />
          <strong>Честные цены</strong>
          <span>Без скрытых платежей</span>
        </div>
      </div>

      <div className="faq">
        <h3 className="faq-title">Частые вопросы</h3>

        {FAQ.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>
              {item.q}
              <ChevronDown size={18} className="faq-chevron" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>

      <div className="about-card">
        <div>
          <strong>Цифровой магазин</strong>
          <span>Гайды, промты и шаблоны для роста в ВКонтакте</span>
        </div>
        <button type="button" className="version-button" onClick={handleVersionTap}>
          v2.0.0 · app {import.meta.env.VITE_VK_APP_ID || '54953155'}
        </button>
      </div>

      {adminDemo && (
        <div className="admin-demo-note">
          <span className="admin-demo-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>Демо-режим администратора включён</strong>
            <p>Вкладка «Админ» доступна без проверки VK ID. Отключите режим, чтобы скрыть её.</p>
          </div>
          <button type="button" className="button button--ghost button--sm" onClick={onToggleAdminDemo}>
            Выключить
          </button>
        </div>
      )}
    </section>
  );
}
