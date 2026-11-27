import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { StoreRoute } from "@/components/auth/StoreRoute"
import { LoadingState } from "@/components/common/LoadingState"
import { useAuth } from "@/hooks/useAuth"
import { MainLayout } from "@/layouts/MainLayout"
import { LoginPage } from "@/pages/LoginPage"
import { SlipListPage } from "@/pages/SlipListPage"
import { SlipFormPage } from "@/pages/SlipFormPage"
import { SlipDetailPage } from "@/pages/SlipDetailPage"
import { isSupervisor } from "@/utils/user"

// Halaman Pilih Toko hanya dibuka akun multi-toko, jadi dimuat terpisah agar bundle utama tidak bertambah
const StoreSelectPage = lazy(() =>
  import("@/pages/StoreSelectPage").then((module) => ({ default: module.StoreSelectPage }))
)

export function App() {
  const { user, activeStore } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route
          path="/pilih-toko"
          element={
            <Suspense fallback={<LoadingState label="Memuat daftar toko..." className="min-h-screen" />}>
              <StoreSelectPage />
            </Suspense>
          }
        />

        <Route element={<StoreRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/slips" element={<SlipListPage />} />
            <Route
              path="/slips/new"
              element={isSupervisor(user) ? <Navigate to="/slips" replace /> : <SlipFormPage key={activeStore} />}
            />
            <Route path="/slips/:slipNumber" element={<SlipDetailPage />} />
            <Route path="/fresh/slips" element={<SlipListPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/slips" replace />} />
    </Routes>
  )
}
