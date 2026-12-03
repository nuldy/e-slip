import { Loader2, UserCheck, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/utils/formatters"

function toSummaryText({ slip_count: slipCount, paid_count: paidCount, last_slip_at: lastSlipAt }) {
  const paid = paidCount > 0 ? ` (${paidCount} lunas)` : ""
  return `Pelanggan lama · ${slipCount} slip${paid} · terakhir ${formatDate(lastSlipAt.slice(0, 10))}`
}

/**
 * Hasil pencarian no HP di bawah field No HP. Gagal memuat tidak menghalangi pembuatan slip.
 *
 * @param {object} props
 * @param {object} props.lookup - Hasil useCustomerLookup
 * @param {string[]} props.filledFields - Field yang masih berisi data dari slip sebelumnya, mis. ["nama", "alamat"]
 * @param {() => void} props.onClear - Mengosongkan field yang diisi otomatis
 * @param {() => void} props.onApply - Mengisi ulang nama dan alamat dari slip sebelumnya
 * @param {() => void} props.onRetry
 */
export function CustomerLookupNote({ lookup, filledFields, onClear, onApply, onRetry }) {
  if (lookup.status === "loading") {
    return (
      <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        Mencari data pelanggan...
      </p>
    )
  }

  if (lookup.status === "new") {
    return (
      <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <UserPlus className="size-3.5" />
        Nomor baru, belum pernah dipakai di E-Slip.
      </p>
    )
  }

  if (lookup.status === "error") {
    return (
      <p role="status" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        Data pelanggan gagal dimuat. Isi manual atau
        <Button type="button" variant="link" size="xs" onClick={onRetry} className="h-auto cursor-pointer p-0 text-xs">
          coba lagi
        </Button>
      </p>
    )
  }

  if (lookup.status !== "found") return null

  const filledText = filledFields.join(" dan ")

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm">
      <div className="flex min-w-0 items-start gap-2">
        <UserCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-medium text-foreground">{toSummaryText(lookup.summary)}</p>
          {filledText && (
            <p className="text-xs text-muted-foreground first-letter:uppercase">{filledText} diisi dari slip sebelumnya.</p>
          )}
        </div>
      </div>
      {filledText ? (
        <Button type="button" variant="outline" size="xs" onClick={onClear} className="cursor-pointer">
          Kosongkan
        </Button>
      ) : (
        <Button type="button" variant="outline" size="xs" onClick={onApply} className="cursor-pointer">
          Pakai data ini
        </Button>
      )}
    </div>
  )
}
