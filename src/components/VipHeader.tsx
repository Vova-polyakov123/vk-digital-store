import { Icon24CrownOutline, Icon24CopyOutline, Icon24ShareOutline } from '@vkontakte/icons';
import type { VkUser, Viewer } from '../types';
import { initials } from '../utils';

interface Props {
  user: VkUser;
  viewer: Viewer;
  purchasesCount: number;
  referralCount: number;
  mode: 'demo' | 'live';
  onInvite: () => void;
  onShare: () => void;
}

export function VipHeader({ user, viewer, purchasesCount, referralCount, mode, onInvite, onShare }: Props) {
  return (
    <section className="vip-card glass" aria-label="Профиль пользователя">
      <div className="vip-card__left">
        <div className="vip-avatar">
          {user.photo ? <img src={user.photo} alt={user.name} /> : <span>{initials(user.name)}</span>}
          <span className="vip-avatar__crown"><Icon24CrownOutline width={14} height={14} /></span>
        </div>
        <div>
          <div className="vip-eyebrow">
            <Icon24CrownOutline width={13} height={13} /> PRIVATE ACCESS {mode === 'demo' && <span className="mode-pill">DEMO</span>}
          </div>
          <div className="vip-name">{user.name}</div>
          <div className="vip-sub">
            {viewer.id ? `ID ${viewer.id}` : 'Гостевой режим'} · {mode === 'demo' ? 'демо-оплата' : 'VK Pay'}
          </div>
        </div>
      </div>

      <div className="vip-card__right">
        <div className="vip-stat">
          <strong>{purchasesCount}</strong>
          <span>покупок</span>
        </div>
        <div className="vip-stat">
          <strong>{referralCount}</strong>
          <span>рефералов</span>
        </div>
      </div>

      <div className="vip-card__actions">
        <button type="button" className="btn btn-ghost btn-small" onClick={onInvite}><Icon24CopyOutline width={16} height={16} /> Реф-ссылка</button>
        <button type="button" className="btn btn-primary btn-small" onClick={onShare}><Icon24ShareOutline width={16} height={16} /> Поделиться в ВК</button>
      </div>
    </section>
  );
}
