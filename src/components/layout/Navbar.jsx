import { useState } from "react"
import { Link, useMatch, useNavigate } from "react-router"
import { Button } from "@/components/ui/button"
import { Badge, badgeVariants } from "@/components/ui/badge"
import { ChangeStoreDialog } from "@/components/layout/ChangeStoreDialog"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"
import { getHomePath, getUserStores, isSupervisor } from "@/utils/user"
import { ArrowLeftRight, FileText, LogOut, Store, User } from "lucide-react"

// Akun multi-toko berpindah toko lewat badge toko; akun satu toko hanya melihat tokonya
function StoreBadge({ storeCode, switchable, onSwitch }) {
  if (switchable) {
    return (
      <Link
        to="/pilih-toko"
        onClick={onSwitch}
        title="Ganti toko"
        aria-label={`Ganti toko, toko aktif ${storeCode}`}
        className={cn(badgeVariants({ variant: "secondary" }), "gap-1 font-normal text-xs")}
      >
        <Store className="size-3" />
        {storeCode}
        <ArrowLeftRight className="size-3" />
      </Link>
    )
  }

  return (
    <Badge variant="secondary" className="gap-1 font-normal text-xs">
      <Store className="size-3" />
      {storeCode}
    </Badge>
  )
}

export function Navbar() {
  const { user, activeStore, logout } = useAuth()
  const navigate = useNavigate()
  const isCreatingSlip = Boolean(useMatch("/slips/new"))
  const [confirmOpen, setConfirmOpen] = useState(false)

  const homePath = getHomePath(user)

  // Isian form E-Slip hilang saat pindah ke halaman Ganti Toko, jadi dari form perlu konfirmasi dulu
  function handleSwitchStore(e) {
    if (!isCreatingSlip) return
    e.preventDefault()
    setConfirmOpen(true)
  }

  function confirmSwitchStore() {
    setConfirmOpen(false)
    navigate("/pilih-toko")
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-card shadow-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link to={homePath} className="flex items-center gap-2.5 transition-opacity hover:opacity-90">
            <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-brand-foreground shadow-xs">
              <FileText className="size-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground">E-SLIP</span>
          </Link>

          {/* Division Badge jika ada */}
          {user?.division && (
            <Badge
              variant={user.division === "FRESH" ? "default" : "secondary"}
              className={user.division === "FRESH" ? "bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold px-2" : "text-xs font-medium px-2"}
            >
              {user.division}
            </Badge>
          )}

          {activeStore && (
            <StoreBadge
              storeCode={activeStore}
              switchable={getUserStores(user).length > 1}
              onSwitch={handleSwitchStore}
            />
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground">
              <User className="size-3.5 text-foreground" />
              <span className="font-semibold text-foreground">{user.name || user.username}</span>
              {isSupervisor(user) && (
                <Badge variant="secondary" className="px-1.5 text-[10px] font-semibold">
                  SPV
                </Badge>
              )}
            </div>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer gap-1.5"
          >
            <LogOut className="size-4" />
            <span>Keluar</span>
          </Button>
        </div>
      </div>

      <ChangeStoreDialog open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={confirmSwitchStore} />
    </header>
  )
}
