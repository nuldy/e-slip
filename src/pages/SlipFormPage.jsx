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
import { CustomerLookupNote } from "@/components/slip/CustomerLookupNote"
import { ItemPicker } from "@/components/slip/ItemPicker"
import { DeliveryItemSelect } from "@/components/slip/DeliveryItemSelect"
import { E1PromoToggle } from "@/components/slip/E1PromoToggle"
import { IndentSupplierFields } from "@/components/slip/IndentSupplierFields"
import { InsuranceItemRow, InsuranceRemovedRow } from "@/components/slip/InsuranceItemRow"
import { VoucherLineRow } from "@/components/slip/VoucherLineRow"
import { VoucherPicker } from "@/components/slip/VoucherPicker"
import { useAuth } from "@/hooks/useAuth"
import { useCustomerLookup } from "@/hooks/useCustomerLookup"
import { useDeliveryItems } from "@/hooks/useDeliveryItems"
import { useInsuranceTiers } from "@/hooks/useInsuranceTiers"
import { useStoreVouchers } from "@/hooks/useStoreVouchers"
import { useVoucherLines } from "@/hooks/useVoucherLines"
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
import {
  findDuplicateInsuranceNumbers,
  findMissingInsuranceUnits,
  getInsuranceLines,
  removeInsuranceUnit,
  toInsuranceNumber,
  toInsuredUnits,
  toMissingInsuranceLabel,
  toUnitInsuranceNumbers,
} from "@/utils/insurance"
import { isValidPhone, normalizePhone } from "@/utils/phone"
import { estimateSubtotal, isValidQuantity } from "@/utils/slip"
import { getDivisionConfig, getUserDivision } from "@/utils/division"
import { isSupervisor } from "@/utils/user"
import { getVoucherGroupTotals, getVoucherLineProblems, isVoucherAvailable } from "@/utils/voucher"
import { CalendarClock, FileText, Trash2, Truck, UserCheck } from "lucide-react"

const PHONE_FORMAT_MESSAGE = "No HP harus diawali 08 dan berisi 10–13 angka"

// Urutan mengikuti langkah form: pelanggan, barang, lalu SPO (pengiriman) dan inden; masalah voucher SPV di akhir
function getMissingRequirements({ phoneNumber, customerName, isDelivery, address, deliveryItemRequired, deliveryItem, items, insurancePending, missingInsuranceNumbers, indentEntries, today, problems }) {
  const missing = []
  if (!customerName.trim()) missing.push("nama pelanggan")
  if (!isValidPhone(phoneNumber)) missing.push("no HP pelanggan (08…, 10–13 angka)")
  if (items.length === 0) missing.push("minimal 1 barang")
  if (items.some((item) => !isValidQuantity(item.quantity))) missing.push("qty barang berupa bilangan bulat minimal 1")
  if (insurancePending) missing.push("data asuransi")
  missing.push(...missingInsuranceNumbers.map((itemName) => `nomor asuransi ${itemName}`))
  if (isDelivery && !address.trim()) missing.push("alamat kirim")
  if (deliveryItemRequired && !deliveryItem) missing.push("ongkos kirim")
  missing.push(...getIndentMissingRequirements(indentEntries, today))
  missing.push(...problems)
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

function AutofillMark({ show }) {
  if (!show) return null
  return <span className="font-normal text-muted-foreground">· dari slip sebelumnya</span>
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  )
}

function LoadErrorAlert({ label, error, onRetry }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
      <span>
        {label} gagal dimuat: {error.message}
      </span>
      <Button type="button" variant="outline" size="xs" onClick={onRetry} className="cursor-pointer">
        Coba lagi
      </Button>
    </div>
  )
}

function toggleSku(skus, sku, included) {
  const next = new Set(skus)
  if (included) next.add(sku)
  else next.delete(sku)
  return next
}

// SPV memakai form yang sama dengan penyesuaian E1, asuransi, dan voucher; E-Slip-nya langsung terbit tanpa persetujuan
export function SlipFormPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const supervisor = isSupervisor(user)
  const features = getDivisionConfig(getUserDivision(user)).features
  const canRequestApproval = features.approval && !supervisor
  const hasOptions = features.spo || features.indent || canRequestApproval

  const [phoneNumber, setPhoneNumber] = useState("")
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [customerName, setCustomerName] = useState("")
  const [address, setAddress] = useState("")
  const [autofill, setAutofill] = useState(null)
  const [deliveryItemSku, setDeliveryItemSku] = useState("")
  const [hasSpo, setHasSpo] = useState(false)
  const [isIndent, setIsIndent] = useState(false)
  const [needApproval, setNeedApproval] = useState(false)
  const [indentRows, setIndentRows] = useState(() => [createIndentRow()])
  const [items, setItems] = useState([])
  const [removedInsuranceSkus, setRemovedInsuranceSkus] = useState(() => new Set())
  const [insuranceNumbers, setInsuranceNumbers] = useState({})
  const [insuredUnitCounts, setInsuredUnitCounts] = useState({})
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const customerLookup = useCustomerLookup()
  const voucherLines = useVoucherLines()
  const { vouchers } = voucherLines

  const isDelivery = hasSpo
  const deliveryOptions = useDeliveryItems(isDelivery)
  const deliveryItem = isDelivery ? deliveryOptions.items.find((item) => item.sku === deliveryItemSku) ?? null : null
  const hasNoDeliveryItems = !deliveryOptions.loading && !deliveryOptions.error && deliveryOptions.items.length === 0
  const deliveryItemRequired = isDelivery && !hasNoDeliveryItems
  const deliveryLine = deliveryItem ? { ...deliveryItem, quantity: 1 } : null
  const slipItems = deliveryLine ? [...items, deliveryLine] : items
  const pricedItems = items.map(withE1Price)

  // Baris asuransi hanya pratinjau dan tidak ikut payload; backend yang menambahkannya saat E-Slip disimpan
  const insuranceTiers = useInsuranceTiers(features.insurance && items.length > 0)
  const insuranceLines = getInsuranceLines(pricedItems, insuranceTiers.tiers)
  const isInsuranceRemoved = (sku) => removedInsuranceSkus.has(sku) && insuranceLines.has(sku)
  const insuredItems = items.filter((item) => insuranceLines.has(item.sku) && !isInsuranceRemoved(item.sku))
  const insuranceUnitNumbers = Object.fromEntries(
    insuredItems.map((item) => [
      item.sku,
      toUnitInsuranceNumbers(insuranceNumbers[item.sku], toInsuredUnits(item.quantity, insuredUnitCounts[item.sku])),
    ])
  )
  const insuredLineOf = (sku) => ({ ...insuranceLines.get(sku), quantity: insuranceUnitNumbers[sku].length })
  const insuredLines = insuredItems.map((item) => insuredLineOf(item.sku))
  // Slip yang minta persetujuan boleh tanpa nomor asuransi; SPV menghapus AUM-nya atau melengkapi nomornya
  const insuranceNumberRequired = supervisor || !needApproval
  const duplicateInsuranceKeys = findDuplicateInsuranceNumbers(Object.values(insuranceUnitNumbers))
  const missingInsuranceNumbers = insuranceNumberRequired
    ? insuredItems.flatMap((item) => {
        const unitNumbers = insuranceUnitNumbers[item.sku]
        const missingUnits = findMissingInsuranceUnits(unitNumbers)
        return missingUnits.length > 0 ? [toMissingInsuranceLabel(item.item_name, missingUnits, unitNumbers.length)] : []
      })
    : []
  const insurancePending = items.length > 0 && (insuranceTiers.loading || Boolean(insuranceTiers.error))

  const storeVouchers = useStoreVouchers(supervisor && items.length > 0)
  const groupTotals = getVoucherGroupTotals(deliveryLine ? [...pricedItems, deliveryLine] : pricedItems, insuredLines)
  const voucherOptions = storeVouchers.vouchers.filter((voucher) => isVoucherAvailable(voucher, groupTotals))

  const today = toDateInputValue(new Date())
  const indentEntries = isIndent ? getIndentEntries(indentRows, items) : []
  const indentSkus = new Set(indentEntries.map((entry) => entry.sku).filter(Boolean))

  const itemsSubtotal = items.reduce((sum, item) => sum + estimateSubtotal(item), 0)
  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
  const e1Discount = itemsSubtotal - pricedItems.reduce((sum, item) => sum + estimateSubtotal(item), 0)
  const insuranceSubtotal = insuredLines.reduce((sum, line) => sum + estimateSubtotal(line), 0)
  const voucherTotal = vouchers.reduce((sum, voucher) => sum + estimateSubtotal(voucher), 0)
  const totalEstimated = slipItems.reduce((sum, item) => sum + estimateSubtotal(item), 0) - e1Discount + insuranceSubtotal + voucherTotal
  const selectedQuantities = Object.fromEntries(items.map((item) => [item.sku, Number(item.quantity) || 0]))
  const problems = [
    ...getVoucherLineProblems(vouchers, groupTotals),
    totalEstimated < 0 && "Total belanja tidak boleh kurang dari Rp 0. Kurangi voucher.",
    duplicateInsuranceKeys.size > 0 && `Nomor asuransi tidak boleh sama: ${[...duplicateInsuranceKeys].join(", ")}`,
  ].filter(Boolean)
  const missingRequirements = getMissingRequirements({
    phoneNumber,
    customerName,
    isDelivery,
    address,
    deliveryItemRequired,
    deliveryItem,
    items,
    insurancePending,
    missingInsuranceNumbers,
    indentEntries,
    today,
    problems,
  })

  const nameAutofilled = Boolean(autofill?.name) && customerName === autofill.name
  const addressAutofilled = Boolean(autofill?.address) && address === autofill.address
  const filledFields = [nameAutofilled && "nama", isDelivery && addressAutofilled && "alamat"].filter(Boolean)
  const phoneError = phoneTouched && phoneNumber.trim() && !isValidPhone(phoneNumber) ? PHONE_FORMAT_MESSAGE : ""

  // Isi otomatis hanya mengisi field yang masih kosong, tidak pernah menimpa ketikan
  function fillCustomer(customer) {
    const filled = { name: customer.name, address: customer.shipping_address ?? "" }
    setCustomerName((prev) => (prev.trim() ? prev : filled.name))
    if (filled.address) setAddress((prev) => (prev.trim() ? prev : filled.address))
    setAutofill(filled)
  }

  // Field yang belum disunting ikut dikosongkan; ketikan sales tetap
  function clearAutofill() {
    if (!autofill) return
    if (nameAutofilled) setCustomerName("")
    if (addressAutofilled) setAddress("")
    setAutofill(null)
  }

  function applyLookupCustomer() {
    setCustomerName(customerLookup.customer.name)
    if (customerLookup.customer.shipping_address) setAddress(customerLookup.customer.shipping_address)
    setAutofill({ name: customerLookup.customer.name, address: customerLookup.customer.shipping_address ?? "" })
  }

  // Data dari no HP lama tidak dibawa ke nomor lain
  function handlePhoneChange(value) {
    setPhoneNumber(value)
    const nextPhone = isValidPhone(value) ? normalizePhone(value) : ""
    if (nextPhone !== customerLookup.phone) clearAutofill()
    customerLookup.search(value, fillCustomer)
  }

  function handlePhoneBlur() {
    setPhoneTouched(true)
    if (isValidPhone(phoneNumber)) setPhoneNumber(normalizePhone(phoneNumber))
  }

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

  function updateInsuranceNumber(sku, unitIndex, value) {
    setInsuranceNumbers((prev) => {
      const numbers = [...(prev[sku] ?? [])]
      numbers[unitIndex] = toInsuranceNumber(value)
      return { ...prev, [sku]: numbers }
    })
  }

  function removeInsuredUnit(sku, unitIndex) {
    setInsuranceNumbers((prev) => ({ ...prev, [sku]: removeInsuranceUnit(prev[sku], unitIndex) }))
    setInsuredUnitCounts((prev) => ({ ...prev, [sku]: insuranceUnitNumbers[sku].length - 1 }))
  }

  // Unit kembali penuh berarti mengikuti qty lagi
  function addInsuredUnit(item) {
    const nextCount = insuranceUnitNumbers[item.sku].length + 1
    setInsuredUnitCounts((prev) => ({ ...prev, [item.sku]: nextCount >= toInsuredUnits(item.quantity) ? undefined : nextCount }))
  }

  function restoreInsurance(sku) {
    setRemovedInsuranceSkus((prev) => toggleSku(prev, sku, false))
    setInsuredUnitCounts((prev) => ({ ...prev, [sku]: undefined }))
  }

  function toggleE1(sku, useE1) {
    setItems((prev) => prev.map((item) => (item.sku === sku ? { ...item, use_e1: useE1 } : item)))
  }

  function removeItem(sku) {
    const remainingItemCount = items.filter((item) => item.sku !== sku).length
    setIndentRows((prev) => removeIndentItem(prev, sku, remainingItemCount))
    setItems((prev) => prev.filter((item) => item.sku !== sku))
    setRemovedInsuranceSkus((prev) => toggleSku(prev, sku, false))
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
        customer_phone: normalizePhone(phoneNumber),
        shipping_address: isDelivery ? address.trim() : "",
        is_spo: hasSpo,
        need_approval: !supervisor && needApproval,
        items: slipItems.map((item) => ({
          sku: item.sku,
          item_name: item.item_name,
          quantity: Number(item.quantity),
          original_price: item.original_price,
          discount_price: item.discount_price,
          ...getIndentPayload(indentEntries, item.sku),
          ...getE1Payload(item),
          ...(isInsuranceRemoved(item.sku) ? { skip_insurance: true } : {}),
          ...(insuredItems.includes(item) ? { insurance_numbers: insuranceUnitNumbers[item.sku].map((number) => number.trim()) } : {}),
          ...(insuredItems.includes(item) && insuranceUnitNumbers[item.sku].length < toInsuredUnits(item.quantity)
            ? { insured_quantity: insuranceUnitNumbers[item.sku].length }
            : {}),
        })),
        vouchers: voucherLines.payload,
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
          Isi data pelanggan dan pilih barang yang akan dibayar di kasir.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <FormSection
            step={1}
            title="Data Pelanggan"
            description="Nama dan no HP pelanggan. Pelanggan yang pernah belanja terisi otomatis dari no HP."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="customerName">
                  Nama pelanggan <AutofillMark show={nameAutofilled} />
                </Label>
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
                  inputMode="tel"
                  autoComplete="off"
                  placeholder="08xx xxxx xxxx"
                  maxLength={20}
                  value={phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onBlur={handlePhoneBlur}
                  aria-invalid={Boolean(phoneError) || undefined}
                  aria-describedby={phoneError ? "phoneNumberError" : undefined}
                  required
                />
                {phoneError && (
                  <p id="phoneNumberError" className="text-xs text-destructive">
                    {phoneError}
                  </p>
                )}
              </div>
            </div>

            <CustomerLookupNote
              lookup={customerLookup}
              filledFields={filledFields}
              onClear={clearAutofill}
              onApply={applyLookupCustomer}
              onRetry={() => customerLookup.search(phoneNumber, fillCustomer)}
            />
          </FormSection>

          {/* overflow-visible agar dropdown pencarian barang dan voucher tidak terpotong kartu */}
          <FormSection
            step={2}
            title="Barang"
            description={
              supervisor
                ? "Sebagai SPV, Anda bisa memakai E1, menghapus asuransi, dan menambah voucher. E-Slip langsung terbit tanpa persetujuan."
                : undefined
            }
            className="overflow-visible"
          >
            <ItemPicker onSelect={addItem} selectedQuantities={selectedQuantities} />

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-muted/70 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">Barang</th>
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
                        Belum ada barang. Cari dan klik barang pada daftar di atas.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <Fragment key={item.sku}>
                        <tr className="border-t align-middle">
                          <td className="px-3 py-2">
                            <p className="font-medium text-foreground">{item.item_name}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                              {indentSkus.has(item.sku) && (
                                <Badge variant="secondary" className="font-normal">
                                  Inden
                                </Badge>
                              )}
                              {Boolean(item.e1_percent_discount) && (
                                <E1PromoToggle
                                  id={`e1-${item.sku}`}
                                  percent={item.e1_percent_discount}
                                  checked={Boolean(item.use_e1)}
                                  onCheckedChange={(checked) => toggleE1(item.sku, checked)}
                                />
                              )}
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
                          (isInsuranceRemoved(item.sku) ? (
                            <InsuranceRemovedRow
                              insuredItemName={item.item_name}
                              onRestore={() => restoreInsurance(item.sku)}
                            />
                          ) : (
                            <InsuranceItemRow
                              line={insuredLineOf(item.sku)}
                              subtotal={estimateSubtotal(insuredLineOf(item.sku))}
                              insuredItemName={item.item_name}
                              unitNumbers={insuranceUnitNumbers[item.sku]}
                              totalUnits={toInsuredUnits(item.quantity)}
                              insuranceNumberOptional={!insuranceNumberRequired}
                              onInsuranceNumberChange={(unitIndex, value) => updateInsuranceNumber(item.sku, unitIndex, value)}
                              duplicateKeys={duplicateInsuranceKeys}
                              onRemoveUnit={supervisor ? (unitIndex) => removeInsuredUnit(item.sku, unitIndex) : undefined}
                              onAddUnit={supervisor ? () => addInsuredUnit(item) : undefined}
                              onRemove={
                                supervisor
                                  ? () => setRemovedInsuranceSkus((prev) => toggleSku(prev, item.sku, true))
                                  : undefined
                              }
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
                  {vouchers.map((voucher) => (
                    <VoucherLineRow
                      key={voucher.sku}
                      voucher={voucher}
                      onQuantityChange={(quantity) => voucherLines.updateVoucherQuantity(voucher.sku, quantity)}
                      onRemove={() => voucherLines.removeVoucher(voucher.sku)}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {insuranceTiers.error && (
              <LoadErrorAlert label="Data asuransi" error={insuranceTiers.error} onRetry={insuranceTiers.reload} />
            )}

            {supervisor && items.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">Tambah voucher</p>
                {storeVouchers.error ? (
                  <LoadErrorAlert label="Voucher" error={storeVouchers.error} onRetry={storeVouchers.reload} />
                ) : (
                  <VoucherPicker
                    vouchers={voucherOptions}
                    onSelect={voucherLines.addVoucher}
                    selectedQuantities={voucherLines.selectedQuantities}
                  />
                )}
              </div>
            )}
          </FormSection>

          {hasOptions && (
            <FormSection
              step={3}
              title="Opsi Tambahan"
              description="Centang bila berlaku. Tanpa SPO, barang diambil pelanggan di toko."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {features.spo && (
                  <ChoiceCard
                    id="hasSpo"
                    checked={hasSpo}
                    onCheckedChange={setHasSpo}
                    icon={FileText}
                    title="SPO"
                    description="Barang dikirim ke alamat pelanggan. Nomor SPO divalidasi di halaman detail; barcode terbit setelah SPO valid."
                  />
                )}
                {features.indent && (
                  <ChoiceCard
                    id="isIndent"
                    checked={isIndent}
                    onCheckedChange={setIsIndent}
                    icon={CalendarClock}
                    title="Inden Supplier"
                    description="Stok di toko hanya unit display, barang dipesan ke supplier."
                  />
                )}
                {canRequestApproval && (
                  <ChoiceCard
                    id="needApproval"
                    checked={needApproval}
                    onCheckedChange={setNeedApproval}
                    icon={UserCheck}
                    title="Request Approval"
                    description="Untuk E1, voucher, atau tanpa asuransi. Barcode terbit setelah disetujui SPV."
                  />
                )}
              </div>

              {isDelivery && (
                <div role="group" aria-label="Pengiriman ke pelanggan" className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Truck className="size-4 text-primary" />
                    Pengiriman ke pelanggan
                  </p>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="address">
                        Alamat kirim <AutofillMark show={addressAutofilled} />
                      </Label>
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
          )}
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold">Ringkasan</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-sm">
                <SummaryRow label="Pengiriman" value={isDelivery ? "Dikirim" : "Ambil di Toko"} />
                <SummaryRow
                  label={`Barang (${items.length} barang · ${totalQuantity} pcs)`}
                  value={formatRupiah(itemsSubtotal)}
                />
                {e1Discount > 0 && <SummaryRow label="Diskon E1" value={`−${formatRupiah(e1Discount)}`} />}
                {insuredLines.length > 0 && <SummaryRow label="Asuransi" value={formatRupiah(insuranceSubtotal)} />}
                {deliveryLine && <SummaryRow label="Ongkos kirim" value={formatRupiah(estimateSubtotal(deliveryLine))} />}
                {vouchers.length > 0 && <SummaryRow label="Voucher" value={formatRupiah(voucherTotal)} />}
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
