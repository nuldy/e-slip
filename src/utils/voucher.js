import { formatRupiah } from "@/utils/formatters"
import { estimateSubtotal, isDeliveryItem, isValidQuantity } from "@/utils/slip"

// Cakupan voucher dari backend: merek untuk barang bermerek sama, AUM untuk premi asuransi, ongkir untuk ongkos kirim, umum untuk semua slip
export const VOUCHER_SCOPES = {
  BRAND: "BRAND",
  INSURANCE: "INSURANCE",
  DELIVERY: "DELIVERY",
  ALL: "ALL",
}

const SCOPE_LABELS = {
  [VOUCHER_SCOPES.INSURANCE]: { voucher: "AUM", total: "premi asuransi", requirement: "hanya untuk E-Slip yang memakai asuransi AUM" },
  [VOUCHER_SCOPES.DELIVERY]: { voucher: "ongkir", total: "ongkos kirim", requirement: "hanya untuk E-Slip dengan ongkos kirim" },
}

function toScopeLabel({ applies_to: appliesTo, brand }) {
  if (appliesTo !== VOUCHER_SCOPES.BRAND) return SCOPE_LABELS[appliesTo]
  return { voucher: brand, total: `barang ${brand}`, requirement: `hanya untuk barang merek ${brand}` }
}

export function toVoucherGroup({ applies_to: appliesTo, brand }) {
  return appliesTo === VOUCHER_SCOPES.BRAND ? `${appliesTo}:${brand}` : appliesTo
}

// Aturan sama dengan backend (penentu akhir): voucher butuh kelompoknya di slip dan totalnya tidak melebihi total kelompok itu
export function getVoucherProblems(voucherLines, groupTotals) {
  const voucherTotals = new Map()
  const problems = []

  for (const line of voucherLines) {
    if (line.applies_to === VOUCHER_SCOPES.ALL) continue
    const group = toVoucherGroup(line)
    if (!groupTotals.has(group)) {
      problems.push(`Voucher ${line.item_name} ${toScopeLabel(line).requirement}`)
      continue
    }
    const current = voucherTotals.get(group) ?? { line, total: 0 }
    voucherTotals.set(group, { line, total: current.total - line.subtotal })
  }

  for (const [group, { line, total }] of voucherTotals) {
    const limit = groupTotals.get(group)
    const roundedTotal = Math.round(total * 100) / 100
    if (roundedTotal > limit) {
      const label = toScopeLabel(line)
      problems.push(`Total voucher ${label.voucher} (${formatRupiah(roundedTotal)}) melebihi total ${label.total} (${formatRupiah(limit)})`)
    }
  }

  return problems
}

// Total per kelompok: barang per merek (harga setelah E1), ongkos kirim, dan premi asuransi yang masih dipakai
export function getVoucherGroupTotals(goodsLines, insuranceLines) {
  const totals = new Map()
  const add = (group, line) => totals.set(group, Math.round(((totals.get(group) ?? 0) + estimateSubtotal(line)) * 100) / 100)

  for (const line of goodsLines) {
    add(isDeliveryItem(line) ? VOUCHER_SCOPES.DELIVERY : toVoucherGroup({ applies_to: VOUCHER_SCOPES.BRAND, brand: line.brand }), line)
  }
  for (const line of insuranceLines) add(VOUCHER_SCOPES.INSURANCE, line)

  return totals
}

// Voucher umum selalu bisa dipilih; voucher lain hanya bila kelompoknya (merek, ongkir, asuransi) ada di slip
export function isVoucherAvailable(voucher, groupTotals) {
  return voucher.applies_to === VOUCHER_SCOPES.ALL || groupTotals.has(toVoucherGroup(voucher))
}

// Masalah voucher yang menghalangi simpan: qty tidak valid dan batas per kelompok
export function getVoucherLineProblems(voucherLines, groupTotals) {
  return [
    voucherLines.some((line) => !isValidQuantity(line.quantity)) && "Qty voucher berupa bilangan bulat minimal 1",
    ...getVoucherProblems(voucherLines.map((line) => ({ ...line, subtotal: estimateSubtotal(line) })), groupTotals),
  ].filter(Boolean)
}
