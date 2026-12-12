import { Icon24MessageOutline, Icon24ShareOutline, Icon24UsersOutline, Icon24CopyOutline, Icon24InfoCircleOutline } from '@vkontakte/icons';
import type { SupportConfig, Viewer } from '../types';

interface Props {
  support: SupportConfig;
  viewer: Viewer;
  mode: 'demo' | 'live';
  appId: number;
  groupId: number;
  onShare: () => void;
  onCopy: () => void;
  onJoinGroup: () => void;
  onOwnerAccess?: () => void;
}

export function HelpPanel({ support, viewer, mode, appId, groupId, onShare, onCopy, onJoinGroup, onOwnerAccess }: Props) {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <div className="eyebrow">ПОДДЕРЖКА</div>
          <h1 className="page-title">Помощь и информация</h1>
          <p className="section-sub">Ответы на частые вопросы и контакты магазина.</p>
        </div>
      </div>

      <div className="help-grid">
        <div className="glass help-card">
          <h3><Icon24InfoCircleOutline width={18} height={18} /> Как получить товар</h3>
          <ol className="help-list">
            <li>Выберите гайд на витрине и откройте карточку товара.</li>
            <li>Нажмите «Получить материал» — в демо-режиме файл откроется сразу.</li>
            <li>В боевом режиме после оплаты VK Pay файл появится в разделе «Покупки».</li>
          </ol>
        </div>

        <div className="glass help-card">
          <h3><Icon24MessageOutline width={18} height={18} /> Поддержка</h3>
          <p className="muted">Если файл не открылся или есть вопрос по заказу — напишите нам.</p>
          <div className="help-actions">
            {support.link && <a className="btn btn-primary" href={support.link} target="_blank" rel="noreferrer">Написать в поддержку</a>}
            {support.email && <a className="btn btn-secondary" href={`mailto:${support.email}`}>{support.email}</a>}
          </div>
          {support.seller && <p className="muted" style={{ marginTop: 10 }}>Продавец: {support.seller}</p>}
        </div>

        <div className="glass help-card">
          <h3><Icon24UsersOutline width={18} height={18} /> Сообщество и бонусы</h3>
          <p className="muted">Поделитесь магазином с другом в ВК и получите бонусные баллы. Реферальная ссылка привязывается к вашему VK ID.</p>
          <div className="help-actions">
            <button className="btn btn-primary" type="button" onClick={onShare}><Icon24ShareOutline width={16} height={16} /> Поделиться в ВК</button>
            <button className="btn btn-secondary" type="button" onClick={onCopy}><Icon24CopyOutline width={16} height={16} /> Скопировать реф-ссылку</button>
            {groupId > 0 && <button className="btn btn-ghost" type="button" onClick={onJoinGroup}>Вступить в сообщество</button>}
          </div>
        </div>

        <div className="glass help-card">
          <h3>Правовая информация</h3>
          <p className="muted">Цифровые товары предоставляются после оплаты/подтверждения заказа. Возврат возможен до получения файла согласно условиям продавца. Персональные данные (VK ID) используются только для идентификации покупки и выдачи доступа.</p>
          <p className="muted" style={{ marginTop: 8 }}>Поддержка: {support.link ? <a href={support.link} target="_blank" rel="noreferrer">{support.link}</a> : 'через сообщения сообщества'}{support.email ? ` · ${support.email}` : ''}</p>
        </div>

        <div className="glass help-card">
          <h3>Статус системы</h3>
          <div className="status-list">
            <div className="status-row"><span>Режим оплат</span><strong className={mode === 'demo' ? 'status-warn' : 'status-ok'}>{mode === 'demo' ? 'Демо (без списаний)' : 'Боевой (VK Pay)'}</strong></div>
            <div className="status-row"><span>ID приложения</span><strong>{appId || 'не задан'}</strong></div>
            <div className="status-row"><span>Ваш VK ID</span><strong>{viewer.id || 'гость'}</strong></div>
            <div className="status-row"><span>Доступ администратора</span><strong className={viewer.isAdmin ? 'status-ok' : 'muted'}>{viewer.isAdmin ? 'Да' : 'Нет'}</strong></div>
          </div>
          {onOwnerAccess && !viewer.isAdmin && (
            <div style={{ marginTop: 14 }}>
              <button className="btn btn-secondary" type="button" onClick={onOwnerAccess}>Вход для владельца</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
