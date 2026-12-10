import { useState } from "react"

// Voucher pilihan SPV (form SPV dan panel persetujuan): memilih voucher yang sama menambah qty-nya
export function useVoucherLines() {
  const [vouchers, setVouchers] = useState([])

  function addVoucher(voucher) {
    setVouchers((prev) => {
      if (!prev.some((line) => line.sku === voucher.sku)) return [...prev, { ...voucher, quantity: "1" }]
      return prev.map((line) =>
        line.sku === voucher.sku ? { ...line, quantity: String((Number(line.quantity) || 0) + 1) } : line
      )
    })
  }

  function updateVoucherQuantity(sku, quantity) {
    setVouchers((prev) => prev.map((line) => (line.sku === sku ? { ...line, quantity } : line)))
  }

  function removeVoucher(sku) {
    setVouchers((prev) => prev.filter((line) => line.sku !== sku))
  }

  return {
    vouchers,
    addVoucher,
    updateVoucherQuantity,
    removeVoucher,
    payload: vouchers.map((voucher) => ({ sku: voucher.sku, quantity: Number(voucher.quantity) })),
    selectedQuantities: Object.fromEntries(vouchers.map((voucher) => [voucher.sku, Number(voucher.quantity) || 0])),
  }
}
