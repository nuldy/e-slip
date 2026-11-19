import { useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router"
import { AuthLayout } from "@/layouts/AuthLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"
import { ChevronRight, Loader2, Store } from "lucide-react"

function StoreOption({ storeCode, active, pending, disabled, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
        active ? "border-primary bg-primary/5" : "border-input bg-card hover:bg-muted/40"
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Store className="size-5" />
      </span>
      <span className="flex-1 text-sm font-semibold text-foreground">Toko {storeCode}</span>
      {active && (
        <Badge variant="secondary" className="font-normal">
          Aktif
        </Badge>
      )}
      {pending ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : (
        <ChevronRight className="size-4 text-muted-foreground" />
      )}
    </button>
  )
}

export function StoreSelectPage() {
  const { user, selectStore, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [pendingStore, setPendingStore] = useState(null)
  const [error, setError] = useState("")

  const stores = user.stores ?? []
  const switching = Boolean(user.store_code)

  if (switching && stores.length <= 1) {
    return <Navigate to="/slips" replace />
  }

  // Ganti toko kembali ke daftar slip toko baru; pilihan pertama setelah login kembali ke tujuan awal
  async function handleSelect(storeCode) {
    if (storeCode === user.store_code) {
      navigate("/slips")
      return
    }

    setError("")
    setPendingStore(storeCode)

    try {
      await selectStore(storeCode)
      navigate(switching ? "/slips" : location.state?.from?.pathname || "/slips", { replace: true })
    } catch (err) {
      setError(err.message || "Toko gagal dipilih")
      setPendingStore(null)
    }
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
          {error && (
            <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
              {error}
            </p>
          )}

          <ul aria-label="Daftar toko" className="flex flex-col gap-2.5">
            {stores.map((store) => (
              <li key={store.store_code}>
                <StoreOption
                  storeCode={store.store_code}
                  active={store.store_code === user.store_code}
                  pending={store.store_code === pendingStore}
                  disabled={Boolean(pendingStore)}
                  onSelect={() => handleSelect(store.store_code)}
                />
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-center gap-3 pt-1">
            {switching && (
              <Link to="/slips" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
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
