import { useEffect, useState } from "react"
import { getVouchers } from "@/services/itemService"

// Voucher toko aktif untuk form SPV, dimuat saat slip sudah berisi barang
export function useStoreVouchers(enabled) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, vouchers: [], error: null })

  const loading = enabled && result.key !== reloadCount

  useEffect(() => {
    if (!enabled) return
    let active = true
    getVouchers()
      .then((data) => {
        if (active) setResult({ key: reloadCount, vouchers: data.vouchers, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: reloadCount, vouchers: [], error })
      })
    return () => {
      active = false
    }
  }, [enabled, reloadCount])

  return {
    vouchers: result.vouchers,
    error: loading ? null : result.error,
    loading,
    reload: () => setReloadCount((n) => n + 1),
  }
}
