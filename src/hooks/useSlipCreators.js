import { useEffect, useState } from "react"
import { getSlipCreators } from "@/services/slipService"

// Pembuat E-Slip di toko aktif untuk filter daftar SPV; dimuat ulang saat toko berganti
export function useSlipCreators(enabled, storeCode) {
  const [result, setResult] = useState({ key: null, creators: [] })

  useEffect(() => {
    if (!enabled) return
    let active = true
    getSlipCreators()
      .then((data) => {
        if (active) setResult({ key: storeCode, creators: data.creators })
      })
      .catch(() => {
        if (active) setResult({ key: storeCode, creators: [] })
      })
    return () => {
      active = false
    }
  }, [enabled, storeCode])

  return enabled && result.key === storeCode ? result.creators : []
}
