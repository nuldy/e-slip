// Confirm: E-Slip ber-SPO yang menunggu validasi SPO di halaman detail (belum punya barcode)
// Returned: slip retur yang dibuat otomatis saat POS mengirim retur barang dari slip Paid
export const SLIP_STATUSES = ["Confirm", "Open", "Locked", "Paid", "Expired", "Cancelled", "Returned"]

// Status yang masih bisa diproses kasir POS; Locked tetap aktif agar kasir bisa scan ulang
const BARCODE_ACTIVE_STATUSES = ["Open", "Locked"]

const STATUS_BADGE_CLASSES = {
  Confirm: "bg-violet-100 text-violet-700 border-violet-200",
  Open: "bg-amber-100 text-amber-700 border-amber-200",
  Locked: "bg-sky-100 text-sky-700 border-sky-200",
  Paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Expired: "bg-gray-100 text-gray-600 border-gray-200",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
  Returned: "bg-orange-100 text-orange-700 border-orange-200",
}

export function getStatusBadgeClass(status) {
  return STATUS_BADGE_CLASSES[status] || ""
}

export function isBarcodeActive(status) {
  return BARCODE_ACTIVE_STATUSES.includes(status)
}

// Pengganti barcode saat slip sudah tidak bisa diproses kasir
const INACTIVE_BARCODE_MESSAGES = {
  Confirm: "Barcode terbit setelah SPO divalidasi.",
  Paid: "E-Slip sudah dibayar. Barcode tidak ditampilkan lagi.",
  Cancelled: "E-Slip dibatalkan. Barcode tidak dapat digunakan di kasir.",
  Expired: "E-Slip sudah kedaluwarsa. Barcode tidak dapat discan di kasir.",
  Returned: "Slip retur, tidak untuk diproses di kasir.",
}

export function getInactiveBarcodeMessage(status) {
  return INACTIVE_BARCODE_MESSAGES[status] || "Slip sudah tidak berlaku, barcode tidak dapat discan di kasir."
}

// SKU produk diawali kode department; item ongkos kirim ada di department 73
const DELIVERY_SKU_PREFIX = "73"

export function isDeliveryItem(item) {
  return String(item.sku).startsWith(DELIVERY_SKU_PREFIX)
}

// Baris premi asuransi AUM menunjuk ke baris barang yang diasuransikan
export function isInsuranceItem(item) {
  return Boolean(item.insured_item_id)
}

// Item yang memakai promo E1 menyimpan persen E1 yang dipakai
export function isE1Item(item) {
  return Boolean(item.e1_percent_discount)
}

// Slip retur menunjuk slip asalnya; totalnya adalah nilai barang yang dikembalikan
export function isReturnSlip(slip) {
  return Boolean(slip.ref_slip_number)
}

const CHANGE_SOURCE_LABELS = {
  SALES_APP: "Sales",
  POS: "Kasir",
  SYSTEM_JOB: "Sistem",
}

export function getChangeSourceLabel(changeSource) {
  return CHANGE_SOURCE_LABELS[changeSource] || changeSource
}

export function getStatusLogActor(log) {
  if (log.changed_by_name) return `${log.changed_by_name} (${log.changed_by})`
  return log.cashier_name || log.changed_by
}

// Retur barang tidak mengubah status slip asal, jadi entrinya tercatat Paid -> Paid
export function isReturnLog(log) {
  return log.previous_status === "Paid" && log.new_status === "Paid"
}
