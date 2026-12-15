import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { Plus } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { LoadingState } from "@/components/common/LoadingState"
import { ErrorState } from "@/components/common/ErrorState"
import { FreshItemRow } from "@/components/slip/FreshItemRow"
import { useFreshCatalog } from "@/hooks/useFreshCatalog"
import { createFreshBooking } from "@/services/freshService"
import { DIVISIONS, getDivisionConfig } from "@/utils/division"
import { formatRupiah } from "@/utils/formatters"
import { isValidPhone } from "@/utils/fresh"

const division = getDivisionConfig(DIVISIONS.FRESH)

// crypto.randomUUID tidak tersedia di halaman HTTP (UAT), sedangkan id baris cukup unik selama halaman terbuka
let nextRowId = 0

function createRow() {
  nextRowId += 1
  return { id: nextRowId, sku: "", quantity: "1" }
}

function getMissingRequirements({ customerName, phoneNumber, rows, total, minTotal }) {
  const missing = []
  if (!customerName.trim()) missing.push("nama customer")
  if (!phoneNumber.trim()) missing.push("no HP customer")
  else if (!isValidPhone(phoneNumber)) missing.push("no HP yang valid, contoh 081234567890")
  if (rows.some((row) => !row.sku)) missing.push("item di setiap baris")
  if (rows.some((row) => !(Number(row.quantity) >= 1))) missing.push("qty minimal 1")
  else if (rows.every((row) => row.sku) && total < minTotal) missing.push(`total booking minimal ${formatRupiah(minTotal)} agar DP bisa ditetapkan`)
  return missing
}

function FormSection({ step, title, description, children }) {
  return (
    <Card className="shadow-xs">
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
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}

export function FreshSlipFormPage() {
  const navigate = useNavigate()
  const { catalog, loading, error: catalogError, reload } = useFreshCatalog()

  const [customerName, setCustomerName] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [rows, setRows] = useState(() => [createRow()])
  const [phoneError, setPhoneError] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const itemsBySku = new Map(catalog.items.map((item) => [item.sku, item]))
  const chosenRows = rows.filter((row) => itemsBySku.has(row.sku))
  const total = chosenRows.reduce((sum, row) => sum + itemsBySku.get(row.sku).unit_price * (Number(row.quantity) || 0), 0)
  const totalQuantity = chosenRows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0)
  const maxRows = Math.min(catalog.max_items, catalog.items.length)
  const missingRequirements = getMissingRequirements({ customerName, phoneNumber, rows, total, minTotal: catalog.min_booking_total })

  function optionsForRow(row) {
    const usedElsewhere = new Set(rows.filter((other) => other.id !== row.id).map((other) => other.sku))
    return catalog.items.filter((item) => !usedElsewhere.has(item.sku))
  }

  function updateRow(nextRow) {
    setRows((current) => current.map((row) => (row.id === nextRow.id ? nextRow : row)))
  }

  function removeRow(id) {
    setRows((current) => current.filter((row) => row.id !== id))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      const created = await createFreshBooking({
        customer_name: customerName.trim(),
        customer_phone: phoneNumber.trim(),
        items: rows.map((row) => ({ sku: row.sku, quantity: Number(row.quantity) })),
      })
      navigate(`/slips/${created.slip_number}`, { replace: true })
    } catch (err) {
      if (err.code === "PHONE_ALREADY_BOOKED") setPhoneError(err.message)
      else setError(err.message || "Gagal membuat booking")
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink>
              <Link to={division.listPath}>{division.listTitle}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Buat Booking</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Buat Booking Fresh</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Catat pesanan customer. Setelah booking dibuat, tetapkan nominal DP lalu customer membayar DP di kasir.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <FormSection step={1} title="Data Customer" description="Nama dan nomor HP untuk menghubungi customer saat pengambilan.">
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
                  inputMode="tel"
                  placeholder="08xxxxxxxxxx"
                  maxLength={20}
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value)
                    setPhoneError("")
                  }}
                  aria-invalid={Boolean(phoneError)}
                  aria-describedby="phoneHint"
                  required
                />
                <p id="phoneHint" className={phoneError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                  {phoneError ||
                    `Satu no HP hanya bisa booking sekali${catalog.booking_period ? ` untuk periode ${catalog.booking_period}` : ""}.`}
                </p>
              </div>
            </div>
          </FormSection>

          <FormSection
            step={2}
            title="Item Booking"
            description={`Pilih item dan jumlahnya, maksimal ${catalog.max_quantity || "-"} per item. Harga berupa estimasi, nominal akhir mengikuti kasir.`}
          >
            {loading ? (
              <LoadingState label="Memuat daftar item..." />
            ) : catalogError ? (
              <ErrorState message={catalogError.message} onRetry={reload} />
            ) : (
              <>
                <div className="flex flex-col gap-3">
                  {rows.map((row, index) => (
                    <FreshItemRow
                      key={row.id}
                      row={row}
                      index={index}
                      options={optionsForRow(row)}
                      maxQuantity={catalog.max_quantity}
                      disabled={submitting}
                      canRemove={rows.length > 1}
                      onChange={updateRow}
                      onRemove={() => removeRow(row.id)}
                    />
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRows((current) => [...current, createRow()])}
                  disabled={submitting || rows.length >= maxRows}
                  className="cursor-pointer gap-1.5 self-start"
                >
                  <Plus className="size-4" />
                  Tambah item
                </Button>
              </>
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
                {chosenRows.map((row) => {
                  const item = itemsBySku.get(row.sku)
                  return (
                    <div key={row.id} className="flex items-start justify-between gap-3">
                      <dt className="text-muted-foreground">
                        {item.item_name} ×{Number(row.quantity) || 0}
                      </dt>
                      <dd className="shrink-0 font-medium text-foreground">
                        {formatRupiah(item.unit_price * (Number(row.quantity) || 0))}
                      </dd>
                    </div>
                  )
                })}
                <div className="flex items-center justify-between gap-3 border-t border-input pt-3">
                  <dt className="font-semibold text-foreground">Total ({totalQuantity} pcs)</dt>
                  <dd className="text-lg font-bold text-foreground">{formatRupiah(total)}</dd>
                </div>
              </dl>

              {catalog.dp_nominals.length > 0 && (
                <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                  Setelah booking dibuat, tetapkan DP dengan lembar{" "}
                  {catalog.dp_nominals.map((dpNominal) => formatRupiah(dpNominal.nominal)).join(" dan ")}. Customer membayar DP di
                  kasir paling lambat {catalog.dp_valid_hours} jam, setelah itu booking otomatis kedaluwarsa.
                </p>
              )}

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
                  disabled={submitting || loading || Boolean(catalogError) || missingRequirements.length > 0}
                  className="w-full cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : "Buat Booking"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full cursor-pointer border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => navigate(division.listPath)}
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
