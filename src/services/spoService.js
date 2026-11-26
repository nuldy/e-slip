import { apiRequest } from "@/services/apiClient"

export function getSpo(spoNumber, storeCode) {
  return apiRequest(`/spo/${encodeURIComponent(spoNumber)}`, { storeCode })
}
