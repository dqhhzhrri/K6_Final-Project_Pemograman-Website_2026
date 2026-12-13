import { useEffect, useState } from 'react';
import BillCard from '../../components/tenant/BillCard';
import PaymentStatusCard from '../../components/tenant/PaymentStatusCard';
import RoomInfoCard from '../../components/tenant/RoomInfoCard';
import { getRentInfo, getSession } from '../../services/authService';
import { getBillForTenant } from '../../services/paymentService';

export default function TenantDashboard() {
  const user = getSession();
  const [bill, setBill] = useState(null);

  useEffect(() => {
    let active = true;
    async function refresh() {
      const data = await getBillForTenant(user.id).catch(() => null);
      if (active) setBill(data);
    }
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [user.id]);

  const rent = getRentInfo(user);

  return (
    <>
      <div className="tenant-greeting">
        <h1>Halo, {user.name}</h1>
        <p>Ringkasan tagihan dan masa sewa kamarmu.</p>
      </div>

      {bill ? (
        <div className="tenant-grid">
          <BillCard bill={bill} />
          <PaymentStatusCard bill={bill} />
          <div className="span-2">
            <RoomInfoCard user={user} rent={rent} />
          </div>
        </div>
      ) : (
        <p className="tenant-empty">Belum ada tagihan untukmu.</p>
      )}
    </>
  );
}
