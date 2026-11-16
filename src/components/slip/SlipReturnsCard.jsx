import { Link } from "react-router"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import { formatDateTime, formatRupiah } from "@/utils/formatters"

// Slip retur milik slip asal (dibuat otomatis saat POS mengirim retur); status slip asal tetap Paid
export function SlipReturnsCard({ returns }) {
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Retur</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-lg border">
          <Table className="w-full">
            <TableHeader className="bg-muted/70 border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4">No. Slip Retur</TableHead>
                <TableHead className="px-4">Tanggal Retur</TableHead>
                <TableHead className="px-4 text-right">Qty</TableHead>
                <TableHead className="px-4 text-right">Total Retur</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {returns.map((returnSlip) => (
                <TableRow key={returnSlip.slip_number}>
                  <TableCell className="px-4 font-mono">
                    <Link to={`/slips/${returnSlip.slip_number}`} className="hover:underline">
                      {returnSlip.slip_number}
                    </Link>
                  </TableCell>
                  <TableCell className="px-4">{formatDateTime(returnSlip.created_at)}</TableCell>
                  <TableCell className="px-4 text-right">{returnSlip.total_quantity} pcs</TableCell>
                  <TableCell className="px-4 text-right font-semibold text-red-600">
                    −{formatRupiah(returnSlip.total_refund)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
