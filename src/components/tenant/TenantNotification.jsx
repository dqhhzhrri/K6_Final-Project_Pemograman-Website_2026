import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RiNotification4Line } from '@remixicon/react';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { BILL_STATUS, getBillForTenant, getReuploadPath } from '../../services/paymentService';
import { getTenantNotifications } from '../../services/tenantNotificationService';

export default function TenantNotification() {
  useKostkuData();
  const { id } = getSession();
  const key = `kostku_read_${id}`;
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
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

  function markRead(itemId) {
    const next = [...new Set([...read, itemId])];
    localStorage.setItem(key, JSON.stringify(next));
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
