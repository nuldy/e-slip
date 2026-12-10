import { useEffect, useRef, useState } from "react"
import { lookupCustomer } from "@/services/customerService"
import { isValidPhone, normalizePhone } from "@/utils/phone"

const LOOKUP_DELAY_MS = 400
const IDLE = { phone: "", status: "idle", customer: null, summary: null }

// Dipanggil saat no HP berubah: mencari sekali per nomor valid setelah jeda; hasil nomor lama diabaikan
export function useCustomerLookup() {
  const timerRef = useRef(null)
  const requestRef = useRef(0)
  const [lookup, setLookup] = useState(IDLE)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function search(value, onFound) {
    const phone = isValidPhone(value) ? normalizePhone(value) : ""
    if (phone === lookup.phone && lookup.status !== "error") return

    clearTimeout(timerRef.current)
    const requestId = ++requestRef.current
    if (!phone) {
      setLookup(IDLE)
      return
    }

    setLookup({ ...IDLE, phone, status: "loading" })
    timerRef.current = setTimeout(async () => {
      try {
        const data = await lookupCustomer(phone)
        if (requestId !== requestRef.current) return
        setLookup({ phone, status: data.found ? "found" : "new", customer: data.customer, summary: data.summary })
        if (data.found) onFound(data.customer)
      } catch {
        if (requestId === requestRef.current) setLookup({ ...IDLE, phone, status: "error" })
      }
    }, LOOKUP_DELAY_MS)
  }

  return { ...lookup, search }
}
