import { Badge } from "@/components/ui/badge"

// Slip lama yang pembuatnya tidak ada di users tetap menampilkan NIK
export function SlipCreator({ slip, withNik = false, isSelf = false }) {
  const name = slip.created_by_name || slip.created_by

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>{withNik && slip.created_by_name ? `${name} (${slip.created_by})` : name}</span>
      {isSelf && <span className="text-muted-foreground">(Anda)</span>}
      {slip.created_by_role === "spv" && (
        <Badge variant="outline" className="h-5 px-1.5 font-normal">
          SPV
        </Badge>
      )}
    </span>
  )
}
