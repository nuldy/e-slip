import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { approveSlip } from "@/services/slipService"
import { formatRupiah } from "@/utils/formatters"
import { countWords, normalizeSpaces } from "@/utils/text"

// Batas sama dengan backend
const REMARKS_MAX_WORDS = 30
const REMARKS_MAX_LENGTH = 300

// Catatan SPV wajib dan tetap tersimpan bila dialog ditutup lalu dibuka lagi
export function ApproveSlipDialog({ open, onOpenChange, slip, payload, adjustments, total, onApproved }) {
  const [remarks, setRemarks] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const wordCount = countWords(remarks)
  const tooManyWords = wordCount > REMARKS_MAX_WORDS
  const remarksValid = wordCount > 0 && !tooManyWords

  function handleOpenChange(nextOpen) {
    if (submitting) return
    setError("")
    onOpenChange(nextOpen)
  }

  async function handleApprove() {
    setError("")
    setSubmitting(true)

    try {
      onApproved(await approveSlip(slip.slip_number, { ...payload, remarks: normalizeSpaces(remarks) }))
    } catch (err) {
      setError(err.message || "Gagal menyetujui E-Slip")
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Setujui E-Slip?</DialogTitle>
          <DialogDescription>
            {slip.is_spo
              ? "E-Slip lanjut ke validasi SPO oleh sales. Barcode terbit setelah SPO valid."
              : "Barcode langsung terbit dan E-Slip bisa dibayar di kasir."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
          {adjustments.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-5 text-foreground">
              {adjustments.map((adjustment) => (
                <li key={adjustment}>{adjustment}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Tanpa penyesuaian harga</p>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-input pt-2">
            <span className="font-semibold text-foreground">Total belanja</span>
            <span className="font-bold text-foreground">{formatRupiah(total)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="approvalRemarks">Catatan</Label>
            <span
              id="approvalRemarksCount"
              aria-live="polite"
              className={cn("text-xs tabular-nums", tooManyWords ? "font-medium text-destructive" : "text-muted-foreground")}
            >
              {wordCount}/{REMARKS_MAX_WORDS} kata
            </span>
          </div>
          <Textarea
            id="approvalRemarks"
            rows={3}
            placeholder="Tulis Catatan"
            autoFocus
            maxLength={REMARKS_MAX_LENGTH}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            aria-invalid={tooManyWords || undefined}
            aria-describedby="approvalRemarksCount"
            disabled={submitting}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <DialogClose disabled={submitting} className={buttonVariants({ variant: "outline" })}>
            Batal
          </DialogClose>
          <Button onClick={handleApprove} disabled={submitting || !remarksValid} className="cursor-pointer gap-1.5">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "Menyetujui..." : "Setujui"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
