import { Avatar, Spinner } from '@vkontakte/vkui';
import { Share2 } from 'lucide-react';
import type { VKUser } from '../types';

interface TopBarProps {
  user: VKUser | null;
  loading: boolean;
  onShare: () => void;
}

const getInitials = (user: VKUser): string => {
  const first = user.firstName.trim().charAt(0);
  const last = user.lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || 'Г';
};

export function TopBar({ user, loading, onShare }: TopBarProps) {
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Гость';
  const isGuest = !user || user.id === 0;

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-logo" aria-hidden>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
            <path
              d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z"
              fill="currentColor"
            />
            <circle cx="18.5" cy="18.5" r="2.2" fill="currentColor" opacity=".65" />
          </svg>
        </span>
        <span className="brand-text">
          <span className="brand-name">Цифровой магазин</span>
          <span className="brand-sub">гайды и шаблоны для ВК</span>
        </span>
      </div>

      <div className="topbar-right">
        <button type="button" className="icon-button" onClick={onShare} aria-label="Поделиться приложением">
          <Share2 size={18} />
        </button>

        <div className="user-chip">
          {loading ? (
            <span className="user-avatar-loading">
              <Spinner size="s" />
            </span>
          ) : (
            <Avatar
              size={38}
              src={user?.photo || undefined}
              initials={user ? getInitials(user) : 'Г'}
              gradientColor="blue"
            />
          )}
          <span className="user-meta">
            <span className="user-name">{loading ? 'Загрузка…' : isGuest ? 'Гость' : fullName}</span>
            <span className="user-status">
              <span className={`status-dot ${isGuest ? 'status-dot--guest' : ''}`} />
              {isGuest ? 'гостевой режим' : 'ВКонтакте'}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
