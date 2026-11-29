import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { rejectSlip } from "@/services/slipService"

export function RejectSlipDialog({ open, onOpenChange, slipNumber, onRejected }) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function handleOpenChange(nextOpen) {
    if (submitting) return
    setError("")
    onOpenChange(nextOpen)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      onRejected(await rejectSlip(slipNumber, reason.trim()))
    } catch (err) {
      setError(err.message || "Gagal menolak E-Slip")
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Tolak E-Slip?</DialogTitle>
            <DialogDescription>
              E-Slip tidak dapat diproses lagi. Alasan penolakan tampil di detail E-Slip untuk sales.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="rejectReason">Alasan penolakan</Label>
            <Input
              id="rejectReason"
              placeholder="Tulis alasan penolakan"
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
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
            <Button
              type="submit"
              variant="destructive"
              disabled={submitting || !reason.trim()}
              className="cursor-pointer gap-1.5"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {submitting ? "Menolak..." : "Tolak E-Slip"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
