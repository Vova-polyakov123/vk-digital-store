import { Check, CheckCircle2, Download, Share2 } from 'lucide-react';
import type { MaterialsData } from '../types';

interface MaterialsViewProps {
  materials: MaterialsData;
  onDownload: () => void;
  onShare: () => void;
}

export function MaterialsView({ materials, onDownload, onShare }: MaterialsViewProps) {
  return (
    <div className="materials-view">
      <div className="materials-hero">
        <span className="materials-success" aria-hidden>
          <CheckCircle2 size={30} strokeWidth={1.8} />
        </span>
        <span className="materials-eyebrow">Покупка подтверждена</span>
        <h2>Доступ открыт</h2>
        <p>Материалы уже ваши. Откройте список ниже или скачайте файл на устройство.</p>
      </div>

      <div className="materials-card">
        <span className="materials-label">Ваши материалы</span>
        <h3>{materials.title}</h3>
        {materials.subtitle && <p className="materials-subtitle">{materials.subtitle}</p>}

        {materials.contents.length > 0 ? (
          <ul className="materials-list">
            {materials.contents.map((item) => (
              <li key={item}>
                <span className="contents-check">
                  <Check size={12} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="materials-subtitle">
            Материалы доступны в приложении. Если что-то не открывается — напишите в поддержку сообщества.
          </p>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="button button--primary button--stretch" onClick={onDownload}>
          <Download size={17} />
          {materials.fileUrl ? 'Скачать материалы' : 'Скачать файл со списком'}
        </button>
        <button type="button" className="button button--ghost button--share" onClick={onShare}>
          <Share2 size={17} />
          Поделиться
        </button>
      </div>

      <p className="modal-note">Покупка сохранена в разделе «Мои покупки» — вернуться можно в любой момент.</p>
    </div>
  );
}
