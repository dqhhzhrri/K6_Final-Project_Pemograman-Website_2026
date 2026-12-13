import { prisma } from '../../infrastructure/database/prisma.js';
import { assertCanViewBill } from '../../domain/payment/billPolicy.js';
import { HttpError } from '../../presentation/utils/httpError.js';

export function parseId(raw, label = 'ID tagihan') {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `${label} tidak valid.`);
  }
  return id;
}

export const billListInclude = {
  kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
  penghuni: { select: { id: true, nama: true, email: true, noHp: true, avatarUrl: true } },
  detailItem: { select: { id: true, keterangan: true, jumlah: true }, orderBy: { id: 'asc' } },
};

export const billDetailInclude = {
  ...billListInclude,
  log: {
    orderBy: { createdAt: 'asc' },
    include: { actor: { select: { id: true, nama: true, role: true } } },
  },
};

function mapLog(entry) {
  return {
    id: entry.id,
    aksi: entry.aksi,
    statusLama: entry.statusLama,
    statusBaru: entry.statusBaru,
    keterangan: entry.keterangan,
    actor: entry.actor ? { id: entry.actor.id, nama: entry.actor.nama, role: entry.actor.role } : null,
    createdAt: entry.createdAt,
  };
}

/** Bentuk response tagihan; `log` juga dialiaskan sebagai `history` (nama field yang dipakai FE). */
export function serializeBill(bill) {
  if (!bill) return bill;
  const { log, ...rest } = bill;
  if (!log) return rest;
  const mapped = log.map(mapLog);
  return { ...rest, log: mapped, history: mapped };
}

/** Ambil tagihan + cek otorisasi. Penghuni yang menembak ID orang lain mendapat 404. */
export async function loadBillForUser(user, id, include = billDetailInclude) {
  const billId = parseId(id);
  const bill = await prisma.tagihan.findUnique({ where: { id: billId }, include });
  if (!bill) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  assertCanViewBill(user, bill);
  return bill;
}
