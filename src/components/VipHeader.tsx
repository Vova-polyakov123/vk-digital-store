import { Icon24CopyOutline, Icon24CrownOutline, Icon24ShareOutline, Icon24UsersOutline } from '@vkontakte/icons';
import type { VkUser, Viewer } from '../types';
import { initials } from '../utils';

interface VipHeaderProps {
  user: VkUser;
  viewer: Viewer;
  purchasesCount: number;
  referralCount: number;
  mode: 'demo' | 'live';
  onInvite: () => void;
  onShare: () => void;
}

export function VipHeader({
  user,
  viewer,
  purchasesCount,
  referralCount,
  mode,
  onInvite,
  onShare,
}: VipHeaderProps) {
  return (
    <section className="vip-card" aria-label="Профиль участника клуба">
      <div className="vip-card__glow" />
      <div className="vip-card__top">
        <div className="vip-user">
          <div className="vip-avatar-wrap">
            {user.photo ? (
              <img className="vip-avatar" src={user.photo} alt={user.name} />
            ) : (
              <div className="vip-avatar vip-avatar--fallback">{initials(user.name)}</div>
            )}
            <span className="vip-avatar-crown" aria-hidden="true">
              <Icon24CrownOutline width={14} height={14} />
            </span>
          </div>
          <div className="vip-user__text">
            <div className="vip-eyebrow">
              <Icon24CrownOutline width={14} height={14} />
              PRIVATE ACCESS
              {mode === 'demo' && <span className="vip-demo-badge">DEMO</span>}
            </div>
            <h1 className="vip-name">{user.name}</h1>
            <p className="vip-subtitle">
              {viewer.id ? `ID ${viewer.id}` : 'Гость клуба'} · {mode === 'demo' ? 'демо-оплата' : 'VK Pay'}
            </p>
          </div>
        </div>

        <div className="vip-seal" aria-label={`${purchasesCount} активов в сейфе`}>
          <span>VAULT</span>
          <strong>{String(purchasesCount).padStart(2, '0')}</strong>
          <small>активов</small>
        </div>
      </div>

      <div className="vip-divider" />

      <div className="vip-footer">
        <div className="vip-referral">
          <Icon24UsersOutline width={18} height={18} />
          <span>Приглашено друзей</span>
          <strong>{referralCount}</strong>
        </div>
        <div className="vip-actions">
          <button type="button" className="ghost-button" onClick={onInvite}>
            <Icon24CopyOutline width={18} height={18} />
            Пригласить
          </button>
          <button type="button" className="ghost-button" onClick={onShare}>
            <Icon24ShareOutline width={18} height={18} />
            Поделиться
          </button>
        </div>
      </div>
    </section>
  );
}
