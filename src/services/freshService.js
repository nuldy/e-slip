import { apiRequest } from "@/services/apiClient"

const freshSlipPath = (slipNumber) => `/fresh/slips/${encodeURIComponent(slipNumber)}`

export function getFreshCatalog() {
  return apiRequest("/fresh/catalog")
}

export function createFreshBooking(payload) {
  return apiRequest("/fresh/slips", { method: "POST", body: payload })
}

// Mengembalikan detail slip terbaru (Open, barcode terbit) setelah nominal DP tersimpan
export function setSlipDp(slipNumber, items) {
  return apiRequest(`${freshSlipPath(slipNumber)}/dp`, { method: "POST", body: { items } })
}

export function getInvoicePdf(slipNumber) {
  return apiRequest(`${freshSlipPath(slipNumber)}/invoice`, { responseType: "blob" })
}
