import { useCallback, useEffect, useMemo, useState } from "react"
import { AuthContext } from "@/context/authContext"
import * as authService from "@/services/authService"
import { setStoreAccessDeniedHandler, setUnauthorizedHandler } from "@/services/apiClient"
import { getActiveStore, setActiveStore as setStoredActiveStore } from "@/services/tokenStorage"
import { getUserStores, isSameStore } from "@/utils/user"

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => ({
    status: authService.hasSession() ? "loading" : "anonymous",
    user: null,
  }))
  const [activeStore, setActiveStoreState] = useState(() => getActiveStore())
  const [storeNotice, setStoreNotice] = useState(null)

  // Toko tersimpan dipakai lagi bila masih berlaku; bila tidak, akun multi-toko memilih ulang di halaman Pilih Toko
  const syncActiveStore = useCallback((user) => {
    const stores = getUserStores(user)
    const saved = getActiveStore()
    const matched = stores.find((store) => isSameStore(store, saved))
    const selected = matched || (stores.length === 1 ? stores[0] : null)

    setActiveStoreState(selected)
    setStoredActiveStore(selected)
    setStoreNotice(saved && !matched ? { revokedStore: saved, activeStore: selected } : null)
  }, [])

  const changeActiveStore = useCallback((storeCode) => {
    setActiveStoreState(storeCode)
    setStoredActiveStore(storeCode)
    setStoreNotice(null)
  }, [])

  const dismissStoreNotice = useCallback(() => setStoreNotice(null), [])

  const logout = useCallback(() => {
    authService.logout()
    setStoredActiveStore(null)
    setActiveStoreState(null)
    setStoreNotice(null)
    setSession({ status: "anonymous", user: null })
  }, [])

  // Toko aktif dicabut di tengah sesi: muat ulang daftar toko agar syncActiveStore memindahkan ke toko yang masih berlaku
  const recoverStoreAccess = useCallback((rejectedStore) => {
    if (rejectedStore !== getActiveStore()) return
    authService
      .getProfile()
      .then((user) => {
        syncActiveStore(user)
        setSession((prev) => (prev.status === "authenticated" ? { ...prev, user } : prev))
      })
      .catch(() => {})
  }, [syncActiveStore])

  const expireSession = useCallback(() => {
    authService.clearSession()
    setSession((prev) => (prev.status === "anonymous" ? prev : { status: "anonymous", user: null, sessionExpired: true }))
  }, [])

  // Setiap login, akun multi-toko memilih toko dulu di halaman Pilih Toko; akun satu toko langsung memakai tokonya
  const login = useCallback(async (username, password) => {
    const user = await authService.login(username, password)
    const stores = getUserStores(user)
    const store = stores.length === 1 ? stores[0] : null

    setActiveStoreState(store)
    setStoredActiveStore(store)
    setStoreNotice(null)
    setSession({ status: "authenticated", user })
    return user
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    return () => setUnauthorizedHandler(null)
  }, [expireSession])

  useEffect(() => {
    setStoreAccessDeniedHandler(recoverStoreAccess)
    return () => setStoreAccessDeniedHandler(null)
  }, [recoverStoreAccess])

  useEffect(() => {
    if (!authService.hasSession()) return

    let active = true
    authService
      .getProfile()
      .then((user) => {
        if (active) {
          syncActiveStore(user)
          setSession({ status: "authenticated", user })
        }
      })
      .catch(() => {
        // 401 sudah ditangani unauthorized handler; error lain (mis. server mati) → minta login ulang
        if (active) {
          setActiveStoreState(null)
          setSession((prev) => (prev.status === "anonymous" ? prev : { status: "anonymous", user: null }))
        }
      })

    return () => {
      active = false
    }
  }, [syncActiveStore])

  const value = useMemo(
    () => ({
      ...session,
      activeStore,
      setActiveStore: changeActiveStore,
      storeNotice,
      dismissStoreNotice,
      login,
      logout,
    }),
    [session, activeStore, changeActiveStore, storeNotice, dismissStoreNotice, login, logout]
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
