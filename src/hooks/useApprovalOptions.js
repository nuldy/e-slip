import { useEffect, useState } from "react"
import { getSlipApproval } from "@/services/slipService"

export function useApprovalOptions(slipNumber) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, options: null, error: null })

  const requestKey = `${slipNumber}|${reloadCount}`
  const loading = result.key !== requestKey

  useEffect(() => {
    let active = true
    getSlipApproval(slipNumber)
      .then((data) => {
        if (active) setResult({ key: requestKey, options: data, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: requestKey, options: null, error })
      })
    return () => {
      active = false
    }
  }, [requestKey, slipNumber])

  return {
    options: loading ? null : result.options,
    error: loading ? null : result.error,
    loading,
    reload: () => setReloadCount((n) => n + 1),
  }
}
