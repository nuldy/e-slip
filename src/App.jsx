import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { StoreRoute } from "@/components/auth/StoreRoute"
import { LoadingState } from "@/components/common/LoadingState"
import { MainLayout } from "@/layouts/MainLayout"
import { LoginPage } from "@/pages/LoginPage"
import { SlipListPage } from "@/pages/SlipListPage"
import { SlipFormPage } from "@/pages/SlipFormPage"
import { SlipDetailPage } from "@/pages/SlipDetailPage"

// Halaman Pilih Toko hanya dibuka akun multi-toko, jadi dimuat terpisah agar bundle utama tidak bertambah
const StoreSelectPage = lazy(() =>
  import("@/pages/StoreSelectPage").then((module) => ({ default: module.StoreSelectPage }))
)

export function App() {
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
            <Route path="/slips/new" element={<SlipFormPage />} />
            <Route path="/slips/:slipNumber" element={<SlipDetailPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/slips" replace />} />
    </Routes>
  )
}
