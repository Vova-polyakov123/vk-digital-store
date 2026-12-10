import {
  Icon24CheckShieldOutline,
  Icon24CopyOutline,
  Icon24CrownOutline,
  Icon24DocumentOutline,
  Icon24InfoCircleOutline,
  Icon24LockOpenOutline,
  Icon24ShareOutline,
  Icon24UsersOutline,
} from '@vkontakte/icons';
import type { SupportConfig, Viewer } from '../types';

interface HelpPanelProps {
  support: SupportConfig;
  viewer: Viewer;
  mode: 'demo' | 'live';
  appId: number;
  groupId: number;
  onShare: () => void;
  onCopy: () => void;
  onJoinGroup: () => void;
}

export function HelpPanel({
  support,
  viewer,
  mode,
  appId,
  groupId,
  onShare,
  onCopy,
  onJoinGroup,
}: HelpPanelProps) {
  return (
    <div className="page page--help">
      <header className="page-header">
        <div>
          <span className="section-eyebrow">CONCIERGE</span>
          <h1 className="page-title">Помощь и оферта</h1>
          <p className="page-subtitle">
            Правила клуба, документы и поддержка. Мы отвечаем по существу и без скриптов.
          </p>
        </div>
        <div className="help-seal">
          <Icon24CrownOutline width={22} height={22} />
          <span>{viewer.id ? `ID ${viewer.id}` : 'GUEST'}</span>
        </div>
      </header>

      <section className="help-support-card">
        <div className="help-support-card__icon">
          <Icon24InfoCircleOutline width={26} height={26} />
        </div>
        <div>
          <h2>Поддержка участников</h2>
          <p>
            Вопрос по оплате, доступу или файлу? Напишите в сообщество клуба — приложите номер
            заказа из вкладки «Мои покупки».
          </p>
          <div className="help-support-card__actions">
            <a className="gold-button gold-button--small" href={support.link} target="_blank" rel="noreferrer">
              <Icon24UsersOutline width={18} height={18} />
              Написать в поддержку
            </a>
            {support.email && (
              <a className="ghost-button ghost-button--compact" href={`mailto:${support.email}`}>
                {support.email}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="help-grid">
        <details className="faq-item" open>
          <summary>
            <Icon24DocumentOutline width={20} height={20} />
            Публичная оферта
          </summary>
          <div className="faq-content">
            <p>
              Настоящая оферта описывает условия приобретения цифровых товаров в приложении AURUM
              (далее — «Магазин»). Оплата означает полное согласие с условиями.
            </p>
            <h4>1. Предмет</h4>
            <p>
              Магазин предоставляет доступ к цифровым файлам: гайдам, чек-листам, пресетам и
              шаблонам. Товар не является физическим предметом и не требует доставки.
            </p>
            <h4>2. Цена и оплата</h4>
            <p>
              Цена указывается в рублях и фиксируется на сервере в момент создания заказа. Оплата
              проходит через VK Pay. Магазин не получает и не хранит данные банковских карт.
            </p>
            <h4>3. Выдача</h4>
            <p>
              После подтверждения платежа в разделе «Мои покупки» появляется персональная ссылка на
              файл. Ссылка привязана к VK ID покупателя. Передача ссылки третьим лицам запрещена.
            </p>
            <h4>4. Возврат</h4>
            <p>
              Цифровой товар считается предоставленным с момента открытия доступа к файлу. Если файл
              не был выдан или повреждён, обратитесь в поддержку — мы восстановим доступ или
              вернём средства.
            </p>
            <h4>5. Ответственность</h4>
            <p>
              Материалы носят информационный характер и не являются индивидуальной инвестиционной
              рекомендацией. Покупатель принимает решения самостоятельно.
            </p>
            <p className="faq-muted">
              Продавец: {support.seller || 'AURUM PRIVATE DIGITAL CLUB'} · Режим: {mode === 'demo' ? 'демонстрационный' : 'боевой VK Pay'}
            </p>
          </div>
        </details>

        <details className="faq-item">
          <summary>
            <Icon24LockOpenOutline width={20} height={20} />
            Политика конфиденциальности
          </summary>
          <div className="faq-content">
            <h4>Какие данные используются</h4>
            <p>
              VK ID, имя и аватар из VKWebAppGetUserInfo, история заказов и отзывы. Эти данные нужны
              для привязки покупок, выдачи файлов и поддержки.
            </p>
            <h4>Где хранятся данные</h4>
            <p>
              Заказы хранятся в защищённом хранилище магазина (Vercel KV или локальная база в
              зависимости от конфигурации). Платёжные реквизиты карты не сохраняются.
            </p>
            <h4>Передача третьим лицам</h4>
            <p>
              Данные не продаются и не передаются рекламным сетям. Платёжная информация обрабатывается
              VK Pay в рамках его собственных правил.
            </p>
            <h4>Ваши права</h4>
            <p>
              Вы можете запросить удаление отзывов и персональной истории покупок через поддержку.
              Заказы, необходимые для бухгалтерского учёта, могут храниться в обезличенном виде.
            </p>
          </div>
        </details>

        <details className="faq-item">
          <summary>
            <Icon24CheckShieldOutline width={20} height={20} />
            Доставка и безопасность
          </summary>
          <div className="faq-content">
            <h4>Мгновенная выдача</h4>
            <p>
              Файл доступен сразу после подтверждения платежа. Если статус заказа «Ожидает» —
              обновите список через несколько секунд.
            </p>
            <h4>Защита ссылки</h4>
            <p>
              Скачивание проходит через серверную проверку токена и статуса оплаты. Прямые ссылки на
              файлы не публикуются в интерфейсе.
            </p>
            <h4>Проблемы с файлом</h4>
            <p>
              Если PDF или ZIP не открывается, напишите в поддержку с номером заказа. Мы проверим
              выдачу и при необходимости заменим файл.
            </p>
          </div>
        </details>
      </div>

      <section className="help-actions">
        <div>
          <h3>Расскажите о клубе</h3>
          <p>Личная ссылка открывает доступ к витрине и фиксирует приглашение.</p>
        </div>
        <div className="help-actions__buttons">
          <button type="button" className="gold-button gold-button--small" onClick={onCopy}>
            <Icon24CopyOutline width={18} height={18} />
            Скопировать ссылку
          </button>
          <button type="button" className="ghost-button ghost-button--compact" onClick={onShare}>
            <Icon24ShareOutline width={17} height={17} />
            Поделиться
          </button>
          {groupId > 0 && (
            <button type="button" className="ghost-button ghost-button--compact" onClick={onJoinGroup}>
              <Icon24UsersOutline width={17} height={17} />
              Вступить в клуб
            </button>
          )}
        </div>
      </section>

      <footer className="lux-footer">
        <span>AURUM · PRIVATE DIGITAL CLUB</span>
        <span>
          {appId > 0 ? `VK Mini App #${appId}` : 'VK Mini App'} · {mode === 'demo' ? 'Demo' : 'VK Pay'}
        </span>
      </footer>
    </div>
  );
}
