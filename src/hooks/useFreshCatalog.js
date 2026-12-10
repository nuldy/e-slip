import { useEffect, useState } from "react"
import { getFreshCatalog } from "@/services/freshService"

const EMPTY_CATALOG = { items: [], dp_nominals: [], max_items: 0, max_quantity: 0, min_booking_total: 0, booking_period: "", dp_valid_hours: 0 }

export function useFreshCatalog() {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, catalog: EMPTY_CATALOG, error: null })

  const loading = result.key !== reloadCount

  useEffect(() => {
    let active = true
    getFreshCatalog()
      .then((catalog) => {
        if (active) setResult({ key: reloadCount, catalog, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: reloadCount, catalog: EMPTY_CATALOG, error })
      })
    return () => {
      active = false
    }
  }, [reloadCount])

  return {
    catalog: result.catalog,
    error: loading ? null : result.error,
    loading,
    reload: () => setReloadCount((n) => n + 1),
  }
}
