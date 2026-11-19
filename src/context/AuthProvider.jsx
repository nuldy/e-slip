import { useCallback, useEffect, useMemo, useState } from "react"
import { AuthContext } from "@/context/authContext"
import * as authService from "@/services/authService"
import { setStoreRequiredHandler, setUnauthorizedHandler } from "@/services/apiClient"

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => ({
    status: authService.hasSession() ? "loading" : "anonymous",
    user: null,
  }))

  const logout = useCallback(() => {
    authService.logout()
    setSession({ status: "anonymous", user: null })
  }, [])

  const expireSession = useCallback(() => {
    authService.clearSession()
    setSession((prev) => (prev.status === "anonymous" ? prev : { status: "anonymous", user: null, sessionExpired: true }))
  }, [])

  // Toko aktif dikosongkan agar guard route mengarahkan user ke halaman Pilih Toko
  const requireStoreSelection = useCallback(() => {
    setSession((prev) => (prev.user ? { ...prev, user: { ...prev.user, store_code: null } } : prev))
  }, [])

  const login = useCallback(async (username, password) => {
    const user = await authService.login(username, password)
    setSession({ status: "authenticated", user })
  }, [])

  const selectStore = useCallback(async (storeCode) => {
    const user = await authService.selectStore(storeCode)
    setSession({ status: "authenticated", user })
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    setStoreRequiredHandler(requireStoreSelection)
    return () => {
      setUnauthorizedHandler(null)
      setStoreRequiredHandler(null)
    }
  }, [expireSession, requireStoreSelection])

  useEffect(() => {
    if (!authService.hasSession()) return

    let active = true
    authService
      .getProfile()
      .then((user) => {
        if (active) setSession({ status: "authenticated", user })
      })
      .catch(() => {
        // 401 sudah ditangani unauthorized handler; error lain (mis. server mati) → minta login ulang
        if (active) setSession((prev) => (prev.status === "anonymous" ? prev : { status: "anonymous", user: null }))
      })

    return () => {
      active = false
    }
  }, [])

  const value = useMemo(() => ({ ...session, login, logout, selectStore }), [session, login, logout, selectStore])

  return <AuthContext value={value}>{children}</AuthContext>
}
