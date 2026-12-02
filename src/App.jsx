import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { StoreRoute } from "@/components/auth/StoreRoute"
import { DivisionRoute } from "@/components/auth/DivisionRoute"
import { LoadingState } from "@/components/common/LoadingState"
import { useAuth } from "@/hooks/useAuth"
import { MainLayout } from "@/layouts/MainLayout"
import { LoginPage } from "@/pages/LoginPage"
import { SlipListPage } from "@/pages/SlipListPage"
import { SlipFormPage } from "@/pages/SlipFormPage"
import { SlipDetailPage } from "@/pages/SlipDetailPage"
import { DIVISIONS } from "@/utils/division"
import { isSupervisor } from "@/utils/user"

// Halaman Pilih Toko hanya dibuka akun multi-toko, jadi dimuat terpisah agar bundle utama tidak bertambah
const StoreSelectPage = lazy(() =>
  import("@/pages/StoreSelectPage").then((module) => ({ default: module.StoreSelectPage }))
)

// Halaman khusus Fresh dimuat terpisah agar bundle sales elPRO tidak ikut membesar
const FreshSlipFormPage = lazy(() => import("@/pages/FreshSlipFormPage").then((m) => ({ default: m.FreshSlipFormPage })))

function lazyPage(Page, key) {
  return (
    <Suspense fallback={<LoadingState label="Memuat halaman..." />}>
      <Page key={key} />
    </Suspense>
  )
}

export function App() {
  const { user, activeStore } = useAuth()
  const supervisor = isSupervisor(user)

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
            <Route element={<DivisionRoute division={DIVISIONS.ELPRO} />}>
              <Route path="/slips" element={<SlipListPage division={DIVISIONS.ELPRO} />} />
              <Route
                path="/slips/new"
                element={supervisor ? <Navigate to="/slips" replace /> : <SlipFormPage key={activeStore} />}
              />
            </Route>

            <Route element={<DivisionRoute division={DIVISIONS.FRESH} />}>
              <Route path="/fresh/slips" element={<SlipListPage division={DIVISIONS.FRESH} />} />
              <Route
                path="/fresh/slips/new"
                element={supervisor ? <Navigate to="/fresh/slips" replace /> : lazyPage(FreshSlipFormPage, activeStore)}
              />
            </Route>

            <Route path="/slips/:slipNumber" element={<SlipDetailPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/slips" replace />} />
    </Routes>
  )
}
