import { Navigate, Outlet } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { getDivisionConfig, getUserDivision } from "@/utils/division"

// Menu divisi lain diarahkan ke beranda divisi user; backend tetap menolak aksesnya
export function DivisionRoute({ divisions }) {
  const { user } = useAuth()
  const userDivision = getUserDivision(user)

  if (!divisions.includes(userDivision)) {
    return <Navigate to={getDivisionConfig(userDivision).listPath} replace />
  }

  return <Outlet />
}
