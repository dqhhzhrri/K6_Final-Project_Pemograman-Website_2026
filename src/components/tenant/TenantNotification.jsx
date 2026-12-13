import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RiBankCardLine,
  RiChat3Line,
  RiInformationLine,
  RiNotification4Line,
} from '@remixicon/react';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { formatNotificationTime } from '../../services/notificationService';
import { BILL_STATUS, getBillForTenant, getReuploadPath } from '../../services/paymentService';
import { getTenantNotifications } from '../../services/tenantNotificationService';

const TYPE_META = {
  payment: { title: 'Pembayaran', label: 'Pembayaran', Icon: RiBankCardLine, className: 'payment' },
  complaint: { title: 'Komplain', label: 'Komplain', Icon: RiChat3Line, className: 'complaint' },
  other: { title: 'Informasi', label: 'Info', Icon: RiInformationLine, className: 'other' },
};

function getType(item) {
  const t = String(item.type || '').toLowerCase();
  if (/pay|bayar|tagihan/.test(t)) return 'payment';
  if (/compl|komplain/.test(t)) return 'complaint';
  const to = item.to || '';
  if (/pembayaran|tagihan|riwayat/.test(to)) return 'payment';
  if (/komplain/.test(to)) return 'complaint';
  return 'other';
}

function NotificationSection({ title, items, read, onSelect }) {
  if (items.length === 0) return null;

  return (
    <div className="notification-section">
      <div className="notification-section-title">{title}</div>
      <div className="notification-items">
        {items.map((item) => {
          const meta = TYPE_META[getType(item)];
          const isRead = read.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="notification-item"
              onClick={() => onSelect(item)}
            >
              <span
                className="notification-dot"
                style={isRead ? { visibility: 'hidden' } : undefined}
                aria-hidden="true"
              />
              <div className="notification-content">
                <p className="notification-desc" style={isRead ? { fontWeight: 400 } : undefined}>
                  {item.text || item.description}
                </p>
                {item.createdAt && (
                  <span className="notification-time">
                    {formatNotificationTime(item.createdAt)}
                  </span>
                )}
              </div>
              <div
                className={`notification-type-thumb ${meta.className}`}
                aria-hidden="true"
              >
                <meta.Icon size={18} />
                <span>{item.categoryLabel || meta.label}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function TenantNotification() {
  useKostkuData();
  const navigate = useNavigate();
  const { id } = getSession();
  const key = `kostku_read_${id}`;
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
  const wrapperRef = useRef(null);

  const bill = getBillForTenant(id);
  const serverItems = getTenantNotifications(id);
  const rejected =
    bill?.status === BILL_STATUS.REJECTED
      ? {
          id: `rejected-${bill.id}-${bill.verifiedAt || bill.note || ''}`,
          to: getReuploadPath(bill),
          text: `Pembayaran ${bill.month} ${bill.year} ditolak${bill.note ? `: ${bill.note}` : ''}. Upload ulang bukti pembayaran.`,
        }
      : null;
  const items = rejected
    ? [rejected, ...serverItems.filter((n) => !/tolak/i.test(n.text || ''))]
    : serverItems;

  const unread = items.filter((n) => !read.includes(n.id)).length;
  const sections = ['payment', 'complaint', 'other']
    .map((type) => ({ type, items: items.filter((n) => getType(n) === type) }))
    .filter((s) => s.items.length > 0);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  function handleSelect(item) {
    const next = [...new Set([...read, item.id])];
    localStorage.setItem(key, JSON.stringify(next));
    setRead(next);
    setOpen(false);
    if (item.to) navigate(item.to);
  }

  return (
    <div className="notification-menu-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`icon-btn notification-trigger ${open ? 'active' : ''}`}
        aria-label={unread > 0 ? `Notifikasi (${unread} belum dibaca)` : 'Notifikasi'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <RiNotification4Line size={22} color="rgba(34,37,42,1)" />
        {unread > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="kost-card notification-popup" role="dialog" aria-label="Daftar Notifikasi">
          <div className="notification-popup-header">
            <h2 className="notification-popup-title">Notifikasi</h2>
            {unread > 0 && (
              <span className="notification-count-pill">{unread} belum dibaca</span>
            )}
          </div>

          <hr className="notification-popup-divider" />

          <div className="notification-popup-body">
            {items.length === 0 ? (
              <div className="notification-empty">
                <RiNotification4Line size={28} aria-hidden="true" />
                <div className="notification-empty-title">Belum ada notifikasi baru</div>
                <p className="notification-empty-desc">
                  Status pembayaran dan komplainmu akan tampil di sini.
                </p>
              </div>
            ) : (
              sections.map((section, index) => (
                <div key={section.type}>
                  {index > 0 && <hr className="notification-section-divider" />}
                  <NotificationSection
                    title={TYPE_META[section.type].title}
                    items={section.items}
                    read={read}
                    onSelect={handleSelect}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
