import { apiRequest } from "@/services/apiClient"

export function getCatalogItems({ search } = {}) {
  return apiRequest("/items", { query: { search } })
}

// Item delivery (department 73) untuk dropdown ongkos kirim
export function getDeliveryItems() {
  return apiRequest("/items/delivery")
}

// Tier asuransi AUM yang tersedia di toko user, untuk pratinjau baris asuransi
export function getInsuranceTiers() {
  return apiRequest("/items/insurance")
}

// Voucher toko aktif beserta cakupannya, untuk form SPV
export function getVouchers() {
  return apiRequest("/items/vouchers")
}
