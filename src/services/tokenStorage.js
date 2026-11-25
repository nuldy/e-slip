const TOKEN_KEY = "token"
const ACTIVE_STORE_KEY = "active_store_code"
const LAST_STORE_KEY = "last_store_code"

// Toko aktif dipegang per tab: tab lain yang mengganti toko tidak mengubah toko yang dikirim tab ini
let activeStore = localStorage.getItem(ACTIVE_STORE_KEY)

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function getActiveStore() {
  return activeStore
}

export function setActiveStore(storeCode) {
  activeStore = storeCode || null
  if (storeCode) {
    localStorage.setItem(ACTIVE_STORE_KEY, storeCode)
    localStorage.setItem(LAST_STORE_KEY, storeCode)
  } else {
    localStorage.removeItem(ACTIVE_STORE_KEY)
  }
}

export function getLastStore() {
  return localStorage.getItem(LAST_STORE_KEY)
}
