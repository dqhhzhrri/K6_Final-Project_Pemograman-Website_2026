import { Link } from 'react-router-dom';
import { RiErrorWarningLine } from '@remixicon/react';
import BillCard from '../../components/tenant/BillCard';
import PaymentStatusCard from '../../components/tenant/PaymentStatusCard';
import RoomInfoCard from '../../components/tenant/RoomInfoCard';
import useKostkuData from '../../hooks/useKostkuData';
import { getRentInfo, getSession } from '../../services/authService';
import { BILL_STATUS, getBillForTenant, getReuploadPath } from '../../services/paymentService';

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

      {bill?.status === BILL_STATUS.REJECTED && (
        <div className="reject-banner" role="alert">
          <RiErrorWarningLine size={24} aria-hidden="true" />
          <div className="reject-banner-text">
            <strong>
              Pembayaran {bill.month} {bill.year} ditolak
            </strong>
            <span>
              {bill.note ? `Alasan: ${bill.note}. ` : ''}
              Silakan upload ulang bukti pembayaranmu.
            </span>
          </div>
          <Link to={getReuploadPath(bill)} className="k-btn k-btn--primary">
            Upload Ulang
          </Link>
        </div>
      )}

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
