import { useState } from "react"
import { Link, useNavigate } from "react-router"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { ItemPicker } from "@/components/slip/ItemPicker"
import { DeliveryItemSelect } from "@/components/slip/DeliveryItemSelect"
import { IndentSupplierFields } from "@/components/slip/IndentSupplierFields"
import { useDeliveryItems } from "@/hooks/useDeliveryItems"
import { createSlip } from "@/services/slipService"
import { formatRupiah, toDateInputValue } from "@/utils/formatters"
import {
  createIndentRow,
  getIndentEntries,
  getIndentMissingRequirements,
  getIndentPayload,
  keepAutoIndentItem,
  removeIndentItem,
} from "@/utils/indent"
import { Trash2 } from "lucide-react"

// Perkiraan subtotal untuk tampilan; nilai final dihitung ulang oleh backend
function estimateSubtotal(item) {
  const subtotal = (Number(item.quantity) || 0) * item.effective_price
  return Math.round(subtotal * 100) / 100
}

function isValidQuantity(quantity) {
  const number = Number(quantity)
  return Number.isInteger(number) && number > 0
}

// Cara customer menerima barang; hanya satu yang bisa dicentang
const FULFILLMENT_OPTIONS = [
  { value: "delivery", label: "Delivery" },
  { value: "pickup", label: "Pickup" },
]

function getMissingRequirements({ customerName, fulfillment, address, deliveryItemRequired, deliveryItem, items, indentEntries, today }) {
  const missing = []
  if (!customerName.trim()) missing.push("nama customer")
  if (!fulfillment) missing.push("pilihan Delivery atau Pickup")
  if (fulfillment === "delivery" && !address.trim()) missing.push("alamat kirim")
  if (deliveryItemRequired && !deliveryItem) missing.push("ongkos kirim")
  if (items.length === 0) missing.push("minimal 1 item")
  if (items.some((item) => !isValidQuantity(item.quantity))) missing.push("qty item berupa bilangan bulat minimal 1")
  missing.push(...getIndentMissingRequirements(indentEntries, today))
  return missing
}

export function SlipFormPage() {
  const navigate = useNavigate()

  const [customerName, setCustomerName] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [fulfillment, setFulfillment] = useState(null)
  const [address, setAddress] = useState("")
  const [deliveryItemSku, setDeliveryItemSku] = useState("")
  const [hasSpo, setHasSpo] = useState(false)
  const [isIndent, setIsIndent] = useState(false)
  const [indentRows, setIndentRows] = useState(() => [createIndentRow()])
  const [items, setItems] = useState([])
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const isDelivery = fulfillment === "delivery"
  const deliveryOptions = useDeliveryItems(isDelivery)
  const deliveryItem = isDelivery ? deliveryOptions.items.find((item) => item.sku === deliveryItemSku) ?? null : null
  const hasNoDeliveryItems = !deliveryOptions.loading && !deliveryOptions.error && deliveryOptions.items.length === 0
  const deliveryItemRequired = isDelivery && !hasNoDeliveryItems
  const deliveryLine = deliveryItem ? { ...deliveryItem, quantity: 1 } : null
  const slipItems = deliveryLine ? [...items, deliveryLine] : items

  const today = toDateInputValue(new Date())
  const indentEntries = isIndent ? getIndentEntries(indentRows, items) : []
  const indentSkus = new Set(indentEntries.map((entry) => entry.sku).filter(Boolean))

  const totalEstimated = slipItems.reduce((sum, item) => sum + estimateSubtotal(item), 0)
  const selectedQuantities = Object.fromEntries(items.map((item) => [item.sku, Number(item.quantity) || 0]))
  const missingRequirements = getMissingRequirements({
    customerName,
    fulfillment,
    address,
    deliveryItemRequired,
    deliveryItem,
    items,
    indentEntries,
    today,
  })

  function addItem(catalogItem) {
    if (isIndent && !items.some((item) => item.sku === catalogItem.sku)) {
      setIndentRows((prev) => keepAutoIndentItem(prev, items))
    }
    setItems((prev) => {
      const existing = prev.find((item) => item.sku === catalogItem.sku)
      if (existing) {
        return prev.map((item) =>
          item.sku === catalogItem.sku ? { ...item, quantity: String((Number(item.quantity) || 0) + 1) } : item
        )
      }
      return [...prev, { ...catalogItem, quantity: "1" }]
    })
  }

  function updateQuantity(sku, quantity) {
    setItems((prev) => prev.map((item) => (item.sku === sku ? { ...item, quantity } : item)))
  }

  function removeItem(sku) {
    const remainingItemCount = items.filter((item) => item.sku !== sku).length
    setIndentRows((prev) => removeIndentItem(prev, sku, remainingItemCount))
    setItems((prev) => prev.filter((item) => item.sku !== sku))
  }

  function updateIndentRow(index, field, value) {
    setIndentRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
  }

  function addIndentRow() {
    setIndentRows((prev) => [...prev, createIndentRow(prev[prev.length - 1])])
  }

  function removeIndentRow(index) {
    setIndentRows((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      const created = await createSlip({
        customer_name: customerName.trim(),
        customer_phone: phoneNumber.trim(),
        shipping_address: isDelivery ? address.trim() : "",
        is_spo: hasSpo,
        items: slipItems.map((item) => ({
          sku: item.sku,
          item_name: item.item_name,
          quantity: Number(item.quantity),
          original_price: item.original_price,
          discount_price: item.discount_price,
          ...getIndentPayload(indentEntries, item.sku),
        })),
      })
      navigate(`/slips/${created.slip_number}`, { replace: true })
    } catch (err) {
      setError(err.message || "Gagal membuat E-Slip")
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink>
              <Link to="/slips">Daftar E-Slip</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Buat E-Slip</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Card className="shadow-xs">
        <CardHeader>
          <CardTitle className="text-xl font-bold">Buat E-SLIP</CardTitle>
          <CardDescription>
            Isi data customer dan pilih item yang akan dibayar di kasir.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="customerName">Nama customer</Label>
                <Input
                  id="customerName"
                  type="text"
                  placeholder="Nama"
                  maxLength={255}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="phoneNumber">No HP</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="08xxxxxxxxxx"
                  maxLength={20}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="font-semibold">Pengiriman</Label>
              <div role="group" aria-label="Pengiriman" className="flex flex-wrap gap-x-6">
                {FULFILLMENT_OPTIONS.map((option) => (
                  <div key={option.value} className="flex h-9 items-center gap-2.5">
                    <Checkbox
                      id={option.value}
                      checked={fulfillment === option.value}
                      onCheckedChange={(checked) => setFulfillment(checked === true ? option.value : null)}
                    />
                    <Label htmlFor={option.value} className="font-semibold cursor-pointer">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {isDelivery && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="address">Alamat kirim</Label>
                  <Input
                    id="address"
                    type="text"
                    placeholder="Alamat lengkap"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="deliveryItem">Ongkos kirim</Label>
                  <DeliveryItemSelect
                    id="deliveryItem"
                    items={deliveryOptions.items}
                    loading={deliveryOptions.loading}
                    error={deliveryOptions.error}
                    onRetry={deliveryOptions.reload}
                    value={deliveryItem?.sku ?? ""}
                    onChange={setDeliveryItemSku}
                    required={deliveryItemRequired}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <div className="flex h-9 items-center gap-2.5">
                <Checkbox
                  id="hasSpo"
                  checked={hasSpo}
                  onCheckedChange={(checked) => setHasSpo(checked === true)}
                />
                <Label htmlFor="hasSpo" className="font-semibold cursor-pointer">
                  Ada SPO
                </Label>
              </div>

              {hasSpo && (
                <p className="text-sm text-muted-foreground">
                  Nomor SPO diisi dan divalidasi di halaman detail setelah E-Slip disimpan. Barcode terbit setelah SPO divalidasi.
                </p>
              )}
            </div>

            <div className="flex h-9 items-center gap-2.5">
              <Checkbox
                id="isIndent"
                checked={isIndent}
                onCheckedChange={(checked) => setIsIndent(checked === true)}
              />
              <Label htmlFor="isIndent" className="font-semibold cursor-pointer">
                Indent Supplier
              </Label>
            </div>

            {isIndent && (
              <IndentSupplierFields
                items={items}
                entries={indentEntries}
                today={today}
                onChange={updateIndentRow}
                onAdd={addIndentRow}
                onRemove={removeIndentRow}
              />
            )}

            <div className="flex flex-col gap-2">
              <Label className="font-semibold">Item</Label>
              <ItemPicker onSelect={addItem} selectedQuantities={selectedQuantities} />

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-muted/70 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5">Item</th>
                      <th className="px-3 py-2.5 w-36 text-right">Harga</th>
                      <th className="px-3 py-2.5 w-24">Qty</th>
                      <th className="px-3 py-2.5 w-36 text-right">Subtotal</th>
                      <th className="px-3 py-2.5 w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 ? (
                      <tr className="border-t">
                        <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                          Belum ada item. Cari dan klik item pada daftar di atas.
                        </td>
                      </tr>
                    ) : (
                      items.map((item) => (
                        <tr key={item.sku} className="border-t align-middle">
                          <td className="px-3 py-2">
                            <p className="font-medium text-foreground">{item.item_name}</p>
                            <div className="flex items-center gap-2">
                              <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                              {indentSkus.has(item.sku) && (
                                <Badge variant="secondary" className="font-normal">
                                  Indent
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <p className="font-medium">{formatRupiah(item.effective_price)}</p>
                            {item.discount_price !== null && (
                              <p className="text-xs text-muted-foreground line-through">
                                {formatRupiah(item.original_price)}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              aria-label={`Qty ${item.item_name}`}
                              type="number"
                              min={1}
                              step={1}
                              value={item.quantity}
                              onChange={(e) => updateQuantity(item.sku, e.target.value)}
                              required
                              className="h-9"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {formatRupiah(estimateSubtotal(item))}
                          </td>
                          <td className="px-3 py-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Hapus ${item.item_name}`}
                              onClick={() => removeItem(item.sku)}
                              className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                    {deliveryLine && (
                      <tr className="border-t align-middle">
                        <td className="px-3 py-2">
                          <p className="font-medium text-foreground">{deliveryLine.item_name}</p>
                          <div className="flex items-center gap-2">
                            <p className="font-mono text-xs text-muted-foreground">{deliveryLine.sku}</p>
                            <Badge variant="secondary" className="font-normal">
                              Ongkos kirim
                            </Badge>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <p className="font-medium">{formatRupiah(deliveryLine.effective_price)}</p>
                          {deliveryLine.discount_price !== null && (
                            <p className="text-xs text-muted-foreground line-through">
                              {formatRupiah(deliveryLine.original_price)}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {/* Qty ongkos kirim tidak bisa diubah; ganti lewat pilihan Ongkos kirim */}
                          <Input
                            aria-label={`Qty ${deliveryLine.item_name}`}
                            type="number"
                            value={deliveryLine.quantity}
                            disabled
                            className="h-9"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {formatRupiah(estimateSubtotal(deliveryLine))}
                        </td>
                        <td className="px-3 py-2" />
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3.5">
              <span className="text-sm font-medium text-muted-foreground">
                Total estimasi
              </span>
              <span className="text-base font-bold text-foreground">
                {formatRupiah(totalEstimated)}
              </span>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              {/* Tooltip di pembungkus: tombol disabled tidak menerima hover. Fokus lewat tabIndex untuk tap di HP dan keyboard */}
              <div
                tabIndex={missingRequirements.length > 0 ? 0 : undefined}
                className="group relative rounded-md outline-none has-disabled:cursor-not-allowed focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {missingRequirements.length > 0 && (
                  <p
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max max-w-full -translate-x-1/2 rounded-md bg-foreground px-3 py-1.5 text-center text-xs text-background shadow-md group-hover:block group-focus:block"
                  >
                    Lengkapi dulu: {missingRequirements.join(", ")}.
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={submitting || missingRequirements.length > 0}
                  className="w-full cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : "Simpan E-SLIP"}
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                onClick={() => navigate("/slips")}
              >
                Batal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
