import { getActiveStore, getToken } from "@/services/tokenStorage"

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api/eslip/v1"

let unauthorizedHandler = null
let storeAccessDeniedHandler = null

export class ApiError extends Error {
  constructor(message, { status, code, cause } = {}) {
    super(message, { cause })
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export function setStoreAccessDeniedHandler(handler) {
  storeAccessDeniedHandler = handler
}

function buildUrl(path, query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, value)
    }
  }
  const queryString = params.toString()
  return `${API_BASE_URL}${path}${queryString ? `?${queryString}` : ""}`
}

// responseType "blob" untuk unduhan file seperti invoice PDF
export async function apiRequest(path, { method = "GET", body, query, auth = true, storeCode, responseType = "json" } = {}) {
  const headers = {}
  if (body !== undefined) headers["Content-Type"] = "application/json"

  const token = auth ? getToken() : null
  if (token) {
    headers.Authorization = `Bearer ${token}`
    const activeStore = storeCode || getActiveStore()
    if (activeStore) {
      headers["X-Store-Code"] = activeStore
    }
  }

  let response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    throw new ApiError(
      "Gagal terhubung ke server backend. Pastikan server backend sedang berjalan.",
      { code: "NETWORK_ERROR", cause: error }
    )
  }

  if (responseType === "blob" && response.ok) {
    return response.blob()
  }

  const result = await response.json().catch(() => null)

  if (!response.ok || !result?.success) {
    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler()
    }
    if (result?.code === "STORE_ACCESS_DENIED" && storeAccessDeniedHandler) {
      storeAccessDeniedHandler(headers["X-Store-Code"])
    }
    throw new ApiError(result?.message || `Request gagal (${response.status})`, {
      status: response.status,
      code: result?.code,
    })
  }

  return result.data
}
