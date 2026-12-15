import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { formatRupiah } from "@/utils/formatters"
import { INSURANCE_NUMBER_MAX_LENGTH, isValidInsuranceNumber, toInsuranceNumberKey } from "@/utils/insurance"
import { Plus, ShieldOff, Trash2, X } from "lucide-react"

// Satu input nomor per unit (1 unit = 1 polis); nomor yang juga dipakai unit lain di slip ditandai.
// SPV bisa menghapus unit (minimal 1 tersisa; hapus semua lewat tombol hapus asuransi) dan menambahkannya lagi sampai qty barang.
function InsuranceNumberInputs({ insuredItemName, unitNumbers, totalUnits, onChange, optional, duplicateKeys, onRemoveUnit, onAddUnit }) {
  const multiUnit = unitNumbers.length > 1
  const filledCount = unitNumbers.filter(isValidInsuranceNumber).length
  const placeholder = optional ? (multiUnit ? "Bisa diisi SPV" : "No. asuransi (bisa diisi SPV)") : "No. asuransi"
  const partial = unitNumbers.length < totalUnits

  return (
    <div className="mt-1.5 flex flex-col gap-1.5">
      {multiUnit && (
        <p className="text-xs text-muted-foreground">
          No. asuransi per unit · {filledCount}/{unitNumbers.length} terisi
        </p>
      )}
      <div className={multiUnit ? "grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-1.5" : undefined}>
        {unitNumbers.map((number, unitIndex) => {
          const duplicate = duplicateKeys.has(toInsuranceNumberKey(number))
          return (
            <div key={unitIndex} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                {multiUnit && <span className="w-11 shrink-0 text-xs text-muted-foreground">Unit {unitIndex + 1}</span>}
                <Input
                  aria-label={multiUnit ? `Nomor asuransi unit ${unitIndex + 1} untuk ${insuredItemName}` : `Nomor asuransi untuk ${insuredItemName}`}
                  placeholder={placeholder}
                  maxLength={INSURANCE_NUMBER_MAX_LENGTH}
                  value={number}
                  onChange={(e) => onChange(unitIndex, e.target.value)}
                  required={!optional}
                  aria-invalid={duplicate || undefined}
                  className={cn("h-8 font-mono placeholder:font-sans", !multiUnit && "max-w-48")}
                />
                {onRemoveUnit && multiUnit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Hapus asuransi unit ${unitIndex + 1} untuk ${insuredItemName}`}
                    title="Hapus unit ini dari asuransi"
                    onClick={() => onRemoveUnit(unitIndex)}
                    className="cursor-pointer text-muted-foreground hover:text-destructive"
                  >
                    <X />
                  </Button>
                )}
              </div>
              {duplicate && <p className="text-xs text-destructive">Nomor ini dipakai lebih dari sekali</p>}
            </div>
          )
        })}
      </div>
      {partial && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">
            {unitNumbers.length} dari {totalUnits} unit diasuransikan
          </p>
          {onAddUnit && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              aria-label={`Tambah unit asuransi untuk ${insuredItemName}`}
              onClick={onAddUnit}
              className="cursor-pointer"
            >
              <Plus />
              Tambah unit
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

// Asuransi otomatis: qty = unit yang diasuransikan; tombol hapus dan atur unit hanya ada bila diberi handler-nya (SPV)
export function InsuranceItemRow({
  line,
  subtotal,
  insuredItemName,
  onRemove,
  unitNumbers,
  totalUnits,
  onInsuranceNumberChange,
  insuranceNumberOptional = false,
  duplicateKeys,
  onRemoveUnit,
  onAddUnit,
}) {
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
        <InsuranceNumberInputs
          insuredItemName={insuredItemName}
          unitNumbers={unitNumbers}
          totalUnits={totalUnits}
          onChange={onInsuranceNumberChange}
          optional={insuranceNumberOptional}
          duplicateKeys={duplicateKeys}
          onRemoveUnit={onRemoveUnit}
          onAddUnit={onAddUnit}
        />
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
