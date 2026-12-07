import { Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatRupiah } from "@/utils/formatters"
import { estimateSubtotal } from "@/utils/slip"

export function VoucherLineRow({ voucher, onQuantityChange, onRemove }) {
  return (
    <tr className="border-t align-middle">
      <td className="px-3 py-2">
        <p className="font-medium text-foreground">{voucher.item_name}</p>
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs text-muted-foreground">{voucher.sku}</p>
          <Badge variant="secondary" className="font-normal">
            Voucher
          </Badge>
        </div>
      </td>
      <td className="px-3 py-2 text-right font-medium">{formatRupiah(voucher.effective_price)}</td>
      <td className="px-3 py-2">
        <Input
          aria-label={`Qty ${voucher.item_name}`}
          type="number"
          min={1}
          step={1}
          value={voucher.quantity}
          onChange={(e) => onQuantityChange(e.target.value)}
          className="h-9"
        />
      </td>
      <td className="px-3 py-2 text-right font-semibold">{formatRupiah(estimateSubtotal(voucher))}</td>
      <td className="px-3 py-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Hapus ${voucher.item_name}`}
          onClick={onRemove}
          className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </td>
    </tr>
  )
}
