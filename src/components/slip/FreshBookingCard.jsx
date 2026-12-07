import { useState } from "react"
import { Pencil, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DpForm } from "@/components/slip/DpForm"
import { cn } from "@/lib/utils"
import { formatDateTime, formatRupiah } from "@/utils/formatters"
import { PARTIALLY_PAID, PAYMENT_TYPES, findPayment } from "@/utils/fresh"

const STAGE_NOTES = {
  Open: {
    className: "border-amber-200 bg-amber-50 text-amber-900",
    text: (slip) => `Arahkan customer ke kasir dan tunjukkan barcode di atas untuk membayar DP ${formatRupiah(slip.fresh.dp_amount)}.`,
  },
  Locked: {
    className: "border-sky-200 bg-sky-50 text-sky-900",
    text: (slip) => `Kasir sedang memproses ${slip.fresh.payment_type === PAYMENT_TYPES.DP ? "pembayaran DP" : "pelunasan"}.`,
  },
  [PARTIALLY_PAID]: {
    className: "border-teal-200 bg-teal-50 text-teal-900",
    text: () => "DP sudah dibayar. Customer melunasi sisanya di kasir saat mengambil barang dengan barcode yang sama.",
  },
  Paid: {
    className: "border-emerald-200 bg-emerald-50 text-emerald-900",
    text: () => "Booking sudah lunas.",
  },
}

function describeDp(dpItems) {
  return dpItems.map((item) => `${formatRupiah(item.nominal)} × ${item.quantity}`).join(" + ")
}

function Amount({ label, children, emphasis }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("shrink-0 whitespace-nowrap text-right text-sm text-foreground", emphasis ? "text-base font-bold text-brand" : "font-semibold")}>
        {children}
      </dd>
    </div>
  )
}

function PaymentRow({ title, payment }) {
  return (
    <div className="rounded-lg border p-3 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-foreground">{title}</span>
        <span className="font-semibold text-foreground">{formatRupiah(payment.paid_amount)}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {formatDateTime(payment.paid_at)} · {payment.payment_method} · struk {payment.pos_receipt_no} · {payment.cashier_name}
      </p>
    </div>
  )
}

function ConfirmStage({ slip, canEditDp, onDpSaved }) {
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Tetapkan Nominal DP</CardTitle>
        <CardDescription>
          Pilih lembar DP {slip.fresh.dp_nominals.map((dpNominal) => formatRupiah(dpNominal.nominal)).join(" dan ")}. Barcode terbit
          setelah DP ditetapkan, lalu customer membayar DP di kasir.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {canEditDp ? (
          <DpForm slip={slip} submitLabel="Tetapkan DP & terbitkan barcode" onSaved={onDpSaved} />
        ) : (
          <p className="text-sm text-muted-foreground">Menunggu sales menetapkan nominal DP.</p>
        )}
      </CardContent>
    </Card>
  )
}

export function FreshBookingCard({ slip, canEditDp, onDpSaved }) {
  const [editing, setEditing] = useState(false)

  if (slip.status === "Confirm") {
    return <ConfirmStage slip={slip} canEditDp={canEditDp} onDpSaved={onDpSaved} />
  }

  const stage = STAGE_NOTES[slip.status]
  if (!stage) return null

  const { fresh } = slip
  const dpPayment = findPayment(slip, PAYMENT_TYPES.DP)
  const settlement = findPayment(slip, PAYMENT_TYPES.PELUNASAN)
  const canChangeDp = canEditDp && fresh.dp_editable && !editing

  function handleDpSaved(data) {
    setEditing(false)
    onDpSaved(data)
  }

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Booking & Pembayaran</CardTitle>
        <CardDescription>Periode {fresh.booking_period}</CardDescription>
        {canChangeDp && (
          <CardAction>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)} className="cursor-pointer gap-1.5">
              <Pencil className="size-3.5" />
              Ubah DP
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <p role="status" className={cn("rounded-lg border p-3 text-sm", stage.className)}>
          {stage.text(slip)}
        </p>

        {editing ? (
          <div className="flex flex-col gap-3">
            <p className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              Kalau barcode sudah di-scan kasir, minta kasir scan ulang setelah DP diubah agar tagihannya ikut berubah.
            </p>
            <DpForm slip={slip} submitLabel="Simpan perubahan DP" onSaved={handleDpSaved} onCancel={() => setEditing(false)} />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <div className="flex flex-col items-center justify-center rounded-lg border bg-muted/40 p-4 text-center">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">No. Antrean</span>
              {fresh.queue_number ? (
                <span className="text-4xl font-bold text-brand">{fresh.queue_number}</span>
              ) : (
                <span className="mt-1 text-sm text-muted-foreground">Terbit setelah DP dibayar</span>
              )}
            </div>

            <dl className="flex flex-col gap-2 rounded-lg border p-4">
              <Amount label="Total pesanan">{formatRupiah(slip.total_estimated)}</Amount>
              <Amount label={`DP (${describeDp(fresh.dp_items)})`}>{formatRupiah(fresh.dp_amount)}</Amount>
              {settlement ? (
                <Amount label="Pelunasan dibayar" emphasis>
                  {formatRupiah(settlement.paid_amount)}
                </Amount>
              ) : (
                <Amount label="Sisa pelunasan (estimasi)" emphasis>
                  {formatRupiah(fresh.amount_due)}
                </Amount>
              )}
            </dl>
          </div>
        )}

        {(dpPayment || settlement) && (
          <div className="flex flex-col gap-2">
            {dpPayment && <PaymentRow title="DP dibayar" payment={dpPayment} />}
            {settlement && <PaymentRow title="Pelunasan dibayar" payment={settlement} />}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
