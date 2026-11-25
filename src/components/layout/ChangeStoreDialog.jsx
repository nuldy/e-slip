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

export function ChangeStoreDialog({ open, onOpenChange, onConfirm }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ganti toko?</DialogTitle>
          <DialogDescription>
            Isian E-Slip yang sedang dibuat akan hilang, karena harga, ongkos kirim, dan asuransi mengikuti toko.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <DialogClose className={buttonVariants({ variant: "outline" })}>Batal</DialogClose>
          <Button onClick={onConfirm}>Ganti toko</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
