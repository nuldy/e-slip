import { useCallback, useEffect, useMemo, useState } from "react"
import { AuthContext } from "@/context/authContext"
import * as authService from "@/services/authService"
import { setUnauthorizedHandler } from "@/services/apiClient"
import { getActiveStore, setActiveStore as setStoredActiveStore } from "@/services/tokenStorage"

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => ({
    status: authService.hasSession() ? "loading" : "anonymous",
    user: null,
  }))
  const [activeStore, setActiveStoreState] = useState(() => getActiveStore())

  const syncActiveStore = useCallback((user) => {
    if (!user) {
      setActiveStoreState(null)
      setStoredActiveStore(null)
      return
    }

    const userStores = Array.isArray(user.stores) && user.stores.length > 0
      ? user.stores
      : (user.store_code ? [user.store_code] : [])

    const saved = getActiveStore()
    const matched = userStores.find(
      (s) => s.toUpperCase() === saved?.toUpperCase() ||
             s.replace(/^STORE-/i, '').toUpperCase() === saved?.replace(/^STORE-/i, '').toUpperCase()
    )
    const selected = matched || user.store_code || userStores[0] || null

    setActiveStoreState(selected)
    setStoredActiveStore(selected)
  }, [])

  const changeActiveStore = useCallback((storeCode) => {
    setActiveStoreState(storeCode)
    setStoredActiveStore(storeCode)
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setActiveStoreState(null)
    setSession({ status: "anonymous", user: null })
  }, [])

  const expireSession = useCallback(() => {
    authService.clearSession()
    setSession((prev) => (prev.status === "anonymous" ? prev : { status: "anonymous", user: null, sessionExpired: true }))
  }, [])

  const login = useCallback(async (username, password) => {
    const user = await authService.login(username, password)
    syncActiveStore(user)
    setSession({ status: "authenticated", user })
    return user
  }, [syncActiveStore])

  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    return () => setUnauthorizedHandler(null)
  }, [expireSession])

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
      login,
      logout,
    }),
    [session, activeStore, changeActiveStore, login, logout]
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
