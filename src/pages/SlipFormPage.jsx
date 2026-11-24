import { Fragment, useState } from "react"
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
// E1 nonaktif sementara (revisi 2026-11-19)
// import { E1PromoToggle } from "@/components/slip/E1PromoToggle"
import { IndentSupplierFields } from "@/components/slip/IndentSupplierFields"
import { InsuranceItemRow, InsuranceRemovedRow } from "@/components/slip/InsuranceItemRow"
import { useDeliveryItems } from "@/hooks/useDeliveryItems"
import { useInsuranceTiers } from "@/hooks/useInsuranceTiers"
import { cn } from "@/lib/utils"
import { createSlip } from "@/services/slipService"
import { getE1Payload, withE1Price } from "@/utils/e1Promo"
import { formatRupiah, toDateInputValue } from "@/utils/formatters"
import {
  createIndentRow,
  getIndentEntries,
  getIndentMissingRequirements,
  getIndentPayload,
  keepAutoIndentItem,
  removeIndentItem,
} from "@/utils/indent"
import { getInsuranceLines, getInsurancePayload } from "@/utils/insurance"
import { CalendarClock, FileText, Trash2, Truck } from "lucide-react"

// Perkiraan subtotal untuk tampilan; nilai final dihitung ulang oleh backend
function estimateSubtotal(item) {
  const subtotal = (Number(item.quantity) || 0) * item.effective_price
  return Math.round(subtotal * 100) / 100
}

function isValidQuantity(quantity) {
  const number = Number(quantity)
  return Number.isInteger(number) && number > 0
}

// Urutan mengikuti langkah form: customer, item, lalu SPO (pengiriman) dan indent
function getMissingRequirements({ customerName, isDelivery, address, deliveryItemRequired, deliveryItem, items, insurancePending, indentEntries, today }) {
  const missing = []
  if (!customerName.trim()) missing.push("nama customer")
  if (items.length === 0) missing.push("minimal 1 item")
  if (items.some((item) => !isValidQuantity(item.quantity))) missing.push("qty item berupa bilangan bulat minimal 1")
  if (insurancePending) missing.push("data asuransi")
  if (isDelivery && !address.trim()) missing.push("alamat kirim")
  if (deliveryItemRequired && !deliveryItem) missing.push("ongkos kirim")
  missing.push(...getIndentMissingRequirements(indentEntries, today))
  return missing
}

function FormSection({ step, title, description, className, children }) {
  return (
    <Card className={cn("shadow-xs", className)}>
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {step}
          </span>
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-base font-bold">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </Card>
  )
}

// Seluruh kartu bisa diklik; checkbox tetap menjadi kontrolnya
function ChoiceCard({ id, checked, onCheckedChange, icon: Icon, title, description }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors",
        checked ? "border-primary bg-primary/5" : "border-input bg-card hover:bg-muted/40"
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        className="mt-0.5"
      />
      <Icon className={cn("size-5 shrink-0", checked ? "text-primary" : "text-muted-foreground")} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <span className="text-sm text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

export function SlipFormPage() {
  const navigate = useNavigate()

  const [customerName, setCustomerName] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [address, setAddress] = useState("")
  const [deliveryItemSku, setDeliveryItemSku] = useState("")
  const [hasSpo, setHasSpo] = useState(false)
  const [isIndent, setIsIndent] = useState(false)
  const [indentRows, setIndentRows] = useState(() => [createIndentRow()])
  const [items, setItems] = useState([])
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const isDelivery = hasSpo
  const deliveryOptions = useDeliveryItems(isDelivery)
  const deliveryItem = isDelivery ? deliveryOptions.items.find((item) => item.sku === deliveryItemSku) ?? null : null
  const hasNoDeliveryItems = !deliveryOptions.loading && !deliveryOptions.error && deliveryOptions.items.length === 0
  const deliveryItemRequired = isDelivery && !hasNoDeliveryItems
  const deliveryLine = deliveryItem ? { ...deliveryItem, quantity: 1 } : null
  const slipItems = deliveryLine ? [...items, deliveryLine] : items
  const pricedItems = items.map(withE1Price)

  // Baris asuransi hanya pratinjau dan tidak ikut payload; backend yang menambahkannya saat E-Slip disimpan, kecuali yang dihapus sales
  const insuranceTiers = useInsuranceTiers(items.length > 0)
  const insuranceLines = getInsuranceLines(pricedItems, insuranceTiers.tiers)
  const insuredLines = items.filter((item) => !item.skip_insurance && insuranceLines.has(item.sku)).map((item) => insuranceLines.get(item.sku))
  const insurancePending = items.length > 0 && (insuranceTiers.loading || Boolean(insuranceTiers.error))

  const today = toDateInputValue(new Date())
  const indentEntries = isIndent ? getIndentEntries(indentRows, items) : []
  const indentSkus = new Set(indentEntries.map((entry) => entry.sku).filter(Boolean))

  const itemsSubtotal = items.reduce((sum, item) => sum + estimateSubtotal(item), 0)
  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
  const e1Discount = itemsSubtotal - pricedItems.reduce((sum, item) => sum + estimateSubtotal(item), 0)
  const insuranceSubtotal = insuredLines.reduce((sum, line) => sum + estimateSubtotal(line), 0)
  const totalEstimated = slipItems.reduce((sum, item) => sum + estimateSubtotal(item), 0) - e1Discount + insuranceSubtotal
  const selectedQuantities = Object.fromEntries(items.map((item) => [item.sku, Number(item.quantity) || 0]))
  const missingRequirements = getMissingRequirements({
    customerName,
    isDelivery,
    address,
    deliveryItemRequired,
    deliveryItem,
    items,
    insurancePending,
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

  // E1 nonaktif sementara (revisi 2026-11-19)
  // function toggleE1(sku, useE1) {
  //   setItems((prev) => prev.map((item) => (item.sku === sku ? { ...item, use_e1: useE1 } : item)))
  // }

  function toggleInsurance(sku, skip) {
    setItems((prev) => prev.map((item) => (item.sku === sku ? { ...item, skip_insurance: skip } : item)))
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
          ...getE1Payload(item),
          ...getInsurancePayload(item),
        })),
      })
      navigate(`/slips/${created.slip_number}`, { replace: true })
    } catch (err) {
      setError(err.message || "Gagal membuat E-Slip")
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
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

      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Buat E-SLIP</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Isi data customer dan pilih item yang akan dibayar di kasir.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <FormSection step={1} title="Data Customer" description="Nama dan nomor HP customer yang membeli.">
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
                <Label htmlFor="phoneNumber">
                  No HP <span className="font-normal text-muted-foreground">(opsional)</span>
                </Label>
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
          </FormSection>

          {/* overflow-visible agar dropdown pencarian item tidak terpotong kartu */}
          <FormSection
            step={2}
            title="Item"
            className="overflow-visible"
          >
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
                      <Fragment key={item.sku}>
                        <tr className="border-t align-middle">
                          <td className="px-3 py-2">
                            <p className="font-medium text-foreground">{item.item_name}</p>
                            <div className="flex items-center gap-2">
                              <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                              {indentSkus.has(item.sku) && (
                                <Badge variant="secondary" className="font-normal">
                                  Indent
                                </Badge>
                              )}
                              {/* E1 nonaktif sementara (revisi 2026-11-19)
                              {Boolean(item.e1_percent_discount) && (
                                <E1PromoToggle
                                  id={`e1-${item.sku}`}
                                  percent={item.e1_percent_discount}
                                  checked={Boolean(item.use_e1)}
                                  onCheckedChange={(checked) => toggleE1(item.sku, checked)}
                                />
                              )} */}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <p className="font-medium">{formatRupiah(withE1Price(item).effective_price)}</p>
                            {item.use_e1 && item.discount_price !== null && (
                              <p className="text-xs text-muted-foreground line-through">
                                {formatRupiah(item.effective_price)}
                              </p>
                            )}
                            {item.use_e1 && (
                              <p className="text-xs whitespace-nowrap text-muted-foreground">
                                Harga normal <span className="line-through">{formatRupiah(item.original_price)}</span>
                              </p>
                            )}
                            {!item.use_e1 && item.discount_price !== null && (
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
                            {formatRupiah(estimateSubtotal(withE1Price(item)))}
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
                        {insuranceLines.has(item.sku) &&
                          (item.skip_insurance ? (
                            <InsuranceRemovedRow
                              insuredItemName={item.item_name}
                              onRestore={() => toggleInsurance(item.sku, false)}
                            />
                          ) : (
                            <InsuranceItemRow
                              line={insuranceLines.get(item.sku)}
                              subtotal={estimateSubtotal(insuranceLines.get(item.sku))}
                              insuredItemName={item.item_name}
                              onRemove={() => toggleInsurance(item.sku, true)}
                            />
                          ))}
                      </Fragment>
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

            {insuranceTiers.error && (
              <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
                <span>Data asuransi gagal dimuat: {insuranceTiers.error.message}</span>
                <Button type="button" variant="outline" size="xs" onClick={insuranceTiers.reload} className="cursor-pointer">
                  Coba lagi
                </Button>
              </div>
            )}
          </FormSection>

          <FormSection
            step={3}
            title="Opsi Tambahan"
            description="Centang bila berlaku. Tanpa SPO, barang diambil customer di toko (Pickup)."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard
                id="hasSpo"
                checked={hasSpo}
                onCheckedChange={setHasSpo}
                icon={FileText}
                title="Ada SPO"
                description="Barang dikirim ke alamat customer. Nomor SPO divalidasi di halaman detail; barcode terbit setelah SPO valid."
              />
              <ChoiceCard
                id="isIndent"
                checked={isIndent}
                onCheckedChange={setIsIndent}
                icon={CalendarClock}
                title="Indent Supplier"
                description="Stok di toko hanya unit display, barang dipesan ke supplier."
              />
            </div>

            {isDelivery && (
              <div role="group" aria-label="Pengiriman ke customer" className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Truck className="size-4 text-primary" />
                  Pengiriman ke customer
                </p>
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
                      className="bg-card"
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
              </div>
            )}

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
          </FormSection>
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold">Ringkasan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Pengiriman</dt>
                  <dd className="font-medium text-foreground">{isDelivery ? "Delivery" : "Pickup"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Item ({items.length} item · {totalQuantity} pcs)
                  </dt>
                  <dd className="font-medium text-foreground">{formatRupiah(itemsSubtotal)}</dd>
                </div>
                {e1Discount > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Diskon E1</dt>
                    <dd className="font-medium text-foreground">−{formatRupiah(e1Discount)}</dd>
                  </div>
                )}
                {insuredLines.length > 0 && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Asuransi</dt>
                    <dd className="font-medium text-foreground">{formatRupiah(insuranceSubtotal)}</dd>
                  </div>
                )}
                {deliveryLine && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Ongkos kirim</dt>
                    <dd className="font-medium text-foreground">{formatRupiah(estimateSubtotal(deliveryLine))}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-input pt-3">
                  <dt className="font-semibold text-foreground">Total belanja</dt>
                  <dd className="text-lg font-bold text-foreground">{formatRupiah(totalEstimated)}</dd>
                </div>
              </dl>

              {missingRequirements.length > 0 && (
                <div className="rounded-md bg-secondary p-3 text-sm text-secondary-foreground">
                  <p className="font-semibold">Lengkapi dulu sebelum menyimpan:</p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                    {missingRequirements.map((requirement) => (
                      <li key={requirement} className="first-letter:uppercase">
                        {requirement}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-2.5">
                <Button
                  type="submit"
                  disabled={submitting || missingRequirements.length > 0}
                  className="w-full cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : "Simpan E-SLIP"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                  onClick={() => navigate("/slips")}
                >
                  Batal
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      </form>
    </div>
  )
}
