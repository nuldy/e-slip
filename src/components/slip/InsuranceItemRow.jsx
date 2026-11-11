import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { formatRupiah } from "@/utils/formatters"

// Asuransi wajib: qty mengikuti barang di atasnya dan baris tidak bisa dihapus
export function InsuranceItemRow({ line, subtotal }) {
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
      <td className="px-3 py-2" />
    </tr>
  )
}
