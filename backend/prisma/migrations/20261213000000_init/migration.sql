-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'PENGHUNI');

-- CreateEnum
CREATE TYPE "StatusTagihan" AS ENUM ('BELUM_BAYAR', 'MENUNGGU_VERIFIKASI', 'DITOLAK', 'LUNAS');

-- CreateEnum
CREATE TYPE "MetodeBayar" AS ENUM ('QRIS', 'TRANSFER', 'EWALLET', 'CASH');

-- CreateEnum
CREATE TYPE "StatusKomplain" AS ENUM ('MENUNGGU', 'DIPROSES', 'SELESAI');

-- CreateEnum
CREATE TYPE "JenisTransaksi" AS ENUM ('PEMASUKAN', 'PENGELUARAN');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "noHp" TEXT NOT NULL DEFAULT '',
    "noKtp" TEXT,
    "role" "Role" NOT NULL DEFAULT 'PENGHUNI',
    "avatarUrl" TEXT,
    "tanggalMasuk" TIMESTAMP(3),
    "durasiSewa" INTEGER NOT NULL DEFAULT 1,
    "tanggalJatuhTempo" INTEGER NOT NULL DEFAULT 5,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockoutCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "lastActivityAt" TIMESTAMP(3),
    "otpCode" TEXT,
    "otpExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kamar" (
    "id" SERIAL NOT NULL,
    "nomorKamar" TEXT NOT NULL,
    "hargaDasar" INTEGER NOT NULL,
    "kapasitas" INTEGER NOT NULL DEFAULT 1,
    "terisi" INTEGER NOT NULL DEFAULT 0,
    "catatan" TEXT,
    "penghuniId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fasilitas" (
    "id" SERIAL NOT NULL,
    "namaFasilitas" TEXT NOT NULL,
    "biayaTambahan" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Fasilitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KamarFasilitas" (
    "kamarId" INTEGER NOT NULL,
    "fasilitasId" INTEGER NOT NULL,

    CONSTRAINT "KamarFasilitas_pkey" PRIMARY KEY ("kamarId","fasilitasId")
);

-- CreateTable
CREATE TABLE "Tagihan" (
    "id" SERIAL NOT NULL,
    "kodeInvoice" TEXT NOT NULL,
    "bulan" INTEGER NOT NULL,
    "bulanLabel" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "jatuhTempo" TIMESTAMP(3) NOT NULL,
    "totalNominal" INTEGER NOT NULL,
    "status" "StatusTagihan" NOT NULL DEFAULT 'BELUM_BAYAR',
    "metodeBayar" "MetodeBayar",
    "buktiBayarUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "qrisOrderId" TEXT,
    "qrisQrString" TEXT,
    "qrisExpiresAt" TIMESTAMP(3),
    "catatanAdmin" TEXT,
    "isAktivasiSewa" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "kamarId" INTEGER NOT NULL,
    "penghuniId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tagihan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailTagihan" (
    "id" SERIAL NOT NULL,
    "keterangan" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "tagihanId" INTEGER NOT NULL,

    CONSTRAINT "DetailTagihan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogTagihan" (
    "id" SERIAL NOT NULL,
    "aksi" TEXT NOT NULL,
    "statusLama" TEXT NOT NULL,
    "statusBaru" TEXT NOT NULL,
    "keterangan" TEXT NOT NULL,
    "tagihanId" INTEGER NOT NULL,
    "actorId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogTagihan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Komplain" (
    "id" SERIAL NOT NULL,
    "penghuniId" INTEGER NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "status" "StatusKomplain" NOT NULL DEFAULT 'MENUNGGU',
    "tanggapan" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Komplain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransaksiKeuangan" (
    "id" SERIAL NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "jenis" "JenisTransaksi" NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "tagihanId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransaksiKeuangan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Kamar_nomorKamar_key" ON "Kamar"("nomorKamar");

-- CreateIndex
CREATE UNIQUE INDEX "Kamar_penghuniId_key" ON "Kamar"("penghuniId");

-- CreateIndex
CREATE UNIQUE INDEX "Fasilitas_namaFasilitas_key" ON "Fasilitas"("namaFasilitas");

-- CreateIndex
CREATE UNIQUE INDEX "Tagihan_kodeInvoice_key" ON "Tagihan"("kodeInvoice");

-- CreateIndex
CREATE INDEX "Tagihan_status_idx" ON "Tagihan"("status");

-- CreateIndex
CREATE INDEX "Tagihan_tahun_bulan_idx" ON "Tagihan"("tahun", "bulan");

-- CreateIndex
CREATE INDEX "Tagihan_kamarId_idx" ON "Tagihan"("kamarId");

-- CreateIndex
CREATE INDEX "Tagihan_penghuniId_idx" ON "Tagihan"("penghuniId");

-- CreateIndex
CREATE INDEX "DetailTagihan_tagihanId_idx" ON "DetailTagihan"("tagihanId");

-- CreateIndex
CREATE INDEX "LogTagihan_tagihanId_idx" ON "LogTagihan"("tagihanId");

-- CreateIndex
CREATE INDEX "Komplain_status_idx" ON "Komplain"("status");

-- CreateIndex
CREATE INDEX "Komplain_penghuniId_idx" ON "Komplain"("penghuniId");

-- CreateIndex
CREATE UNIQUE INDEX "TransaksiKeuangan_tagihanId_key" ON "TransaksiKeuangan"("tagihanId");

-- CreateIndex
CREATE INDEX "TransaksiKeuangan_tanggal_idx" ON "TransaksiKeuangan"("tanggal");

-- CreateIndex
CREATE INDEX "TransaksiKeuangan_jenis_idx" ON "TransaksiKeuangan"("jenis");

-- AddForeignKey
ALTER TABLE "Kamar" ADD CONSTRAINT "Kamar_penghuniId_fkey" FOREIGN KEY ("penghuniId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KamarFasilitas" ADD CONSTRAINT "KamarFasilitas_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "Kamar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KamarFasilitas" ADD CONSTRAINT "KamarFasilitas_fasilitasId_fkey" FOREIGN KEY ("fasilitasId") REFERENCES "Fasilitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tagihan" ADD CONSTRAINT "Tagihan_kamarId_fkey" FOREIGN KEY ("kamarId") REFERENCES "Kamar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tagihan" ADD CONSTRAINT "Tagihan_penghuniId_fkey" FOREIGN KEY ("penghuniId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailTagihan" ADD CONSTRAINT "DetailTagihan_tagihanId_fkey" FOREIGN KEY ("tagihanId") REFERENCES "Tagihan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogTagihan" ADD CONSTRAINT "LogTagihan_tagihanId_fkey" FOREIGN KEY ("tagihanId") REFERENCES "Tagihan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogTagihan" ADD CONSTRAINT "LogTagihan_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Komplain" ADD CONSTRAINT "Komplain_penghuniId_fkey" FOREIGN KEY ("penghuniId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiKeuangan" ADD CONSTRAINT "TransaksiKeuangan_tagihanId_fkey" FOREIGN KEY ("tagihanId") REFERENCES "Tagihan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

