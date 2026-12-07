import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SpoItemChecks } from "@/components/slip/SpoItemChecks"
import { SpoLookup } from "@/components/slip/SpoLookup"
import { confirmSlipSpo } from "@/services/slipService"
import { checkSpoItems, countSpoMismatches } from "@/utils/spo"

/**
 * Validasi SPO untuk E-Slip berstatus Confirm. Setelah validasi lolos, E-Slip menjadi Open dan barcode terbit.
 *
 * @param {object} props
 * @param {object} props.slip - Detail E-Slip (status Confirm)
 * @param {(slip: object) => void} props.onConfirmed - Dipanggil dengan detail E-Slip terbaru setelah validasi lolos
 */
export function SpoValidationCard({ slip, onConfirmed }) {
  const [spoNumber, setSpoNumber] = useState("")
  const [spo, setSpo] = useState(null)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const checks = spo ? checkSpoItems(spo.items, slip.items) : []
  const canConfirm = Boolean(spo) && countSpoMismatches(checks) === 0 && !submitting

  async function handleConfirm() {
    setError("")
    setSubmitting(true)

    try {
      onConfirmed(await confirmSlipSpo(slip.slip_number, spo.spo_number))
    } catch (err) {
      setError(err.message || "Gagal memvalidasi SPO")
      setSubmitting(false)
    }
  }

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Validasi SPO</CardTitle>
        <CardDescription>
          Masukkan nomor SPO dan cocokkan dengan barang E-Slip.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="sm:w-96">
          <SpoLookup
            spoNumber={spoNumber}
            storeCode={slip.store_code}
            onSpoNumberChange={(value) => {
              setSpoNumber(value)
              setError("")
            }}
            onSpoChange={setSpo}
          />
        </div>

        {spo && <SpoItemChecks spo={spo} checks={checks} />}

        {error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Barang E-Slip tidak dapat diubah. Jika tidak sesuai dengan SPO, buat E-Slip baru.
          </p>
          <Button type="button" onClick={handleConfirm} disabled={!canConfirm} className="cursor-pointer gap-1.5">
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "Memvalidasi..." : "Validasi SPO"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
