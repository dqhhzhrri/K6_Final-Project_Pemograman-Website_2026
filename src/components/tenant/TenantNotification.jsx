import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RiNotification4Line } from '@remixicon/react';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { getTenantNotifications } from '../../services/tenantNotificationService';

function safeSessionStorageGet(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

export default function TenantNotification() {
  useKostkuData();
  const { id } = getSession();
  const safeId = String(id);
  const key = `kostku_read_${id}`;
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(() => safeSessionStorageGet(key));
  const [items, setItems] = useState([]);

  useEffect(() => {
    getTenantNotifications(safeId).then(setItems).catch(() => setItems([]));
  }, [safeId]);

  const unread = items.filter((n) => !read.includes(n.id)).length;

  function markRead(itemId) {
    const next = [...new Set([...read, itemId])];
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Ignore storage access errors.
    }
    setRead(next);
    setOpen(false);
  }

  return (
    <div className="bell">
      <button type="button" aria-label={`Notifikasi, ${unread} belum dibaca`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <RiNotification4Line size={22} />
        {unread > 0 && <b>{unread}</b>}
      </button>
      {open && (
        <div className="bell-list">
          {items.length === 0 && <p>Belum ada notifikasi.</p>}
          {items.map((n) => (
            <Link key={n.id} to={n.to} className={read.includes(n.id) ? '' : 'new'} onClick={() => markRead(n.id)}>{n.text}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
