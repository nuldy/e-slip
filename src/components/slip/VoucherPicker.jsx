import { useEffect, useId, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { formatRupiah } from "@/utils/formatters"
import { Plus, Search } from "lucide-react"

function matchesKeyword(voucher, keyword) {
  return voucher.sku.toLowerCase().includes(keyword) || voucher.item_name.toLowerCase().includes(keyword)
}

// Voucher toko slip sudah dimuat bersama opsi persetujuan, jadi pencarian cukup di sisi klien
export function VoucherPicker({ vouchers, onSelect, selectedQuantities = {} }) {
  const listboxId = useId()
  const containerRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  const keyword = search.trim().toLowerCase()
  const items = keyword ? vouchers.filter((voucher) => matchesKeyword(voucher, keyword)) : vouchers
  const highlighted = Math.min(activeIndex, items.length - 1)

  useEffect(() => {
    if (!open) return
    function handlePointerDown(e) {
      if (!containerRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [open])

  function choose(voucher) {
    onSelect(voucher)
    setSearch("")
    setActiveIndex(0)
  }

  function handleKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setOpen(true)
      setActiveIndex(Math.min(highlighted + 1, items.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex(Math.max(highlighted - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (open && items[highlighted]) choose(items[highlighted])
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-label="Cari voucher"
        placeholder="Cari SKU atau nama voucher, lalu klik untuk menambahkan"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setActiveIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        className="pl-8"
      />

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              {keyword ? `Tidak ada voucher yang cocok dengan "${search.trim()}"` : "Tidak ada voucher untuk barang di E-Slip ini."}
            </p>
          ) : (
            items.map((voucher, index) => {
              const inSlip = selectedQuantities[voucher.sku]
              return (
                <div
                  key={voucher.sku}
                  role="option"
                  aria-selected={index === highlighted}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(voucher)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm",
                    index === highlighted && "bg-muted"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{voucher.item_name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{voucher.sku}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {inSlip && (
                      <Badge variant="secondary" className="font-normal">
                        {inSlip} di slip
                      </Badge>
                    )}
                    <p className="font-semibold text-foreground">{formatRupiah(voucher.effective_price)}</p>
                    <Plus className="size-4 text-muted-foreground" />
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
