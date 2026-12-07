import { useState } from "react"
import { AlertCircle, FileDown, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { getInvoicePdf } from "@/services/freshService"
import { downloadBlob } from "@/utils/download"

// Ikon saja sesuai permintaan; label lengkap ada di aria-label dan tooltip
export function InvoiceButton({ slipNumber, className }) {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState("")

  async function handleClick(e) {
    e.stopPropagation()
    setError("")
    setDownloading(true)

    try {
      downloadBlob(await getInvoicePdf(slipNumber), `Invoice-${slipNumber}.pdf`)
    } catch (err) {
      setError(err.message || "Invoice gagal dibuat")
    } finally {
      setDownloading(false)
    }
  }

  const label = error ? `Invoice gagal dibuat: ${error}. Klik untuk coba lagi` : "Unduh invoice (PDF)"

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleClick}
      disabled={downloading}
      aria-label={label}
      title={label}
      className={cn("cursor-pointer", error && "border-destructive text-destructive", className)}
    >
      {downloading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : error ? (
        <AlertCircle className="size-4" />
      ) : (
        <FileDown className="size-4" />
      )}
    </Button>
  )
}
