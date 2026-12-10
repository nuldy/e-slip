import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Nilai disimpan sebagai string agar input boleh kosong saat sedang diketik; dirapikan ke batas min/max saat blur
export function QuantityStepper({ value, min = 0, max, label, disabled, onChange }) {
  const quantity = Number(value) || 0

  function commit(next) {
    onChange(String(Math.min(max, Math.max(min, next))))
  }

  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={() => commit(quantity - 1)}
        disabled={disabled || quantity <= min}
        aria-label={`Kurangi ${label}`}
        className="cursor-pointer"
      >
        <Minus className="size-4" />
      </Button>
      <Input
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, String(Math.max(max, 1)).length + 1))}
        onBlur={() => commit(quantity)}
        disabled={disabled}
        aria-label={label}
        className="h-8 w-12 text-center"
      />
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={() => commit(quantity + 1)}
        disabled={disabled || quantity >= max}
        aria-label={`Tambah ${label}`}
        className="cursor-pointer"
      >
        <Plus className="size-4" />
      </Button>
    </div>
  )
}
