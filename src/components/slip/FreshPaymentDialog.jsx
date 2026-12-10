import { Link } from "react-router"
import { CheckCircle2 } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDateTime, formatRupiah } from "@/utils/formatters"
import { PAYMENT_TYPES, findPayment } from "@/utils/fresh"

// Muncul saat kasir membayar DP (nomor antrean terbit) atau pelunasan, tanpa sales perlu memuat ulang halaman
export function FreshPaymentDialog({ slip, open, onOpenChange, listPath }) {
  const settled = slip.status === "Paid"
  const payment = findPayment(slip, settled ? PAYMENT_TYPES.PELUNASAN : PAYMENT_TYPES.DP)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="text-center sm:max-w-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-8" />
        </div>

        <DialogHeader className="items-center">
          <DialogTitle>{settled ? "Pelunasan berhasil" : "DP berhasil dibayar"}</DialogTitle>
          <DialogDescription>
            Booking <span className="font-mono font-semibold text-foreground">{slip.slip_number}</span>{" "}
            {settled ? "sudah lunas." : "sudah dibayar DP di kasir."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/40 p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">No. Antrean</p>
          <p className="text-4xl font-bold text-brand">{slip.fresh?.queue_number ?? "-"}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3 text-left">
          <div>
            <dt className="text-xs text-muted-foreground">{settled ? "Pelunasan dibayar" : "DP dibayar"}</dt>
            <dd className="font-semibold text-foreground">{payment ? formatRupiah(payment.paid_amount) : "-"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{settled ? "Dibayar pada" : "Sisa pelunasan"}</dt>
            <dd className="font-semibold text-foreground">
              {settled ? formatDateTime(payment?.paid_at) : formatRupiah(slip.fresh?.amount_due ?? 0)}
            </dd>
          </div>
        </dl>

        <DialogFooter className="sm:justify-center">
          <Link to={listPath} className={buttonVariants({ variant: "outline" })}>
            Ke Daftar Booking
          </Link>
          <DialogClose className={buttonVariants()}>Tutup</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
