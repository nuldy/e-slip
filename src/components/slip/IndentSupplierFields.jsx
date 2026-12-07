import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ChevronDown, Plus, Trash2 } from "lucide-react"

// Satu baris per item indent; item dipilih dari item slip (tanpa ongkos kirim) dan tidak bisa dipilih dua kali
export function IndentSupplierFields({ items, entries, today, onChange, onAdd, onRemove }) {
  const canAddRow = items.length > 1 && entries.length < items.length

  return (
    <div className="flex flex-col gap-3">
      {entries.map((entry, index) => {
        const fieldId = (name) => `indent-${entry.key}-${name}`
        const takenSkus = entries.filter((_, i) => i !== index).map((other) => other.sku)
        const options = items.filter((item) => !takenSkus.includes(item.sku))
        const singleItem = items.length === 1 ? items[0] : null

        return (
          <div key={entry.key} className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
            <div className="flex flex-col gap-2">
              <div className="flex min-h-6 items-center justify-between gap-2">
                <Label htmlFor={items.length > 1 ? fieldId("item") : undefined}>Barang inden</Label>
                {index > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Hapus barang inden ke-${index + 1}`}
                    onClick={() => onRemove(index)}
                    className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">Tambahkan barang terlebih dahulu.</p>
              ) : singleItem ? (
                <p className="text-sm">
                  <span className="font-medium text-foreground">{singleItem.item_name}</span>
                  <span className="font-mono text-xs text-muted-foreground"> · {singleItem.sku}</span>
                </p>
              ) : (
                <div className="relative">
                  <select
                    id={fieldId("item")}
                    value={entry.sku}
                    onChange={(e) => onChange(index, "sku", e.target.value)}
                    required
                    className="h-9 w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-input bg-card py-1 pr-8 pl-2.5 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
                  >
                    <option value="" disabled>
                      Pilih barang yang diinden
                    </option>
                    {options.map((item) => (
                      <option key={item.sku} value={item.sku}>
                        {`${item.item_name} · ${item.sku}`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={fieldId("pic")}>PIC Supplier</Label>
                <Input
                  id={fieldId("pic")}
                  type="text"
                  placeholder="Nama PIC"
                  maxLength={100}
                  value={entry.supplierPic}
                  onChange={(e) => onChange(index, "supplierPic", e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={fieldId("contact")}>
                  Kontak Supplier <span className="font-normal text-muted-foreground">(opsional)</span>
                </Label>
                <Input
                  id={fieldId("contact")}
                  type="tel"
                  placeholder="08xxxxxxxxxx"
                  maxLength={20}
                  value={entry.supplierContact}
                  onChange={(e) => onChange(index, "supplierContact", e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={fieldId("date")}>Tanggal Datang</Label>
                <Input
                  id={fieldId("date")}
                  type="date"
                  min={today}
                  value={entry.arrivalDate}
                  onChange={(e) => onChange(index, "arrivalDate", e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
        )
      })}

      {canAddRow && (
        <Button type="button" variant="outline" size="sm" onClick={onAdd} className="cursor-pointer gap-1.5 self-start">
          <Plus className="size-4" />
          Tambah barang inden
        </Button>
      )}
    </div>
  )
}
