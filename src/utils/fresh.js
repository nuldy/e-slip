import { formatDateTime, formatRupiah } from "@/utils/formatters"

export const PARTIALLY_PAID = "Partially Paid"

export const PAYMENT_TYPES = {
  DP: "DP",
  PELUNASAN: "PELUNASAN",
}

const PHONE_PATTERN = /^(?:\+62|62|0)8\d{7,12}$/

export function isValidPhone(value) {
  return PHONE_PATTERN.test(value.replace(/[\s.()-]/g, ""))
}

export function getDpTotal(nominals, quantities) {
  return nominals.reduce((sum, dpNominal) => sum + dpNominal.nominal * (Number(quantities[dpNominal.sku]) || 0), 0)
}

// Lembar nominal ini maksimal sebanyak sisa ruang di bawah total pesanan setelah lembar nominal lain
export function getMaxDpQuantity(dpNominal, nominals, quantities, orderTotal) {
  const otherTotal = getDpTotal(
    nominals.filter((other) => other.sku !== dpNominal.sku),
    quantities
  )
  return Math.max(0, Math.floor((orderTotal - otherTotal) / dpNominal.nominal))
}

export function findPayment(slip, paymentType) {
  return slip.fresh?.payments?.find((payment) => payment.payment_type === paymentType) ?? null
}

export function getFreshStatusTimeText(slip) {
  switch (slip.status) {
    case "Confirm":
      return `Menunggu nominal DP, berlaku sampai ${formatDateTime(slip.expired_at)}`
    case "Open":
      return `Menunggu pembayaran DP di kasir, berlaku sampai ${formatDateTime(slip.expired_at)}`
    case "Locked":
      return `Sedang diproses kasir (${slip.fresh?.payment_type === PAYMENT_TYPES.DP ? "pembayaran DP" : "pelunasan"}) sejak ${formatDateTime(slip.locked_at)}`
    case PARTIALLY_PAID:
      return `DP dibayar pada ${formatDateTime(findPayment(slip, PAYMENT_TYPES.DP)?.paid_at)}, menunggu pelunasan`
    case "Paid":
      return `Lunas pada ${formatDateTime(slip.paid_at)}`
    case "Expired":
      return `Kedaluwarsa sejak ${formatDateTime(slip.expired_at)} karena DP belum dibayar`
    default:
      return ""
  }
}

// Keterangan di bawah total pada daftar booking: nominal yang sedang ditunggu kasir
export function getFreshAmountNote(slip) {
  const { fresh } = slip
  if (!fresh || fresh.dp_amount <= 0) return ""
  if (slip.status === "Open" || (slip.status === "Locked" && !fresh.queue_number)) return `DP ${formatRupiah(fresh.dp_amount)}`
  if (slip.status === PARTIALLY_PAID || slip.status === "Locked") return `Sisa ${formatRupiah(fresh.amount_due)}`
  return ""
}
