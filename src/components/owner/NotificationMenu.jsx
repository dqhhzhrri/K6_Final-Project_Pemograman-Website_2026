import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RiBankCardLine,
  RiChat3Line,
  RiNotification4Line,
} from '@remixicon/react';
import useKostkuData from '../../hooks/useKostkuData';
import {
  NOTIFICATION_TYPE,
  formatNotificationTime,
  getOwnerNotifications,
} from '../../services/notificationService';
import { DEFAULT_AVATAR } from '../../services/tenantService';

function NotificationSection({ title, items, onSelect }) {
  if (items.length === 0) return null;

  return (
    <div className="notification-section">
      <div className="notification-section-title">{title}</div>
      <div className="notification-items">
        {items.map((item) => {
          const isPayment = item.type === NOTIFICATION_TYPE.PAYMENT;
          return (
            <button
              key={item.id}
              type="button"
              className="notification-item"
              onClick={() => onSelect(item)}
            >
              <span className="notification-dot" aria-hidden="true" />
              <img
                src={item.avatar || DEFAULT_AVATAR}
                alt={item.tenantName}
                className="notification-avatar"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = DEFAULT_AVATAR;
                }}
              />
              <div className="notification-content">
                <p className="notification-desc">{item.description}</p>
                <span className="notification-time">
                  {formatNotificationTime(item.createdAt)}
                </span>
              </div>
              <div
                className={`notification-type-thumb ${
                  isPayment ? 'payment' : 'complaint'
                }`}
                aria-hidden="true"
              >
                {isPayment ? (
                  <RiBankCardLine size={18} />
                ) : (
                  <RiChat3Line size={18} />
                )}
                <span>{item.categoryLabel}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function NotificationMenu() {
  useKostkuData();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const notifications = getOwnerNotifications();
  const paymentNotifications = notifications.filter(
    (item) => item.type === NOTIFICATION_TYPE.PAYMENT
  );
  const complaintNotifications = notifications.filter(
    (item) => item.type === NOTIFICATION_TYPE.COMPLAINT
  );
  const totalCount = notifications.length;

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  function handleSelectNotification(item) {
    setOpen(false);
    const focusState =
      item.type === NOTIFICATION_TYPE.PAYMENT
        ? { focusBillId: item.targetId, focusAt: Date.now() }
        : { focusComplaintId: item.targetId, focusAt: Date.now() };

    navigate(item.route, { state: focusState });
  }

  return (
    <div className="notification-menu-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`icon-btn notification-trigger ${open ? 'active' : ''}`}
        aria-label={
          totalCount > 0 ? `Notifikasi (${totalCount} aktif)` : 'Notifikasi'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <RiNotification4Line size={22} color="rgba(34,37,42,1)" />
        {totalCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {totalCount > 99 ? '99+' : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="kost-card notification-popup"
          role="dialog"
          aria-label="Daftar Notifikasi"
        >
          <div className="notification-popup-header">
            <h2 className="notification-popup-title">Notifikasi</h2>
            {totalCount > 0 && (
              <span className="notification-count-pill">
                {totalCount} perlu ditinjau
              </span>
            )}
          </div>

          <hr className="notification-popup-divider" />

          <div className="notification-popup-body">
            {totalCount === 0 ? (
              <div className="notification-empty">
                <RiNotification4Line size={28} aria-hidden="true" />
                <div className="notification-empty-title">
                  Belum ada notifikasi baru
                </div>
                <p className="notification-empty-desc">
                  Pembayaran yang perlu diverifikasi dan komplain masuk akan tampil di sini.
                </p>
              </div>
            ) : (
              <>
                <NotificationSection
                  title="Verifikasi Pembayaran"
                  items={paymentNotifications}
                  onSelect={handleSelectNotification}
                />
                {paymentNotifications.length > 0 &&
                  complaintNotifications.length > 0 && (
                    <hr className="notification-section-divider" />
                  )}
                <NotificationSection
                  title="Komplain Masuk"
                  items={complaintNotifications}
                  onSelect={handleSelectNotification}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
