import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QuantityStepper } from "@/components/slip/QuantityStepper"
import { setSlipDp } from "@/services/freshService"
import { formatRupiah } from "@/utils/formatters"
import { getDpTotal, getMaxDpQuantity } from "@/utils/fresh"

function toInitialQuantities(nominals, dpItems) {
  return Object.fromEntries(
    nominals.map((dpNominal) => [dpNominal.sku, String(dpItems.find((item) => item.sku === dpNominal.sku)?.quantity ?? 0)])
  )
}

function getDpProblem(dpTotal, minDp, orderTotal) {
  if (dpTotal < minDp) return `Pilih minimal 1 lembar DP (${formatRupiah(minDp)})`
  if (dpTotal > orderTotal) return `DP melebihi total pesanan ${formatRupiah(orderTotal)}`
  return ""
}

export function DpForm({ slip, submitLabel, onSaved, onCancel }) {
  const { dp_nominals: nominals, dp_items: dpItems } = slip.fresh
  const orderTotal = slip.total_estimated
  const minDp = Math.min(...nominals.map((dpNominal) => dpNominal.nominal))

  const [quantities, setQuantities] = useState(() => toInitialQuantities(nominals, dpItems))
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const dpTotal = getDpTotal(nominals, quantities)
  const problem = getDpProblem(dpTotal, minDp, orderTotal)

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      const items = nominals.map((dpNominal) => ({ sku: dpNominal.sku, quantity: Number(quantities[dpNominal.sku]) || 0 }))
      onSaved(await setSlipDp(slip.slip_number, items))
    } catch (err) {
      setError(err.message || "Nominal DP gagal disimpan")
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {nominals.map((dpNominal) => {
          const quantity = Number(quantities[dpNominal.sku]) || 0
          return (
            <div key={dpNominal.sku} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div>
                <p className="text-sm font-semibold text-foreground">DP {formatRupiah(dpNominal.nominal)}</p>
                <p className="text-xs text-muted-foreground">per lembar</p>
              </div>
              <div className="flex items-center gap-3">
                <QuantityStepper
                  value={quantities[dpNominal.sku]}
                  min={0}
                  max={getMaxDpQuantity(dpNominal, nominals, quantities, orderTotal)}
                  label={`lembar DP ${formatRupiah(dpNominal.nominal)}`}
                  disabled={submitting}
                  onChange={(value) => setQuantities((current) => ({ ...current, [dpNominal.sku]: value }))}
                />
                <span className="hidden w-24 text-right text-sm font-semibold text-foreground sm:inline">
                  {formatRupiah(dpNominal.nominal * quantity)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <dl className="grid gap-3 rounded-lg border bg-muted/40 p-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Total pesanan</dt>
          <dd className="font-semibold text-foreground">{formatRupiah(orderTotal)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">DP dibayar di kasir</dt>
          <dd className="font-bold text-brand">{dpTotal ? formatRupiah(dpTotal) : "-"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sisa pelunasan (estimasi)</dt>
          <dd className="font-semibold text-foreground">{dpTotal ? formatRupiah(Math.max(0, orderTotal - dpTotal)) : "-"}</dd>
        </div>
      </dl>

      <p className={dpTotal > orderTotal ? "text-sm text-destructive" : "text-xs text-muted-foreground"}>
        {dpTotal > orderTotal ? problem : `DP minimal ${formatRupiah(minDp)}, maksimal sebesar total pesanan ${formatRupiah(orderTotal)}.`}
      </p>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting} className="cursor-pointer">
            Batal
          </Button>
        )}
        <Button type="submit" disabled={submitting || Boolean(problem)} className="cursor-pointer gap-1.5">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
