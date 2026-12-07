import { Link, Navigate, useLocation, useNavigate } from "react-router"
import { AuthLayout } from "@/layouts/AuthLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { StoreAccessNotice } from "@/components/layout/StoreAccessNotice"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"
import { getLastStore } from "@/services/tokenStorage"
import { getHomePath, getStoreName, getUserStores, isSameStore } from "@/utils/user"
import { ChevronRight, Store } from "lucide-react"

function StoreOption({ storeCode, storeName, label, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        label ? "border-primary bg-primary/5" : "border-input bg-card hover:bg-muted/40"
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Store className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-foreground">{storeName ?? `Toko ${storeCode}`}</span>
        {storeName && <span className="text-xs text-muted-foreground">Kode toko {storeCode}</span>}
      </span>
      {label && (
        <Badge variant="secondary" className="font-normal">
          {label}
        </Badge>
      )}
      <ChevronRight className="size-4 text-muted-foreground" />
    </button>
  )
}

export function StoreSelectPage() {
  const { user, activeStore, setActiveStore, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const stores = getUserStores(user)
  const homePath = getHomePath(user)
  const switching = Boolean(activeStore)
  const markedStore = switching ? activeStore : getLastStore()
  const markLabel = switching ? "Aktif" : "Terakhir dipakai"

  if (stores.length <= 1) {
    return <Navigate to={homePath} replace />
  }

  // Ganti toko kembali ke daftar slip toko baru; pilihan pertama setelah login kembali ke tujuan awal
  function handleSelect(storeCode) {
    if (!isSameStore(storeCode, activeStore)) setActiveStore(storeCode)
    navigate(switching ? homePath : location.state?.from ?? homePath, { replace: true })
  }

  return (
    <AuthLayout>
      <div className="mb-6 flex flex-col items-center justify-center text-center">
        <div className="mb-3 flex size-16 items-center justify-center rounded-2xl border bg-card p-3 shadow-sm ring-1 ring-foreground/5">
          <img src="/transmartlogo.png" alt="Transmart" className="size-10 object-contain" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">E-Slip</h1>
        <p className="mt-1 text-sm text-muted-foreground">Pesan di lapangan, bayar di kasir</p>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-xl font-bold">{switching ? "Ganti Toko" : "Pilih Toko"}</CardTitle>
          <CardDescription>
            Halo, {user.name || user.username}. Akun Anda terdaftar di {stores.length} toko. Pilih toko tempat Anda
            bertugas.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <StoreAccessNotice />

          <ul aria-label="Daftar toko" className="flex flex-col gap-2.5">
            {stores.map((store) => (
              <li key={store}>
                <StoreOption
                  storeCode={store}
                  storeName={getStoreName(user, store)}
                  label={isSameStore(store, markedStore) ? markLabel : null}
                  onSelect={() => handleSelect(store)}
                />
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-center gap-3 pt-1">
            {switching && (
              <Link to={homePath} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Kembali ke daftar E-Slip
              </Link>
            )}
            <p className="text-sm text-muted-foreground">
              Bukan akun Anda?{" "}
              <button type="button" onClick={logout} className="cursor-pointer font-medium text-destructive hover:underline">
                Keluar
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
