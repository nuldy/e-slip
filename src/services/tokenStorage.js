const TOKEN_KEY = "token"
const ACTIVE_STORE_KEY = "active_store_code"

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ACTIVE_STORE_KEY)
}

export function getActiveStore() {
  return localStorage.getItem(ACTIVE_STORE_KEY)
}

export function setActiveStore(storeCode) {
  if (storeCode) {
    localStorage.setItem(ACTIVE_STORE_KEY, storeCode)
  } else {
    localStorage.removeItem(ACTIVE_STORE_KEY)
  }
}
