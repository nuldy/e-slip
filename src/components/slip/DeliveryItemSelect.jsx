import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/utils/formatters"
import { ChevronDown } from "lucide-react"

function getPlaceholder({ loading, error, empty }) {
  if (loading) return "Memuat ongkos kirim..."
  if (error) return "Ongkos kirim gagal dimuat"
  if (empty) return "Tidak ada item ongkos kirim"
  return "Pilih sesuai jarak alamat"
}

// Dropdown native agar nyaman di HP; gaya mengikuti komponen Input
export function DeliveryItemSelect({ id, items, loading, error, onRetry, value, onChange, required }) {
  const empty = !loading && !error && items.length === 0

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={loading || Boolean(error) || empty}
          required={required}
          className="h-9 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-input bg-card py-1 pr-8 pl-2.5 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
        >
          <option value="" disabled>
            {getPlaceholder({ loading, error, empty })}
          </option>
          {items.map((item) => (
            <option key={item.sku} value={item.sku}>
              {`${item.item_name} · ${formatRupiah(item.effective_price)}`}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
          <span>{error.message}</span>
          <Button type="button" variant="outline" size="xs" onClick={onRetry} className="cursor-pointer">
            Coba lagi
          </Button>
        </div>
      )}

      {empty && (
        <p className="text-sm text-muted-foreground">
          Toko ini belum punya item ongkos kirim (department 73). E-Slip tetap bisa disimpan tanpa ongkos kirim.
        </p>
      )}
    </div>
  )
}
