export function getUserStores(user) {
  if (Array.isArray(user?.stores) && user.stores.length > 0) return user.stores
  return user?.store_code ? [user.store_code] : []
}

export function isSameStore(a, b) {
  if (!a || !b) return false
  return a.replace(/^STORE-/i, "").toUpperCase() === b.replace(/^STORE-/i, "").toUpperCase()
}

export function getHomePath(user) {
  return user?.division === "FRESH" ? "/fresh/slips" : "/slips"
}

// Role diatur di Mini Apps: sales membuat E-Slip, SPV menyetujui E-Slip yang butuh persetujuan
export function isSupervisor(user) {
  return user?.role === "spv"
}
