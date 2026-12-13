import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RiNotification4Line } from '@remixicon/react';
import useKostkuData from '../../hooks/useKostkuData';
import {
  getTenantNotifications,
  markTenantNotificationRead,
} from '../../services/tenantNotificationService';

export default function TenantNotification() {
  const navigate = useNavigate();
  const dataRevision = useKostkuData();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [markingId, setMarkingId] = useState(null);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const notifications = await getTenantNotifications();
        if (active) {
          setItems(notifications);
          setError('');
        }
      } catch (fetchError) {
        if (active) {
          setError(fetchError.message || 'Gagal memuat notifikasi.');
        }
      }
    };

    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, [dataRevision]);

  const unread = items.filter((notification) => !notification.read).length;

  function handleNotificationClick(event, notification) {
    if (markingId === notification.id) {
      event.preventDefault();
      return;
    }

    if (notification.read) {
      setOpen(false);
      return;
    }

    const modifiedClick =
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (modifiedClick) {
      markTenantNotificationRead(notification.id)
        .then(() => {
          setItems((current) =>
            current.map((item) =>
              item.id === notification.id ? { ...item, read: true } : item
            )
          );
        })
        .catch((markError) => {
          setError(markError.message || 'Gagal memperbarui status notifikasi.');
        });
      return;
    }

    event.preventDefault();
    setMarkingId(notification.id);
    setError('');
    markTenantNotificationRead(notification.id)
      .then(() => {
        setItems((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, read: true } : item
          )
        );
        setOpen(false);
        navigate(notification.to);
      })
      .catch((markError) => {
        setError(markError.message || 'Gagal memperbarui status notifikasi.');
      })
      .finally(() => setMarkingId(null));
  }

  return (
    <div className="bell">
      <button type="button" aria-label={`Notifikasi, ${unread} belum dibaca`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <RiNotification4Line size={22} />
        {unread > 0 && <b>{unread}</b>}
      </button>
      {open && (
        <div className="bell-list">
          {error && <p role="alert">{error}</p>}
          {items.length === 0 && !error && <p>Belum ada notifikasi.</p>}
          {items.map((notification) => (
            <Link
              key={notification.id}
              to={notification.to}
              className={notification.read ? '' : 'new'}
              aria-disabled={markingId === notification.id}
              onClick={(event) => handleNotificationClick(event, notification)}
            >
              {notification.text}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
