// Need Approval: menunggu persetujuan SPV; Rejected: ditolak SPV
// Confirm: E-Slip ber-SPO yang menunggu validasi SPO di halaman detail (belum punya barcode)
// Returned: slip retur yang dibuat otomatis saat POS mengirim retur barang dari slip Paid
export const SLIP_STATUSES = ["Need Approval", "Confirm", "Open", "Locked", "Paid", "Expired", "Cancelled", "Returned", "Rejected"]

// Booking Fresh: Partially Paid = DP sudah dibayar di kasir, menunggu pelunasan saat pengambilan barang
export const FRESH_SLIP_STATUSES = ["Confirm", "Open", "Partially Paid", "Locked", "Paid", "Expired"]

// TLTH tanpa SPO dan persetujuan SPV, jadi tidak pernah Confirm, Need Approval, atau Rejected
export const TLTH_SLIP_STATUSES = ["Open", "Locked", "Paid", "Expired", "Cancelled", "Returned"]

// Status yang masih bisa diproses kasir POS; Locked tetap aktif agar kasir bisa scan ulang
const BARCODE_ACTIVE_STATUSES = ["Open", "Locked", "Partially Paid"]

const STATUS_BADGE_CLASSES = {
  "Need Approval": "bg-indigo-100 text-indigo-700 border-indigo-200",
  Confirm: "bg-violet-100 text-violet-700 border-violet-200",
  Open: "bg-amber-100 text-amber-700 border-amber-200",
  Locked: "bg-sky-100 text-sky-700 border-sky-200",
  Paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Partially Paid": "bg-teal-100 text-teal-700 border-teal-200",
  Expired: "bg-gray-100 text-gray-600 border-gray-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
  Returned: "bg-orange-100 text-orange-700 border-orange-200",
  Rejected: "bg-rose-100 text-rose-700 border-rose-200",
}

export function getStatusBadgeClass(status) {
  return STATUS_BADGE_CLASSES[status] || '';
}

export function isBarcodeActive(status) {
  return BARCODE_ACTIVE_STATUSES.includes(status);
}

// Pengganti barcode saat slip sudah tidak bisa diproses kasir
const INACTIVE_BARCODE_MESSAGES = {
  "Need Approval": "Menunggu persetujuan SPV. Barcode belum terbit.",
  Rejected: "E-Slip ditolak SPV. Barcode tidak diterbitkan.",
  Confirm: "Barcode terbit setelah SPO divalidasi.",
  Paid: "E-Slip sudah dibayar. Barcode tidak ditampilkan lagi.",
  Cancelled: "E-Slip dibatalkan. Barcode tidak dapat digunakan di kasir.",
  Expired: "E-Slip sudah kedaluwarsa. Barcode tidak dapat discan di kasir.",
  Returned: "Slip retur, tidak untuk diproses di kasir.",
}

const FRESH_INACTIVE_BARCODE_MESSAGES = {
  Confirm: "Barcode terbit setelah nominal DP ditetapkan.",
}

export function getInactiveBarcodeMessage(status, division) {
  const freshMessage = division === "FRESH" ? FRESH_INACTIVE_BARCODE_MESSAGES[status] : null
  return freshMessage || INACTIVE_BARCODE_MESSAGES[status] || "Slip sudah tidak berlaku, barcode tidak dapat discan di kasir."
}

export function isDeliveryItem(item) {
  return item.is_delivery === true
}

// Baris premi asuransi AUM menunjuk ke baris barang yang diasuransikan
export function isInsuranceItem(item) {
  return Boolean(item.insured_item_id);
}

// Item yang memakai promo E1 menyimpan persen E1 yang dipakai
export function isE1Item(item) {
  return Boolean(item.e1_percent_discount);
}

// Voucher: item potongan berharga negatif yang ditambahkan SPV saat menyetujui
export function isVoucherItem(item) {
  return Boolean(item.is_voucher)
}

export function isGoodsItem(item) {
  return !isInsuranceItem(item) && !isVoucherItem(item)
}

// Perkiraan subtotal untuk tampilan; nilai final dihitung ulang oleh backend
export function estimateSubtotal(item) {
  const subtotal = (Number(item.quantity) || 0) * item.effective_price
  return Math.round(subtotal * 100) / 100
}

export function isValidQuantity(quantity) {
  const number = Number(quantity)
  return Number.isInteger(number) && number > 0
}

// Slip retur menunjuk slip asalnya; totalnya adalah nilai barang yang dikembalikan
export function isReturnSlip(slip) {
  return Boolean(slip.ref_slip_number);
}

const CHANGE_SOURCE_LABELS = {
  SALES_APP: 'Sales',
  POS: 'Kasir',
  SYSTEM_JOB: 'Sistem',
};

// Aksi di aplikasi diberi label sesuai role pelakunya
export function getChangeSourceLabel(log) {
  if (log.change_source === "SALES_APP" && log.changed_by_role === "spv") return "SPV"
  return CHANGE_SOURCE_LABELS[log.change_source] || log.change_source
}

export function getStatusLogActor(log) {
  if (log.changed_by_name) return `${log.changed_by_name} (${log.changed_by})`;
  return log.cashier_name || log.changed_by;
}

// Retur barang tidak mengubah status slip asal, jadi entrinya tercatat Paid -> Paid
export function isReturnLog(log) {
  return log.previous_status === 'Paid' && log.new_status === 'Paid';
}

// Keputusan SPV tercatat sebagai perpindahan dari Need Approval oleh aplikasi; kedaluwarsa dicatat oleh job sistem
export function getApprovalLog(slip) {
  return slip.status_logs.find((log) => log.previous_status === "Need Approval" && log.change_source === "SALES_APP") ?? null
}

const REJECT_NOTES_PREFIX = "Ditolak: "

export function getRejectReason(log) {
  return log.notes?.startsWith(REJECT_NOTES_PREFIX) ? log.notes.slice(REJECT_NOTES_PREFIX.length) : log.notes
}

// Pemisah sama dengan backend; persetujuan lama tidak punya catatan
const APPROVAL_REMARKS_SEPARATOR = " · Catatan: "

export function getApprovalRemarks(log) {
  const index = log.notes?.indexOf(APPROVAL_REMARKS_SEPARATOR) ?? -1
  return index >= 0 ? log.notes.slice(index + APPROVAL_REMARKS_SEPARATOR.length) : null
}
