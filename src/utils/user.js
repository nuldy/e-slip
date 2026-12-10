import { getDivisionConfig, getUserDivision } from "@/utils/division"

export function getUserStores(user) {
  if (Array.isArray(user?.stores) && user.stores.length > 0) return user.stores
  return user?.store_code ? [user.store_code] : []
}

export function isSameStore(a, b) {
  if (!a || !b) return false
  return a.replace(/^STORE-/i, "").toUpperCase() === b.replace(/^STORE-/i, "").toUpperCase()
}

export function getStoreName(user, storeCode) {
  return user?.store_names?.[storeCode] ?? null
}

// Nama toko tampil bersama kodenya; selama nama belum tersimpan di E-Slip cukup kode toko
export function getStoreLabel(user, storeCode) {
  const storeName = getStoreName(user, storeCode)
  return storeName ? `${storeName} · ${storeCode}` : storeCode
}

export function getHomePath(user) {
  return getDivisionConfig(getUserDivision(user)).listPath
}

// Role diatur di Mini Apps: sales membuat E-Slip, SPV menyetujui E-Slip yang butuh persetujuan
export function isSupervisor(user) {
  return user?.role === "spv"
}
