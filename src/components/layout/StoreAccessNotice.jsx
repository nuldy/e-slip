import { Store, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"
import { getStoreLabel } from "@/utils/user"

export function StoreAccessNotice({ className }) {
  const { user, storeNotice, dismissStoreNotice } = useAuth()

  if (!storeNotice) return null

  return (
    <div role="status" className={cn("flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800", className)}>
      <Store className="mt-0.5 size-4 shrink-0" />
      <p className="flex-1">
        Akses ke toko <span className="font-semibold">{getStoreLabel(user, storeNotice.revokedStore)}</span> sudah tidak tersedia.{" "}
        {storeNotice.activeStore ? (
          <>
            Toko aktif dipindah ke <span className="font-semibold">{getStoreLabel(user, storeNotice.activeStore)}</span>.
          </>
        ) : (
          "Pilih toko untuk melanjutkan."
        )}
      </p>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={dismissStoreNotice}
        aria-label="Tutup pemberitahuan"
        className="text-amber-800 hover:bg-amber-100 hover:text-amber-900"
      >
        <X />
      </Button>
    </div>
  )
}
