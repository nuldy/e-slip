import { useEffect, useRef, useState } from "react"
import { getSlipDetail } from "@/services/slipService"
import { isBarcodeActive } from "@/utils/slip"

// Backend belum punya push/realtime, jadi status dari POS (Locked → Paid) diambil berkala
const REFRESH_INTERVAL_MS = 5000

// Pembayaran DP booking Fresh juga diberi notifikasi, karena nomor antrean baru terbit saat itu
const PAYMENT_STATUSES = ["Paid", "Partially Paid"]

// watchApproval: slip Need Approval ikut diperbarui agar hasil persetujuan SPV langsung terlihat oleh sales
export function useSlipDetail(slipNumber, { watchApproval = false } = {}) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ key: null, slip: null, error: null })
  const [refreshFailed, setRefreshFailed] = useState(false)
  const [paymentEvent, setPaymentEvent] = useState(null)
  const lastStatusRef = useRef(null)

  const requestKey = `${slipNumber}|${reloadCount}`
  const loading = result.key !== requestKey
  const slip = loading ? null : result.slip
  const live = isBarcodeActive(slip?.status) || (watchApproval && slip?.status === "Need Approval")

  useEffect(() => {
    let active = true
    getSlipDetail(slipNumber)
      .then((data) => {
        if (!active) return
        lastStatusRef.current = data.status
        setRefreshFailed(false)
        setResult({ key: requestKey, slip: data, error: null })
      })
      .catch((error) => {
        if (active) setResult({ key: requestKey, slip: null, error })
      })
    return () => {
      active = false
    }
  }, [requestKey, slipNumber])

  // Hanya selama slip masih bisa diproses kasir atau ditunggu persetujuannya; berhenti di status akhir dan saat tab tidak terlihat
  useEffect(() => {
    if (!live) return

    let active = true
    let timer = null
    let inFlight = false

    async function refresh() {
      clearTimeout(timer)
      timer = null
      if (inFlight || document.visibilityState === "hidden") return

      inFlight = true
      try {
        const data = await getSlipDetail(slipNumber)
        if (!active) return
        const previousStatus = lastStatusRef.current
        lastStatusRef.current = data.status
        setRefreshFailed(false)
        setResult((prev) => ({ ...prev, slip: data }))
        if (PAYMENT_STATUSES.includes(data.status) && previousStatus !== data.status) setPaymentEvent({ slipNumber, status: data.status })
      } catch {
        // Data terakhir tetap ditampilkan; 401 sudah ditangani apiClient (auto-logout)
        if (active) setRefreshFailed(true)
      } finally {
        inFlight = false
      }

      if (active) timer = setTimeout(refresh, REFRESH_INTERVAL_MS)
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") refresh()
    }

    timer = setTimeout(refresh, REFRESH_INTERVAL_MS)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      active = false
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [live, slipNumber])

  // Mengganti data slip dengan hasil aksi di halaman (mis. validasi SPO) tanpa memuat ulang
  function replaceSlip(data) {
    lastStatusRef.current = data.status
    setResult((prev) => ({ ...prev, slip: data }))
  }

  return {
    slip,
    error: loading ? null : result.error,
    loading,
    live,
    refreshFailed,
    reload: () => setReloadCount((n) => n + 1),
    replaceSlip,
    paymentConfirmed: paymentEvent?.slipNumber === slipNumber,
    dismissPaymentConfirmed: () => setPaymentEvent(null),
  }
}
