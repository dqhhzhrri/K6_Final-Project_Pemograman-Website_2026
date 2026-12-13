import BillCard from '../../components/tenant/BillCard';
import PaymentStatusCard from '../../components/tenant/PaymentStatusCard';
import RoomInfoCard from '../../components/tenant/RoomInfoCard';
import useKostkuData from '../../hooks/useKostkuData';
import { getRentInfo, getSession } from '../../services/authService';
import { getBillForTenant } from '../../services/paymentService';

export default function TenantDashboard() {
  useKostkuData();
  const user = getSession();
  const bill = user ? getBillForTenant(user.id) : null;
  const rent = getRentInfo(user);

  return (
    <>
      <div className="tenant-greeting">
        <h1>Halo, {user?.name}</h1>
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
