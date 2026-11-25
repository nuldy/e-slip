import { Navigate, Outlet, useLocation } from "react-router"
import { useAuth } from "@/hooks/useAuth"

// Halaman E-Slip butuh toko aktif; akun multi-toko yang belum memilih diarahkan ke Pilih Toko lalu kembali ke tujuan awal
export function StoreRoute() {
  const { activeStore } = useAuth()
  const location = useLocation()

  if (!activeStore) {
    return <Navigate to="/pilih-toko" replace state={{ from: location }} />
  }

  return <Outlet />
}
