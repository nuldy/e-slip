import { useEffect, useState } from "react"
import { getDeliveryItems } from "@/services/itemService"

// Item delivery toko user, dimuat saat opsi Ada SPO (Delivery) dicentang
export function useDeliveryItems(enabled) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, items: [], error: null })

  const loading = enabled && result.key !== reloadCount

  useEffect(() => {
    if (!enabled) return
    let active = true
    getDeliveryItems()
      .then((data) => {
        if (active) setResult({ key: reloadCount, items: data.items, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: reloadCount, items: [], error })
      })
    return () => {
      active = false
    }
  }, [enabled, reloadCount])

  return {
    items: result.items,
    error: loading ? null : result.error,
    loading,
    reload: () => setReloadCount((n) => n + 1),
  }
}
