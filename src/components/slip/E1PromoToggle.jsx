import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import { formatPercent } from "@/utils/formatters"

// Chip checkbox promo E1 di baris item; seluruh chip bisa diklik, checkbox tetap menjadi kontrolnya
export function E1PromoToggle({ id, percent, checked, onCheckedChange }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full border px-2 text-xs font-medium whitespace-nowrap transition-colors",
        checked ? "border-primary bg-primary/5 text-primary" : "border-input bg-card text-muted-foreground hover:bg-muted/40"
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="size-3.5"
      />
      E1 −{formatPercent(percent)}
    </label>
  )
}
