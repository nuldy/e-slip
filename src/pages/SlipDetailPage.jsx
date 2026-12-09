import { lazy, Suspense } from "react"
import { Link, useParams } from "react-router"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { LoadingState } from "@/components/common/LoadingState"
import { ErrorState } from "@/components/common/ErrorState"
import { PaymentSuccessDialog } from "@/components/slip/PaymentSuccessDialog"
import { SlipBarcode } from "@/components/slip/SlipBarcode"
import { SlipCreator } from "@/components/slip/SlipCreator"
import { SlipReturnsCard } from "@/components/slip/SlipReturnsCard"
import { SlipStatusBadge } from "@/components/slip/SlipStatusBadge"
import { SpoValidationCard } from "@/components/slip/SpoValidationCard"
import { InvoiceButton } from "@/components/slip/InvoiceButton"
import { useAuth } from "@/hooks/useAuth"
import { useSlipDetail } from "@/hooks/useSlipDetail"
import { cn } from "@/lib/utils"
import { getE1DiscountTotal } from "@/utils/e1Promo"
import { formatDate, formatDateTime, formatPercent, formatRupiah } from "@/utils/formatters"
import {
  getApprovalLog,
  getApprovalRemarks,
  getChangeSourceLabel,
  getInactiveBarcodeMessage,
  getRejectReason,
  getStatusBadgeClass,
  getStatusLogActor,
  isBarcodeActive,
  isDeliveryItem,
  isE1Item,
  isInsuranceItem,
  isReturnLog,
  isReturnSlip,
  isVoucherItem,
} from "@/utils/slip"
import { getDivisionConfig, getUserDivision, isFreshSlip } from "@/utils/division"
import { getFreshStatusTimeText } from "@/utils/fresh"
import { isSupervisor } from "@/utils/user"

// Panel persetujuan hanya dibuka SPV, jadi dimuat terpisah agar bundle utama tidak bertambah
const ApprovalCard = lazy(() =>
  import("@/components/slip/ApprovalCard").then((module) => ({ default: module.ApprovalCard }))
)

// Kartu dan notifikasi booking Fresh hanya dibuka sales Fresh, jadi ikut dimuat terpisah
const FreshBookingCard = lazy(() =>
  import("@/components/slip/FreshBookingCard").then((module) => ({ default: module.FreshBookingCard }))
)
const FreshPaymentDialog = lazy(() =>
  import("@/components/slip/FreshPaymentDialog").then((module) => ({ default: module.FreshPaymentDialog }))
)

const ERROR_MESSAGES = {
  404: "E-Slip tidak ditemukan.",
}

// 403 memakai pesan backend karena alasannya bisa toko lain, divisi lain, atau bukan slip milik user
const NO_RETRY_STATUSES = [403, 404]

function getStatusTimeText(slip, approvalLog) {
  switch (slip.status) {
    case "Need Approval":
      return `Menunggu persetujuan SPV, berlaku sampai ${formatDateTime(slip.expired_at)}`
    case "Rejected":
      return `Ditolak pada ${formatDateTime(approvalLog?.created_at)}`
    case "Confirm":
      return `Menunggu validasi SPO, berlaku sampai ${formatDateTime(slip.expired_at)}`
    case "Locked":
      return `Sedang diproses kasir sejak ${formatDateTime(slip.locked_at)}`
    case "Paid":
      return `Dibayar pada ${formatDateTime(slip.paid_at)}`
    case "Cancelled":
      return slip.cancelled_at ? `Dibatalkan pada ${formatDateTime(slip.cancelled_at)}` : "Dibatalkan"
    case "Returned":
      return `Diretur pada ${formatDateTime(slip.created_at)}`
    case "Expired":
      return `Kedaluwarsa sejak ${formatDateTime(slip.expired_at)}`
    default:
      return `Berlaku sampai ${formatDateTime(slip.expired_at)}`
  }
}

function LiveIndicator({ failed }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", failed ? "text-amber-700" : "text-muted-foreground")}>
      <span className={cn("size-2 rounded-full", failed ? "bg-amber-500" : "animate-pulse bg-emerald-500")} />
      {failed ? "Gagal memperbarui status, mencoba lagi..." : "Status diperbarui otomatis"}
    </span>
  )
}

function InfoField({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground">{children || "-"}</span>
    </div>
  )
}

// Slip asal: total semua retur. Slip retur: dihitung sampai retur ini
function ReturnSummary({ summary, returnSlip }) {
  return (
    <div className="mt-2 space-y-0.5 text-sm text-muted-foreground">
      {returnSlip && <p>Total slip asal {formatRupiah(summary.original_total)}</p>}
      <p className="text-red-600">
        {returnSlip ? "Total retur s.d. slip ini" : "Total retur"} −{formatRupiah(summary.returned_total)}
      </p>
      <p className="font-semibold text-foreground">Setelah retur {formatRupiah(summary.total_after_return)}</p>
    </div>
  )
}

export function SlipDetailPage() {
  const { slipNumber } = useParams()
  const { user } = useAuth()
  const supervisor = isSupervisor(user)
  const listConfig = getDivisionConfig(getUserDivision(user))
  const {
    slip,
    error,
    loading,
    live,
    refreshFailed,
    reload,
    replaceSlip,
    paymentConfirmed,
    dismissPaymentConfirmed,
  } = useSlipDetail(slipNumber, { watchApproval: !supervisor })

  const indentItems = slip?.items.filter((item) => item.is_indent) ?? []
  const returnSlip = Boolean(slip) && isReturnSlip(slip)
  const hasE1Items = slip?.items.some(isE1Item) ?? false
  const approvalLog = slip ? getApprovalLog(slip) : null
  const rejected = approvalLog?.new_status === "Rejected"
  const approvalRemarks = approvalLog && !rejected ? getApprovalRemarks(approvalLog) : null
  const freshSlip = isFreshSlip(slip)
  const slipFeatures = getDivisionConfig(slip?.division).features

  return (
    <div className="w-full space-y-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink>
              <Link to={listConfig.listPath}>{listConfig.listTitle}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-mono">{slipNumber}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {loading ? (
        <LoadingState label="Memuat detail e-slip..." />
      ) : error ? (
        <ErrorState
          message={ERROR_MESSAGES[error.status] || error.message}
          onRetry={NO_RETRY_STATUSES.includes(error.status) ? undefined : reload}
        >
          <Link to={listConfig.listPath} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Kembali ke daftar
          </Link>
        </ErrorState>
      ) : (
        <>
          <Card className="shadow-xs">
            <CardContent className="flex flex-col items-center gap-2 text-center">
              {isBarcodeActive(slip.status) ? (
                <SlipBarcode value={slip.barcode} />
              ) : (
                <>
                  <p className="font-mono text-xl font-bold tracking-wider text-foreground sm:text-3xl">
                    {slip.slip_number}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {getInactiveBarcodeMessage(slip.status, slip.division)}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {slip.status === "Need Approval" && supervisor && (
            <Suspense
              fallback={
                <Card className="shadow-xs">
                  <LoadingState label="Memuat opsi persetujuan..." />
                </Card>
              }
            >
              <ApprovalCard slip={slip} onDecided={replaceSlip} />
            </Suspense>
          )}

          {slip.status === "Confirm" && !freshSlip && <SpoValidationCard slip={slip} onConfirmed={replaceSlip} />}

          {freshSlip && (
            <Suspense
              fallback={
                <Card className="shadow-xs">
                  <LoadingState label="Memuat data booking..." />
                </Card>
              }
            >
              <FreshBookingCard slip={slip} canEditDp={!supervisor} onDpSaved={replaceSlip} />
            </Suspense>
          )}

          <Card className="shadow-xs">
            <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Status
                </span>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <SlipStatusBadge status={slip.status} />
                  <span>{freshSlip ? getFreshStatusTimeText(slip) : getStatusTimeText(slip, approvalLog)}</span>
                  {slip.fresh?.invoice_available && <InvoiceButton slipNumber={slip.slip_number} />}
                </div>
                {live && <LiveIndicator failed={refreshFailed} />}
              </div>
              <div className="sm:text-right">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {returnSlip ? "Total Retur" : "Total Belanja"}
                </span>
                <p className="text-2xl font-bold text-foreground">{formatRupiah(slip.total_estimated)}</p>
                <p className="text-sm text-muted-foreground">
                  {slip.total_items} barang · {slip.total_quantity} pcs
                </p>
                {slip.return_summary && <ReturnSummary summary={slip.return_summary} returnSlip={returnSlip} />}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold">Informasi Pesanan</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <InfoField label="Nama pelanggan">{slip.customer_name}</InfoField>
              <InfoField label="No HP">{slip.customer_phone}</InfoField>
              {slipFeatures.spo && (
                <>
                  <InfoField label="Alamat kirim">{slip.shipping_address}</InfoField>
                  <InfoField label="SPO">{slip.is_spo ? `Ya · ${slip.spo_number}` : "Tidak"}</InfoField>
                </>
              )}
              {slipFeatures.indent && (
                <InfoField label="Inden Supplier">
                  {indentItems.length > 0 ? `Ya · ${indentItems.length} barang` : "Tidak"}
                </InfoField>
              )}
              <InfoField label="Dibuat oleh">
                <SlipCreator slip={slip} withNik />
              </InfoField>
              <InfoField label="Dibuat pada">{formatDateTime(slip.created_at)}</InfoField>
              {approvalLog && (
                <InfoField label={rejected ? "Ditolak oleh" : "Disetujui oleh"}>{getStatusLogActor(approvalLog)}</InfoField>
              )}
              {rejected && <InfoField label="Alasan ditolak">{getRejectReason(approvalLog)}</InfoField>}
              {approvalRemarks && <InfoField label="Catatan persetujuan">{approvalRemarks}</InfoField>}
              {slip.pos_trx_number && (
                <InfoField label="No. Transaksi">{slip.pos_trx_number}</InfoField>
              )}
              {slip.paid_by_cashier_name && (
                <InfoField label="Kasir">{slip.paid_by_cashier_name}</InfoField>
              )}
              {returnSlip && (
                <>
                  <InfoField label="Slip asal">
                    <Link to={`/slips/${slip.ref_slip_number}`} className="font-mono hover:underline">
                      {slip.ref_slip_number}
                    </Link>
                  </InfoField>
                  <InfoField label="Struk retur">{slip.return_receipt_number}</InfoField>
                </>
              )}
            </CardContent>
          </Card>

          {slip.returns.length > 0 && <SlipReturnsCard returns={slip.returns} />}

          <div className="w-full overflow-hidden rounded-xl border bg-card shadow-xs">
            <Table className="w-full">
              <TableHeader className="bg-muted/70 border-b">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6">SKU</TableHead>
                  <TableHead className="px-6">Barang</TableHead>
                  <TableHead className="px-6 text-right">Qty</TableHead>
                  <TableHead className="px-6 text-right">{returnSlip ? "Harga Retur" : "NSP/PSP"}</TableHead>
                  {hasE1Items && <TableHead className="px-6 text-right">Diskon E1</TableHead>}
                  <TableHead className="px-6 text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slip.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="px-6 font-mono text-sm">{item.sku}</TableCell>
                    <TableCell className="px-6">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.item_name}
                        {isDeliveryItem(item) && (
                          <Badge variant="secondary" className="font-normal">
                            Ongkos kirim
                          </Badge>
                        )}
                        {isInsuranceItem(item) && (
                          <Badge variant="secondary" className="font-normal">
                            Asuransi
                          </Badge>
                        )}
                        {item.insurance_number && (
                          <span className="text-xs text-muted-foreground">
                            No. <span className="font-mono text-foreground">{item.insurance_number}</span>
                          </span>
                        )}
                        {isE1Item(item) && (
                          <Badge variant="secondary" className="font-normal">
                            E1 −{formatPercent(item.e1_percent_discount)}
                          </Badge>
                        )}
                        {isVoucherItem(item) && (
                          <Badge variant="secondary" className="font-normal">
                            Voucher
                          </Badge>
                        )}
                        {item.is_indent && (
                          <Badge variant="secondary" className="font-normal">
                            Inden
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-6 text-right">{item.quantity}</TableCell>
                    <TableCell className="px-6 text-right">{formatRupiah(item.e1_base_price ?? item.effective_price)}</TableCell>
                    {hasE1Items && (
                      <TableCell className="px-6 text-right">
                        {isE1Item(item) ? `−${formatRupiah(getE1DiscountTotal(item))}` : "-"}
                      </TableCell>
                    )}
                    <TableCell className="px-6 text-right font-semibold">{formatRupiah(item.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={hasE1Items ? 5 : 4} className="px-6 text-right font-semibold">
                    {returnSlip ? "Total Retur" : "Total Belanja"}
                  </TableCell>
                  <TableCell className="px-6 text-right font-bold">{formatRupiah(slip.total_estimated)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          {indentItems.length > 0 && (
            <Card className="shadow-xs">
              <CardHeader>
                <CardTitle className="text-base font-bold">Inden Supplier</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-lg border">
                  <Table className="w-full">
                    <TableHeader className="bg-muted/70 border-b">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="px-4">Barang</TableHead>
                        <TableHead className="px-4">PIC Supplier</TableHead>
                        <TableHead className="px-4">Kontak Supplier</TableHead>
                        <TableHead className="px-4">Tanggal Datang</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {indentItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="px-4">
                            <p className="font-medium text-foreground">{item.item_name}</p>
                            <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                          </TableCell>
                          <TableCell className="px-4">{item.indent_supplier_pic}</TableCell>
                          <TableCell className="px-4">{item.indent_supplier_contact || "-"}</TableCell>
                          <TableCell className="px-4">{formatDate(item.indent_arrival_date)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-bold">Riwayat Status</CardTitle>
            </CardHeader>
            <CardContent>
              {slip.status_logs.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada riwayat status.</p>
              ) : (
                <ol className="space-y-4 border-l pl-5">
                  {slip.status_logs.map((log) => (
                    <li key={log.id} className="relative">
                      <span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-brand" />
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {log.previous_status && log.previous_status !== log.new_status && (
                          <>
                            <span className="text-muted-foreground">{log.previous_status}</span>
                            <span className="text-muted-foreground">→</span>
                          </>
                        )}
                        <SlipStatusBadge status={log.new_status} />
                        {isReturnLog(log) && (
                          <Badge variant="outline" className={getStatusBadgeClass("Returned")}>
                            Retur
                          </Badge>
                        )}
                        <span className="text-muted-foreground">{formatDateTime(log.created_at)}</span>
                      </div>
                      <p className="mt-1 text-sm text-foreground">
                        {log.notes || "-"}{" "}
                        <span className="text-muted-foreground">
                          · oleh {getStatusLogActor(log)} · {getChangeSourceLabel(log)}
                        </span>
                      </p>
                      {(log.trx_number || log.cashier_name) && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {log.trx_number && (
                            <span>
                              No. Transaksi:{" "}
                              <span className="font-mono font-medium text-foreground">
                                {log.trx_number}
                              </span>
                            </span>
                          )}
                          {log.cashier_name && (
                            <span>
                              Kasir:{" "}
                              <span className="font-medium text-foreground">
                                {log.changed_by}
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {freshSlip ? (
            <Suspense fallback={null}>
              <FreshPaymentDialog
                slip={slip}
                listPath={listConfig.listPath}
                open={paymentConfirmed}
                onOpenChange={(open) => {
                  if (!open) dismissPaymentConfirmed()
                }}
              />
            </Suspense>
          ) : (
            <PaymentSuccessDialog
              slip={slip}
              open={paymentConfirmed}
              onOpenChange={(open) => {
                if (!open) dismissPaymentConfirmed()
              }}
            />
          )}
        </>
      )}
    </div>
  )
}
