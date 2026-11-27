import { Fragment, useState } from "react"
import { Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ErrorState } from "@/components/common/ErrorState"
import { LoadingState } from "@/components/common/LoadingState"
import { ApproveSlipDialog } from "@/components/slip/ApproveSlipDialog"
import { E1PromoToggle } from "@/components/slip/E1PromoToggle"
import { InsuranceItemRow, InsuranceRemovedRow } from "@/components/slip/InsuranceItemRow"
import { RejectSlipDialog } from "@/components/slip/RejectSlipDialog"
import { VoucherPicker } from "@/components/slip/VoucherPicker"
import { useApprovalOptions } from "@/hooks/useApprovalOptions"
import { formatRupiah } from "@/utils/formatters"
import { getInsuranceLines } from "@/utils/insurance"
import { estimateSubtotal, isDeliveryItem, isGoodsItem, isValidQuantity } from "@/utils/slip"
import { VOUCHER_SCOPES, getVoucherGroupTotals, getVoucherProblems } from "@/utils/voucher"

function toggleId(ids, id, included) {
  const next = new Set(ids)
  if (included) next.add(id)
  else next.delete(id)
  return next
}

function sumSubtotals(lines) {
  return Math.round(lines.reduce((sum, line) => sum + estimateSubtotal(line), 0) * 100) / 100
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{value}</dd>
    </div>
  )
}

/**
 * Penyesuaian SPV untuk E-Slip Need Approval: E1 per barang, hapus asuransi, dan voucher, lalu setujui atau tolak.
 * Total di sini hanya pratinjau; backend menghitung ulang semuanya saat E-Slip disetujui.
 *
 * @param {object} props
 * @param {object} props.slip - Detail E-Slip (status Need Approval)
 * @param {(slip: object) => void} props.onDecided - Dipanggil dengan detail E-Slip terbaru setelah disetujui atau ditolak
 */
export function ApprovalCard({ slip, onDecided }) {
  const { options, error, loading, reload } = useApprovalOptions(slip.slip_number)
  const [e1ItemIds, setE1ItemIds] = useState(() => new Set())
  const [removedInsuranceIds, setRemovedInsuranceIds] = useState(() => new Set())
  const [vouchers, setVouchers] = useState([])
  const [dialog, setDialog] = useState(null)

  if (loading || error) {
    return (
      <Card className="shadow-xs">
        {loading ? (
          <LoadingState label="Memuat opsi persetujuan..." />
        ) : (
          <ErrorState message={`Opsi persetujuan gagal dimuat: ${error.message}`} onRetry={reload} />
        )}
      </Card>
    )
  }

  const optionsById = new Map(options.items.map((option) => [option.item_id, option]))
  const goods = slip.items.filter(isGoodsItem).map((item) => {
    const id = String(item.id)
    const option = optionsById.get(id)
    const useE1 = e1ItemIds.has(id)
    return {
      id,
      item,
      e1Percent: option?.e1_percent_discount ?? null,
      useE1,
      line: {
        ...item,
        brand: option?.brand,
        insurance_category: option?.insurance_category,
        effective_price: useE1 ? option.e1_price : item.effective_price,
      },
    }
  })

  const insuranceLines = getInsuranceLines(goods.map((good) => good.line), options.insurance_tiers)
  const insuredGoods = goods.filter((good) => insuranceLines.has(good.item.sku))
  const removedInsuranceGoods = insuredGoods.filter((good) => removedInsuranceIds.has(good.id))
  const keptInsuranceLines = insuredGoods
    .filter((good) => !removedInsuranceIds.has(good.id))
    .map((good) => insuranceLines.get(good.item.sku))
  const e1Goods = goods.filter((good) => good.useE1)

  const goodsTotal = sumSubtotals(goods.map((good) => good.item))
  const pricedGoodsTotal = sumSubtotals(goods.map((good) => good.line))
  const insuranceTotal = sumSubtotals(keptInsuranceLines)
  const voucherTotal = sumSubtotals(vouchers)
  const total = Math.round((pricedGoodsTotal + insuranceTotal + voucherTotal) * 100) / 100

  const voucherProblems = getVoucherProblems(
    vouchers.map((voucher) => ({ ...voucher, subtotal: estimateSubtotal(voucher) })),
    getVoucherGroupTotals(goods.map((good) => good.line), keptInsuranceLines)
  )
  const problems = [
    vouchers.some((voucher) => !isValidQuantity(voucher.quantity)) && "Qty voucher berupa bilangan bulat minimal 1",
    ...voucherProblems,
    total < 0 && "Total belanja tidak boleh kurang dari Rp 0. Kurangi voucher.",
  ].filter(Boolean)
  const voucherOptions = options.vouchers.filter(
    (voucher) => voucher.applies_to !== VOUCHER_SCOPES.INSURANCE || keptInsuranceLines.length > 0
  )

  const adjustments = [
    e1Goods.length > 0 && `E1 pada ${e1Goods.length} item`,
    vouchers.length > 0 && `${vouchers.length} voucher`,
    removedInsuranceGoods.length > 0 && `${removedInsuranceGoods.length} asuransi tidak dipakai`,
  ].filter(Boolean)

  const payload = {
    e1_items: e1Goods.map((good) => ({ item_id: good.id, e1_percent_discount: good.e1Percent })),
    remove_insurance_item_ids: removedInsuranceGoods.map((good) => good.id),
    vouchers: vouchers.map((voucher) => ({ sku: voucher.sku, quantity: Number(voucher.quantity) })),
  }

  function addVoucher(voucher) {
    setVouchers((prev) => {
      if (!prev.some((line) => line.sku === voucher.sku)) return [...prev, { ...voucher, quantity: "1" }]
      return prev.map((line) =>
        line.sku === voucher.sku ? { ...line, quantity: String((Number(line.quantity) || 0) + 1) } : line
      )
    })
  }

  function updateVoucherQuantity(sku, quantity) {
    setVouchers((prev) => prev.map((line) => (line.sku === sku ? { ...line, quantity } : line)))
  }

  function removeVoucher(sku) {
    setVouchers((prev) => prev.filter((line) => line.sku !== sku))
  }

  function handleDialogChange(name) {
    return (open) => setDialog(open ? name : null)
  }

  return (
    <Card className="overflow-visible shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Persetujuan SPV</CardTitle>
        <CardDescription>
          Atur E1, asuransi, dan voucher bila perlu, lalu setujui atau tolak E-Slip ini.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/70 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5 w-36 text-right">Harga</th>
                <th className="px-3 py-2.5 w-24">Qty</th>
                <th className="px-3 py-2.5 w-36 text-right">Subtotal</th>
                <th className="px-3 py-2.5 w-12" />
              </tr>
            </thead>
            <tbody>
              {goods.map((good) => (
                <Fragment key={good.id}>
                  <tr className="border-t align-middle">
                    <td className="px-3 py-2">
                      <p className="font-medium text-foreground">{good.item.item_name}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-xs text-muted-foreground">{good.item.sku}</p>
                        {isDeliveryItem(good.item) && (
                          <Badge variant="secondary" className="font-normal">
                            Ongkos kirim
                          </Badge>
                        )}
                        {good.item.is_indent && (
                          <Badge variant="secondary" className="font-normal">
                            Indent
                          </Badge>
                        )}
                        {Boolean(good.e1Percent) && (
                          <E1PromoToggle
                            id={`e1-${good.id}`}
                            percent={good.e1Percent}
                            checked={good.useE1}
                            onCheckedChange={(checked) => setE1ItemIds((prev) => toggleId(prev, good.id, checked))}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <p className="font-medium">{formatRupiah(good.line.effective_price)}</p>
                      {good.useE1 ? (
                        <p className="text-xs text-muted-foreground line-through">{formatRupiah(good.item.effective_price)}</p>
                      ) : (
                        good.item.discount_price !== null && (
                          <p className="text-xs text-muted-foreground line-through">{formatRupiah(good.item.original_price)}</p>
                        )
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Input aria-label={`Qty ${good.item.item_name}`} type="number" value={good.item.quantity} disabled className="h-9" />
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{formatRupiah(estimateSubtotal(good.line))}</td>
                    <td className="px-3 py-2" />
                  </tr>
                  {insuranceLines.has(good.item.sku) &&
                    (removedInsuranceIds.has(good.id) ? (
                      <InsuranceRemovedRow
                        insuredItemName={good.item.item_name}
                        onRestore={() => setRemovedInsuranceIds((prev) => toggleId(prev, good.id, false))}
                      />
                    ) : (
                      <InsuranceItemRow
                        line={insuranceLines.get(good.item.sku)}
                        subtotal={estimateSubtotal(insuranceLines.get(good.item.sku))}
                        insuredItemName={good.item.item_name}
                        onRemove={() => setRemovedInsuranceIds((prev) => toggleId(prev, good.id, true))}
                      />
                    ))}
                </Fragment>
              ))}
              {vouchers.map((voucher) => (
                <tr key={voucher.sku} className="border-t align-middle">
                  <td className="px-3 py-2">
                    <p className="font-medium text-foreground">{voucher.item_name}</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-xs text-muted-foreground">{voucher.sku}</p>
                      <Badge variant="secondary" className="font-normal">
                        Voucher
                      </Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-medium">{formatRupiah(voucher.effective_price)}</td>
                  <td className="px-3 py-2">
                    <Input
                      aria-label={`Qty ${voucher.item_name}`}
                      type="number"
                      min={1}
                      step={1}
                      value={voucher.quantity}
                      onChange={(e) => updateVoucherQuantity(voucher.sku, e.target.value)}
                      className="h-9"
                    />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{formatRupiah(estimateSubtotal(voucher))}</td>
                  <td className="px-3 py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus ${voucher.item_name}`}
                      onClick={() => removeVoucher(voucher.sku)}
                      className="cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-foreground">Tambah voucher</p>
          <VoucherPicker
            vouchers={voucherOptions}
            onSelect={addVoucher}
            selectedQuantities={Object.fromEntries(vouchers.map((voucher) => [voucher.sku, Number(voucher.quantity) || 0]))}
          />
        </div>

        <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:w-80">
            <dl className="flex flex-col gap-1.5 text-sm">
              <SummaryRow label="Item" value={formatRupiah(goodsTotal)} />
              {pricedGoodsTotal < goodsTotal && (
                <SummaryRow label="Diskon E1" value={`−${formatRupiah(goodsTotal - pricedGoodsTotal)}`} />
              )}
              {keptInsuranceLines.length > 0 && <SummaryRow label="Asuransi" value={formatRupiah(insuranceTotal)} />}
              {vouchers.length > 0 && <SummaryRow label="Voucher" value={formatRupiah(voucherTotal)} />}
              <div className="flex items-center justify-between gap-3 border-t border-input pt-2">
                <dt className="font-semibold text-foreground">Total belanja</dt>
                <dd className="text-lg font-bold text-foreground">{formatRupiah(total)}</dd>
              </div>
              {total !== slip.total_estimated && (
                <p className="text-right text-xs text-muted-foreground">Sebelumnya {formatRupiah(slip.total_estimated)}</p>
              )}
            </dl>

            {problems.length > 0 && (
              <ul role="alert" className="list-disc space-y-0.5 rounded-md bg-secondary p-3 pl-8 text-sm text-secondary-foreground">
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog("reject")}
              className="cursor-pointer border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              Tolak
            </Button>
            <Button type="button" onClick={() => setDialog("approve")} disabled={problems.length > 0} className="cursor-pointer">
              Setujui
            </Button>
          </div>
        </div>
      </CardContent>

      <ApproveSlipDialog
        open={dialog === "approve"}
        onOpenChange={handleDialogChange("approve")}
        slip={slip}
        payload={payload}
        adjustments={adjustments}
        total={total}
        onApproved={onDecided}
      />
      <RejectSlipDialog
        open={dialog === "reject"}
        onOpenChange={handleDialogChange("reject")}
        slipNumber={slip.slip_number}
        onRejected={onDecided}
      />
    </Card>
  )
}
