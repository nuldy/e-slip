import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { QuantityStepper } from "@/components/slip/QuantityStepper"
import { formatRupiah } from "@/utils/formatters"

/**
 * Satu baris item booking Fresh: pilih item, atur qty, lihat subtotal.
 *
 * @param {object} props
 * @param {{ id: string, sku: string, quantity: string }} props.row
 * @param {object[]} props.options - Item katalog yang boleh dipilih di baris ini (item di baris lain tidak ikut)
 * @param {number} props.maxQuantity
 */
export function FreshItemRow({ row, index, options, maxQuantity, disabled, canRemove, onChange, onRemove }) {
  const selected = options.find((item) => item.sku === row.sku)
  const quantity = Number(row.quantity) || 0
  const subtotal = selected ? selected.unit_price * quantity : 0

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <label htmlFor={`item-${row.id}`} className="sr-only">
          Item ke-{index + 1}
        </label>
        <NativeSelect
          id={`item-${row.id}`}
          value={row.sku}
          disabled={disabled}
          onChange={(e) => onChange({ ...row, sku: e.target.value })}
        >
          <option value="" disabled>
            Pilih item
          </option>
          {options.map((item) => (
            <option key={item.sku} value={item.sku}>
              {`${item.item_name} · ${formatRupiah(item.unit_price)}`}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <QuantityStepper
          value={row.quantity}
          min={1}
          max={maxQuantity}
          label={`qty item ke-${index + 1}`}
          disabled={disabled}
          onChange={(quantityValue) => onChange({ ...row, quantity: quantityValue })}
        />

        <span className="w-28 text-right text-sm font-semibold text-foreground">{formatRupiah(subtotal)}</span>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onRemove}
          disabled={disabled || !canRemove}
          aria-label={`Hapus item ke-${index + 1}`}
          className="cursor-pointer text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  )
}
