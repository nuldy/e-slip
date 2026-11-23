import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/useAuth"
import { FileText, LogOut, Store, User } from "lucide-react"

export function Navbar() {
  const { user, activeStore, setActiveStore, logout } = useAuth()

  const stores = Array.isArray(user?.stores) && user.stores.length > 0
    ? user.stores
    : (user?.store_code ? [user.store_code] : [])
  const hasMultipleStores = stores.length > 1

  const homePath = user?.division === "FRESH" ? "/fresh/slips" : "/slips"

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

          {/* Store Selector (jika multi-store) atau Store Badge (jika single-store) */}
          {hasMultipleStores ? (
            <div className="flex items-center gap-1.5 rounded-md border border-input bg-background/80 px-2.5 py-1 shadow-2xs hover:bg-accent transition-colors">
              <Store className="size-3.5 text-muted-foreground shrink-0" />
              <select
                aria-label="Pilih Toko Aktif"
                value={activeStore || user?.store_code || ""}
                onChange={(e) => setActiveStore(e.target.value)}
                className="bg-transparent font-medium text-xs text-foreground focus:outline-none cursor-pointer pr-1"
              >
                {stores.map((s) => (
                  <option key={s} value={s} className="bg-popover text-popover-foreground">
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            (activeStore || user?.store_code) && (
              <Badge variant="secondary" className="gap-1 font-normal text-xs">
                <Store className="size-3" />
                {activeStore || user.store_code}
              </Badge>
            )
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground">
              <User className="size-3.5 text-foreground" />
              <span className="font-semibold text-foreground">{user.name || user.username}</span>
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
    </header>
  )
}
