import { apiRequest } from "@/services/apiClient"

// Data pelanggan elPRO dari slip sebelumnya di semua toko: nama, alamat terakhir, dan ringkasan slip
export function lookupCustomer(phone) {
  return apiRequest("/customers/lookup", { query: { phone } })
}
