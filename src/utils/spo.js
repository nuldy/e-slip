export const SPO_CHECK_STATUS = {
  MATCH: "match",
  MISSING: "missing",
  INSUFFICIENT: "insufficient",
}

const ITEM_CODE_LENGTH = 11

// SKU produk 14 digit, kode item SPO dari ERP 11 digit: dicocokkan lewat 11 karakter awal
function toItemCode(sku) {
  return String(sku).slice(0, ITEM_CODE_LENGTH)
}

function sumQuantityByItemCode(items) {
  const totals = new Map()
  for (const item of items) {
    const itemCode = toItemCode(item.sku)
    totals.set(itemCode, (totals.get(itemCode) || 0) + (Number(item.quantity) || 0))
  }
  return totals
}

function getCheckStatus(spoQuantity, slipQuantity) {
  if (slipQuantity === undefined) return SPO_CHECK_STATUS.MISSING
  if (spoQuantity > slipQuantity) return SPO_CHECK_STATUS.INSUFFICIENT
  return SPO_CHECK_STATUS.MATCH
}

// Aturan sama dengan validasi backend, yang tetap menjadi penentu akhir saat E-Slip disimpan
export function checkSpoItems(spoItems, slipItems) {
  const slipQuantities = sumQuantityByItemCode(slipItems)

  return spoItems.map((spoItem) => {
    const slipQuantity = slipQuantities.get(toItemCode(spoItem.sku))
    return {
      sku: spoItem.sku,
      item_name: spoItem.item_name,
      spo_quantity: spoItem.quantity,
      slip_quantity: slipQuantity ?? 0,
      status: getCheckStatus(spoItem.quantity, slipQuantity),
    }
  })
}

export function countSpoMismatches(checks) {
  return checks.filter((check) => check.status !== SPO_CHECK_STATUS.MATCH).length
}
