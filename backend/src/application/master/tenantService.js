import bcrypt from 'bcryptjs';
import { prisma } from '../../infrastructure/database/prisma.js';
import {
  deleteFromStorage,
  uploadImageToStorage,
} from '../../infrastructure/storage/supabaseStorage.js';
import { computeRentInfo, normalizeRoomCode } from '../../domain/shared/userPolicy.js';
import { HttpError } from '../../presentation/utils/httpError.js';

const AVATAR_BUCKET = process.env.SUPABASE_BUCKET_AVATARS || 'avatars';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatTenant(user) {
  const rentInfo = computeRentInfo(user);
  const latestBill = user.tagihan?.[0] || null;
  const statusPembayaran = !latestBill
    ? 'Belum Lunas'
    : latestBill.status === 'LUNAS'
      ? 'Lunas'
      : latestBill.status === 'MENUNGGU_VERIFIKASI'
        ? 'Menunggu Verifikasi'
        : 'Belum Lunas';

  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    noHp: user.noHp,
    noKtp: user.noKtp,
    avatarUrl: user.avatarUrl,
    isBlocked: user.isBlocked,
    kamar: user.kamar
      ? {
          id: user.kamar.id,
          nomorKamar: user.kamar.nomorKamar,
          hargaDasar: user.kamar.hargaDasar,
        }
      : null,
    rentInfo,
    statusPembayaran,
    tagihanTerbaru: latestBill,
    createdAt: user.createdAt,
  };
}

export async function listTenants({ search = '', status = '' } = {}) {
  const where = { role: 'PENGHUNI' };
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { nama: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { noHp: { contains: q, mode: 'insensitive' } },
      { kamar: { nomorKamar: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
      tagihan: {
        orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
        take: 1,
        select: {
          id: true,
          kodeInvoice: true,
          bulanLabel: true,
          totalNominal: true,
          status: true,
        },
      },
    },
  });

  let formatted = users.map(formatTenant);
  if (status) {
    const target = String(status).trim().toLowerCase();
    formatted = formatted.filter((t) => t.statusPembayaran.toLowerCase() === target);
  }
  return formatted;
}

export async function getTenantById(id) {
  const tenantId = Number(id);
  if (!Number.isInteger(tenantId) || tenantId <= 0) {
    throw new HttpError(400, 'ID penghuni tidak valid.');
  }

  const user = await prisma.user.findFirst({
    where: { id: tenantId, role: 'PENGHUNI' },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
      tagihan: {
        orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
        take: 5,
        select: {
          id: true,
          kodeInvoice: true,
          bulanLabel: true,
          totalNominal: true,
          status: true,
          jatuhTempo: true,
        },
      },
    },
  });

  if (!user) throw new HttpError(404, 'Penghuni tidak ditemukan.');
  return formatTenant(user);
}

export async function createTenant(
  {
    nama,
    email,
    password = 'penghuni123',
    noHp = '',
    noKtp = null,
    kamarId = null,
    nomorKamar = null,
    tanggalMasuk = null,
    durasiSewa = 1,
    tanggalJatuhTempo = 5,
    createInitialBill = true,
  },
  adminId,
  photoFile
) {
  const cleanName = String(nama || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName || !cleanEmail) {
    throw new HttpError(400, 'Nama dan email penghuni wajib diisi.');
  }
  if (String(password).length < 6) {
    throw new HttpError(400, 'Password minimal 6 karakter.');
  }

  const hashedPassword = await bcrypt.hash(String(password), 10);
  const startDate = tanggalMasuk ? new Date(tanggalMasuk) : new Date();
  const rentMonths = Math.max(1, Number(durasiSewa) || 1);
  const dueDay = Math.min(28, Math.max(1, Number(tanggalJatuhTempo) || 5));
  const uploadedAvatar = photoFile
    ? await uploadImageToStorage({
        bucket: AVATAR_BUCKET,
        folder: 'tenant-avatars',
        file: photoFile,
        maxSizeMB: 2,
      })
    : null;

  let created;
  try {
    created = await prisma.$transaction(async (tx) => {
      let targetRoom = null;
      if (kamarId) {
        targetRoom = await tx.kamar.findUnique({ where: { id: Number(kamarId) } });
        if (!targetRoom) throw new HttpError(404, 'Kamar yang dipilih tidak ditemukan.');
      } else if (nomorKamar) {
        const code = normalizeRoomCode(nomorKamar);
        targetRoom = await tx.kamar.findUnique({ where: { nomorKamar: code } });
        if (!targetRoom) throw new HttpError(404, `Kamar ${code} tidak ditemukan.`);
      }

      if (targetRoom && (targetRoom.penghuniId || targetRoom.terisi >= targetRoom.kapasitas)) {
        throw new HttpError(400, `Kamar ${targetRoom.nomorKamar} sudah terisi penuh.`);
      }

      const tenant = await tx.user.create({
        data: {
          nama: cleanName,
          email: cleanEmail,
          password: hashedPassword,
          noHp: String(noHp || '').trim(),
          noKtp: noKtp ? String(noKtp).trim() : null,
          avatarUrl: uploadedAvatar?.url ?? null,
          role: 'PENGHUNI',
          tanggalMasuk: startDate,
          durasiSewa: rentMonths,
          tanggalJatuhTempo: dueDay,
        },
      });

      if (targetRoom) {
        await tx.kamar.update({
          where: { id: targetRoom.id },
          data: {
            penghuniId: tenant.id,
            terisi: targetRoom.terisi + 1,
          },
        });

        if (createInitialBill) {
          const year = startDate.getFullYear();
          const monthIndex = startDate.getMonth();
          const month = monthIndex + 1;
          const mm = String(month).padStart(2, '0');
          const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;
          const kodeInvoice = `INV-${year}${mm}-${targetRoom.nomorKamar}-${tenant.id}`;

          await tx.tagihan.create({
            data: {
              kodeInvoice,
              bulan: month,
              bulanLabel: monthLabel,
              tahun: year,
              jatuhTempo: new Date(year, monthIndex, dueDay),
              totalNominal: targetRoom.hargaDasar,
              status: 'BELUM_BAYAR',
              kamarId: targetRoom.id,
              penghuniId: tenant.id,
              detailItem: {
                create: [
                  {
                    keterangan: `Sewa Kamar ${targetRoom.nomorKamar} (${monthLabel})`,
                    jumlah: targetRoom.hargaDasar,
                  },
                ],
              },
              log: {
                create: [
                  {
                    aksi: 'BUAT_TAGIHAN',
                    statusLama: '-',
                    statusBaru: 'BELUM_BAYAR',
                    keterangan: `Tagihan awal otomatis untuk penghuni ${cleanName}`,
                    actorId: adminId || null,
                  },
                ],
              },
            },
          });
        }
      }

      return tx.user.findUnique({
        where: { id: tenant.id },
        include: {
          kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
          tagihan: { orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }], take: 1 },
        },
      });
    });
  } catch (error) {
    if (uploadedAvatar?.url) {
      try {
        await deleteFromStorage({
          bucket: AVATAR_BUCKET,
          fileUrl: uploadedAvatar.url,
        });
      } catch (cleanupError) {
        console.error('Gagal membersihkan foto penghuni setelah pembuatan akun gagal.', cleanupError);
      }
    }
    throw error;
  }

  return formatTenant(created);
}

export async function updateTenant(
  id,
  { nama, noHp, noKtp, kamarId, tanggalMasuk, durasiSewa, tanggalJatuhTempo },
  photoFile
) {
  const tenantId = Number(id);
  if (!Number.isInteger(tenantId) || tenantId <= 0) {
    throw new HttpError(400, 'ID penghuni tidak valid.');
  }

  const existing = await prisma.user.findFirst({
    where: { id: tenantId, role: 'PENGHUNI' },
    include: { kamar: true },
  });
  if (!existing) throw new HttpError(404, 'Penghuni tidak ditemukan.');

  const data = {};
  if (nama !== undefined) {
    const cleanName = String(nama).trim();
    if (!cleanName) throw new HttpError(400, 'Nama tidak boleh kosong.');
    data.nama = cleanName;
  }
  if (noHp !== undefined) data.noHp = String(noHp).trim();
  if (noKtp !== undefined) data.noKtp = String(noKtp).trim() || null;
  if (tanggalMasuk !== undefined) data.tanggalMasuk = new Date(tanggalMasuk);
  if (durasiSewa !== undefined) data.durasiSewa = Math.max(1, Number(durasiSewa) || 1);
  if (tanggalJatuhTempo !== undefined) {
    data.tanggalJatuhTempo = Math.min(28, Math.max(1, Number(tanggalJatuhTempo) || 5));
  }

  const uploadedAvatar = photoFile
    ? await uploadImageToStorage({
        bucket: AVATAR_BUCKET,
        folder: 'tenant-avatars',
        file: photoFile,
        maxSizeMB: 2,
      })
    : null;
  if (uploadedAvatar) data.avatarUrl = uploadedAvatar.url;

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
      if (kamarId !== undefined) {
        const nextRoomId =
          kamarId === null || kamarId === '' ? null : Number(kamarId);
        if (
          nextRoomId !== null &&
          (!Number.isInteger(nextRoomId) || nextRoomId <= 0)
        ) {
          throw new HttpError(400, 'ID kamar tidak valid.');
        }
        const currentRoomId = existing.kamar?.id ?? null;

        if (nextRoomId !== currentRoomId) {
          if (currentRoomId) {
            await tx.kamar.update({
              where: { id: currentRoomId },
              data: {
                penghuniId: null,
                terisi: Math.max(0, existing.kamar.terisi - 1),
              },
            });
          }

          if (nextRoomId) {
            const targetRoom = await tx.kamar.findUnique({ where: { id: nextRoomId } });
            if (!targetRoom) throw new HttpError(404, 'Kamar tujuan tidak ditemukan.');
            if (targetRoom.penghuniId || targetRoom.terisi >= targetRoom.kapasitas) {
              throw new HttpError(400, `Kamar ${targetRoom.nomorKamar} sudah terisi penuh.`);
            }
            await tx.kamar.update({
              where: { id: nextRoomId },
              data: {
                penghuniId: tenantId,
                terisi: targetRoom.terisi + 1,
              },
            });
          }
        }
      }

      return tx.user.update({
        where: { id: tenantId },
        data,
        include: {
          kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
          tagihan: { orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }], take: 1 },
        },
      });
    });
  } catch (error) {
    if (uploadedAvatar?.url) {
      try {
        await deleteFromStorage({
          bucket: AVATAR_BUCKET,
          fileUrl: uploadedAvatar.url,
        });
      } catch (cleanupError) {
        console.error('Gagal membersihkan foto penghuni setelah pembaruan gagal.', cleanupError);
      }
    }
    throw error;
  }

  if (uploadedAvatar && existing.avatarUrl) {
    try {
      await deleteFromStorage({
        bucket: AVATAR_BUCKET,
        fileUrl: existing.avatarUrl,
      });
    } catch (cleanupError) {
      console.error('Gagal membersihkan foto profil penghuni sebelumnya.', cleanupError);
    }
  }

  return formatTenant(updated);
}

export async function deleteTenant(id) {
  const tenantId = Number(id);
  if (!Number.isInteger(tenantId) || tenantId <= 0) {
    throw new HttpError(400, 'ID penghuni tidak valid.');
  }

  const existing = await prisma.user.findFirst({
    where: { id: tenantId, role: 'PENGHUNI' },
    include: { kamar: true },
  });
  if (!existing) throw new HttpError(404, 'Penghuni tidak ditemukan.');

  await prisma.$transaction(async (tx) => {
    if (existing.kamar) {
      await tx.kamar.update({
        where: { id: existing.kamar.id },
        data: {
          penghuniId: null,
          terisi: Math.max(0, existing.kamar.terisi - 1),
        },
      });
    }
    await tx.user.delete({ where: { id: tenantId } });
  });

  return { id: tenantId, nama: existing.nama };
}
