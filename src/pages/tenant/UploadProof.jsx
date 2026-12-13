import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { RiCloseLine, RiImageAddLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import { getSession } from '../../services/authService';
import {
  BILL_STATUS,
  METHOD_LABELS,
  PAYMENT_METHODS,
  canStartPayment,
  getBillForTenant,
  submitPayment,
} from '../../services/paymentService';
import { MAX_FILE_MB, MAX_IMAGES, validateImage } from '../../services/uploadService';
import { syncDataForRole } from '../../services/syncService';
import useKostkuData from '../../hooks/useKostkuData';
import { formatRupiah } from '../../utils/format';

export default function UploadProof() {
  useKostkuData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const method = params.get('metode');
  const user = getSession();
  const bill = getBillForTenant(user.id);

  const [files, setFiles] = useState([]);
  const [nominalBayar, setNominalBayar] = useState(() => (bill ? String(bill.amount) : ''));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const filesRef = useRef(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => () => filesRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  if (!canStartPayment(bill) || !PAYMENT_METHODS.includes(method)) {
    return <Navigate to="/tenant/dashboard" replace />;
  }

  const isRejected = bill.status === BILL_STATUS.REJECTED;
  const needsProof = method !== 'cash';
  const canSubmit = !submitting && (!needsProof || files.length > 0);

  function handleFiles(e) {
    const picked = Array.from(e.target.files);
    e.target.value = ''; 

    let message = '';
    const valid = [];
    for (const file of picked) {
      const problem = validateImage(file);
      if (problem) message = problem;
      else valid.push(file);
    }

    const room = MAX_IMAGES - files.length;
    if (valid.length > room) message = `Media maksimal ${MAX_IMAGES} gambar.`;

    const added = valid.slice(0, room).map((file) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...added]);
    setError(message);
  }

  function removeFile(id) {
    const target = files.find((f) => f.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setError('');
  }

  async function handleSubmit() {
    const paidAmount = Number(nominalBayar);
    if (!Number.isInteger(paidAmount) || paidAmount <= 0) {
      setError('Nominal pembayaran harus berupa angka bulat positif.');
      return;
    }
    if (paidAmount > bill.amount) {
      setError(
        `Nominal pembayaran (${formatRupiah(paidAmount)}) tidak boleh melebihi sisa tagihan (${formatRupiah(bill.amount)}).`
      );
      return;
    }
    if (paidAmount < bill.amount) {
      setError(
        `Nominal pembayaran (${formatRupiah(paidAmount)}) kurang dari total tagihan (${formatRupiah(bill.amount)}).`
      );
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitPayment(bill.id, {
        method,
        files: files.map((f) => f.file),
        nominalBayar: paidAmount,
      });
      await syncDataForRole(user?.role).catch(() => {});
      navigate('/tenant/dashboard', { replace: true });
    } catch (err) {
      setError(err?.message || 'Gagal mengirim bukti. Coba lagi atau gunakan gambar lain.');
      setSubmitting(false);
    }
  }

  return (
    <div className="upload-wrap">
      <section className="t-card">
        <h1 className="pay-title">
          {isRejected ? 'Upload Ulang Bukti Pembayaran' : 'Upload Bukti Pembayaran'}
        </h1>
        <p className="pay-sub">
          {needsProof
            ? 'Unggah foto bukti pembayaranmu agar bisa diverifikasi pemilik kos.'
            : 'Untuk pembayaran tunai, bukti opsional.'}
        </p>

        {isRejected && (
          <div className="form-error" role="alert">
            Pembayaran sebelumnya ditolak{bill.note ? `: ${bill.note}` : ''}. Unggah bukti yang baru.
          </div>
        )}

        <div className="upload-summary">
          <div className="info-row">
            <span>Tagihan</span>
            <span>{bill.month} {bill.year}</span>
          </div>
          <div className="info-row">
            <span>Sisa Tagihan</span>
            <span>{formatRupiah(bill.amount)}</span>
          </div>
          <div className="info-row">
            <span>Metode</span>
            <span>{METHOD_LABELS[method]}</span>
          </div>
        </div>

        <div className="k-field" style={{ marginBottom: '1rem' }}>
          <label htmlFor="nominal-bayar">Nominal Pembayaran (Rp)</label>
          <input
            id="nominal-bayar"
            type="number"
            min="1"
            step="1"
            className="k-input"
            value={nominalBayar}
            onChange={(e) => {
              setNominalBayar(e.target.value);
              setError('');
            }}
          />
          <span className="pay-hint">
            Harus sesuai sisa tagihan tersimpan ({formatRupiah(bill.amount)}).
          </span>
        </div>

        <label className="dropzone" htmlFor="proof-input">
          <RiImageAddLine size={30} />
          <strong>Pilih gambar bukti</strong>
          <span className="pay-hint">
            Maksimal {MAX_IMAGES} gambar, @{MAX_FILE_MB} MB per gambar
          </span>
        </label>
        <input
          id="proof-input"
          className="sr-only"
          type="file"
          accept="image/*"
          multiple
          onChange={handleFiles}
        />

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        {files.length > 0 && (
          <>
            <div className="upload-count">
              {files.length}/{MAX_IMAGES} gambar
            </div>
            <div className="preview-grid">
              {files.map((f) => (
                <div className="preview-item" key={f.id}>
                  <img src={f.url} alt={f.file.name} />
                  <button
                    type="button"
                    className="preview-remove"
                    aria-label={`Hapus ${f.file.name}`}
                    onClick={() => removeFile(f.id)}
                  >
                    <RiCloseLine size={16} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="upload-actions">
          <Button block disabled={!canSubmit} onClick={handleSubmit}>
            {submitting ? 'Mengirim…' : isRejected ? 'Kirim Upload Ulang' : 'Kirimkan'}
          </Button>
          <Link to="/tenant/pembayaran" className="pay-cancel">
            ‹ Kembali ke pilihan metode
          </Link>
        </div>
      </section>
    </div>
  );
}