import { useEffect, useState } from "react"
import { getInsuranceTiers } from "@/services/itemService"

// Tier asuransi toko user, dimuat saat slip sudah berisi barang
export function useInsuranceTiers(enabled) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, tiers: [], error: null })

  const loading = enabled && result.key !== reloadCount

  useEffect(() => {
    if (!enabled) return
    let active = true
    getInsuranceTiers()
      .then((data) => {
        if (active) setResult({ key: reloadCount, tiers: data.tiers, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: reloadCount, tiers: [], error })
      })
    return () => {
      active = false
    }
  }, [enabled, reloadCount])

  return {
    tiers: result.tiers,
    error: loading ? null : result.error,
    loading,
    reload: () => setReloadCount((n) => n + 1),
  }
}
