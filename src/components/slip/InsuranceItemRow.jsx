import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatRupiah } from "@/utils/formatters"
import { Plus, ShieldOff, Trash2 } from "lucide-react"

// Asuransi otomatis: qty mengikuti barang di atasnya; tombol hapus hanya ada bila diberi onRemove (persetujuan SPV)
export function InsuranceItemRow({ line, subtotal, insuredItemName, onRemove }) {
  return (
    <tr className="border-t align-middle">
      <td className="px-3 py-2">
        <p className="font-medium text-foreground">{line.item_name}</p>
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs text-muted-foreground">{line.sku}</p>
          <Badge variant="secondary" className="font-normal">
            Asuransi
          </Badge>
        </div>
      </td>
      <td className="px-3 py-2 text-right">
        <p className="font-medium">{formatRupiah(line.effective_price)}</p>
        {line.discount_price !== null && (
          <p className="text-xs text-muted-foreground line-through">{formatRupiah(line.original_price)}</p>
        )}
      </td>
      <td className="px-3 py-2">
        <Input aria-label={`Qty ${line.item_name}`} type="number" value={line.quantity} disabled className="h-9" />
      </td>
      <td className="px-3 py-2 text-right font-semibold">{formatRupiah(subtotal)}</td>
      <td className="px-3 py-2">
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Hapus asuransi untuk ${insuredItemName}`}
            title="Hapus asuransi"
            onClick={onRemove}
            className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </td>
    </tr>
  )
}

// Pengganti baris asuransi yang dihapus, agar asuransinya bisa ditambahkan lagi
export function InsuranceRemovedRow({ insuredItemName, onRestore }) {
  return (
    <tr className="border-t bg-muted/30">
      <td colSpan={5} className="px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <ShieldOff className="size-4" />
            Tanpa asuransi AUM
          </p>
          <Button
            type="button"
            variant="outline"
            size="xs"
            aria-label={`Tambahkan lagi asuransi untuk ${insuredItemName}`}
            onClick={onRestore}
            className="cursor-pointer"
          >
            <Plus />
            Tambahkan lagi
          </Button>
        </div>
      </td>
    </tr>
  )
}
