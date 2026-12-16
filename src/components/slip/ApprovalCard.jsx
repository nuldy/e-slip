import { Fragment, useState } from "react"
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
import { VoucherLineRow } from "@/components/slip/VoucherLineRow"
import { VoucherPicker } from "@/components/slip/VoucherPicker"
import { useApprovalOptions } from "@/hooks/useApprovalOptions"
import { useVoucherLines } from "@/hooks/useVoucherLines"
import { formatRupiah } from "@/utils/formatters"
import {
  findDuplicateInsuranceNumbers,
  findMissingInsuranceUnits,
  getInsuranceLines,
  removeInsuranceUnit,
  toInsuranceNumber,
  toInsuredUnits,
  toMissingInsuranceLabel,
  toUnitInsuranceNumbers,
} from "@/utils/insurance"
import { estimateSubtotal, isDeliveryItem, isGoodsItem, isValidQuantity } from "@/utils/slip"
import { getVoucherGroupTotals, getVoucherLineProblems, isVoucherAvailable } from "@/utils/voucher"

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
 * Penyesuaian SPV untuk E-Slip Need Approval: qty barang, E1 per barang, nomor atau hapus asuransi, dan voucher, lalu setujui atau tolak.
 * Total di sini hanya pratinjau; backend menghitung ulang semuanya saat E-Slip disetujui.
 *
 * @param {object} props
 * @param {object} props.slip - Detail E-Slip (status Need Approval)
 * @param {(slip: object) => void} props.onDecided - Dipanggil dengan detail E-Slip terbaru setelah disetujui atau ditolak
 */
export function ApprovalCard({ slip, onDecided }) {
  const { options, error, loading, reload } = useApprovalOptions(slip.slip_number)
  const [quantityEdits, setQuantityEdits] = useState({})
  const [e1ItemIds, setE1ItemIds] = useState(() => new Set())
  const [removedInsuranceIds, setRemovedInsuranceIds] = useState(() => new Set())
  const [insuranceNumberEdits, setInsuranceNumberEdits] = useState({})
  const [insuredUnitEdits, setInsuredUnitEdits] = useState({})
  const voucherLines = useVoucherLines()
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
  const savedInsuranceNumbers = new Map()
  for (const item of slip.items.filter((line) => line.insured_item_id)) {
    const id = String(item.insured_item_id)
    savedInsuranceNumbers.set(id, [...(savedInsuranceNumbers.get(id) ?? []), item.insurance_number ?? ""])
  }
  const goods = slip.items.filter(isGoodsItem).map((item) => {
    const id = String(item.id)
    const option = optionsById.get(id)
    const useE1 = e1ItemIds.has(id)
    const quantity = quantityEdits[id] ?? item.quantity
    const base = { ...item, quantity }
    return {
      id,
      item,
      base,
      quantityChanged: isValidQuantity(quantity) && Number(quantity) !== item.quantity,
      e1Percent: option?.e1_percent_discount ?? null,
      useE1,
      line: {
        ...base,
        brand: option?.brand,
        insurance_category: option?.insurance_category,
        effective_price: useE1 ? option.e1_price : item.effective_price,
      },
    }
  })

  const insuranceLines = getInsuranceLines(goods.map((good) => good.line), options.insurance_tiers)
  const insuredGoods = goods.filter((good) => insuranceLines.has(good.item.sku))
  const removedInsuranceGoods = insuredGoods.filter((good) => removedInsuranceIds.has(good.id))
  const keptInsuredGoods = insuredGoods.filter((good) => !removedInsuranceIds.has(good.id))
  const unitNumbersById = Object.fromEntries(
    keptInsuredGoods.map((good) => [
      good.id,
      toUnitInsuranceNumbers(
        insuranceNumberEdits[good.id] ?? savedInsuranceNumbers.get(good.id),
        toInsuredUnits(good.base.quantity, insuredUnitEdits[good.id])
      ),
    ])
  )
  const insuredLineOf = (good) => ({ ...insuranceLines.get(good.item.sku), quantity: unitNumbersById[good.id].length })
  const keptInsuranceLines = keptInsuredGoods.map(insuredLineOf)
  const partialInsuredGoods = keptInsuredGoods.filter((good) => unitNumbersById[good.id].length < toInsuredUnits(good.base.quantity))
  const uninsuredUnitCount =
    removedInsuranceGoods.reduce((sum, good) => sum + toInsuredUnits(good.base.quantity), 0) +
    partialInsuredGoods.reduce((sum, good) => sum + toInsuredUnits(good.base.quantity) - unitNumbersById[good.id].length, 0)
  const duplicateInsuranceKeys = findDuplicateInsuranceNumbers(Object.values(unitNumbersById))
  const e1Goods = goods.filter((good) => good.useE1)
  const quantityChangedGoods = goods.filter((good) => good.quantityChanged)

  const goodsTotal = sumSubtotals(goods.map((good) => good.base))
  const pricedGoodsTotal = sumSubtotals(goods.map((good) => good.line))
  const insuranceTotal = sumSubtotals(keptInsuranceLines)
  const { vouchers } = voucherLines
  const voucherTotal = sumSubtotals(vouchers)
  const total = Math.round((pricedGoodsTotal + insuranceTotal + voucherTotal) * 100) / 100

  const groupTotals = getVoucherGroupTotals(goods.map((good) => good.line), keptInsuranceLines)
  const problems = [
    ...goods
      .filter((good) => !isValidQuantity(good.base.quantity))
      .map((good) => `Qty ${good.item.item_name} berupa bilangan bulat minimal 1`),
    ...keptInsuredGoods.flatMap((good) => {
      const missingUnits = findMissingInsuranceUnits(unitNumbersById[good.id])
      if (missingUnits.length === 0) return []
      const label = toMissingInsuranceLabel(good.item.item_name, missingUnits, unitNumbersById[good.id].length)
      return [`Isi nomor asuransi ${label} atau hapus asuransinya`]
    }),
    duplicateInsuranceKeys.size > 0 && `Nomor asuransi tidak boleh sama: ${[...duplicateInsuranceKeys].join(", ")}`,
    ...getVoucherLineProblems(vouchers, groupTotals),
    total < 0 && "Total belanja tidak boleh kurang dari Rp 0. Kurangi voucher.",
  ].filter(Boolean)
  const voucherOptions = options.vouchers.filter((voucher) => isVoucherAvailable(voucher, groupTotals))

  const adjustments = [
    quantityChangedGoods.length > 0 && `Qty diubah pada ${quantityChangedGoods.length} item`,
    e1Goods.length > 0 && `E1 pada ${e1Goods.length} item`,
    vouchers.length > 0 && `${vouchers.length} voucher`,
    uninsuredUnitCount > 0 && `${uninsuredUnitCount} unit asuransi tidak dipakai`,
  ].filter(Boolean)

  const payload = {
    quantities: quantityChangedGoods.map((good) => ({ item_id: good.id, quantity: Number(good.base.quantity) })),
    e1_items: e1Goods.map((good) => ({ item_id: good.id, e1_percent_discount: good.e1Percent })),
    remove_insurance_item_ids: removedInsuranceGoods.map((good) => good.id),
    insured_quantities: partialInsuredGoods.map((good) => ({ item_id: good.id, quantity: unitNumbersById[good.id].length })),
    insurance_numbers: keptInsuredGoods.map((good) => ({
      item_id: good.id,
      numbers: unitNumbersById[good.id].map((number) => number.trim()),
    })),
    vouchers: voucherLines.payload,
  }

  function updateInsuranceNumber(id, unitIndex, value) {
    setInsuranceNumberEdits((prev) => {
      const numbers = [...(prev[id] ?? savedInsuranceNumbers.get(id) ?? [])]
      numbers[unitIndex] = toInsuranceNumber(value)
      return { ...prev, [id]: numbers }
    })
  }

  function removeInsuredUnit(id, unitIndex) {
    setInsuranceNumberEdits((prev) => ({ ...prev, [id]: removeInsuranceUnit(prev[id] ?? savedInsuranceNumbers.get(id), unitIndex) }))
    setInsuredUnitEdits((prev) => ({ ...prev, [id]: unitNumbersById[id].length - 1 }))
  }

  // Unit kembali penuh berarti mengikuti qty lagi
  function addInsuredUnit(good) {
    const nextCount = unitNumbersById[good.id].length + 1
    setInsuredUnitEdits((prev) => ({ ...prev, [good.id]: nextCount >= toInsuredUnits(good.base.quantity) ? undefined : nextCount }))
  }

  function restoreInsurance(id) {
    setRemovedInsuranceIds((prev) => toggleId(prev, id, false))
    setInsuredUnitEdits((prev) => ({ ...prev, [id]: undefined }))
  }

  function handleDialogChange(name) {
    return (open) => setDialog(open ? name : null)
  }

  return (
    <Card className="overflow-visible shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-bold">Persetujuan SPV</CardTitle>
        <CardDescription>
          Atur qty, E1, asuransi, dan voucher bila perlu, lalu setujui atau tolak E-Slip ini.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/70 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5">Barang</th>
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
                            Inden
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
                      <Input
                        aria-label={`Qty ${good.item.item_name}`}
                        type="number"
                        min={1}
                        step={1}
                        value={good.base.quantity}
                        onChange={(e) => setQuantityEdits((prev) => ({ ...prev, [good.id]: e.target.value }))}
                        disabled={isDeliveryItem(good.item)}
                        aria-invalid={!isValidQuantity(good.base.quantity) || undefined}
                        className="h-9"
                      />
                      {good.quantityChanged && (
                        <p className="mt-0.5 text-xs whitespace-nowrap text-muted-foreground">Awal: {good.item.quantity}</p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">{formatRupiah(estimateSubtotal(good.line))}</td>
                    <td className="px-3 py-2" />
                  </tr>
                  {insuranceLines.has(good.item.sku) &&
                    (removedInsuranceIds.has(good.id) ? (
                      <InsuranceRemovedRow
                        insuredItemName={good.item.item_name}
                        onRestore={() => restoreInsurance(good.id)}
                      />
                    ) : (
                      <InsuranceItemRow
                        line={insuredLineOf(good)}
                        subtotal={estimateSubtotal(insuredLineOf(good))}
                        insuredItemName={good.item.item_name}
                        unitNumbers={unitNumbersById[good.id]}
                        totalUnits={toInsuredUnits(good.base.quantity)}
                        onInsuranceNumberChange={(unitIndex, value) => updateInsuranceNumber(good.id, unitIndex, value)}
                        duplicateKeys={duplicateInsuranceKeys}
                        onRemoveUnit={(unitIndex) => removeInsuredUnit(good.id, unitIndex)}
                        onAddUnit={() => addInsuredUnit(good)}
                        onRemove={() => setRemovedInsuranceIds((prev) => toggleId(prev, good.id, true))}
                      />
                    ))}
                </Fragment>
              ))}
              {vouchers.map((voucher) => (
                <VoucherLineRow
                  key={voucher.sku}
                  voucher={voucher}
                  onQuantityChange={(quantity) => voucherLines.updateVoucherQuantity(voucher.sku, quantity)}
                  onRemove={() => voucherLines.removeVoucher(voucher.sku)}
                />
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-foreground">Tambah voucher</p>
          <VoucherPicker
            vouchers={voucherOptions}
            onSelect={voucherLines.addVoucher}
            selectedQuantities={voucherLines.selectedQuantities}
          />
        </div>

        <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3 sm:w-80">
            <dl className="flex flex-col gap-1.5 text-sm">
              <SummaryRow label="Barang" value={formatRupiah(goodsTotal)} />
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
