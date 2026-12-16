// Aturan sama dengan backend: huruf, angka, atau tanda hubung, maksimal 10 karakter
const INSURANCE_NUMBER_PATTERN = /^[A-Za-z0-9-]{1,10}$/
export const INSURANCE_NUMBER_MAX_LENGTH = 10

export function isValidInsuranceNumber(value) {
  return INSURANCE_NUMBER_PATTERN.test(String(value ?? "").trim())
}

// Karakter di luar aturan dibuang saat diketik agar isian selalu valid
export function toInsuranceNumber(value) {
  return String(value ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, INSURANCE_NUMBER_MAX_LENGTH)
}

// Aturan pencocokan sama dengan backend: kategori dari katalog, harga final per unit dibulatkan ke rupiah penuh
function findInsuranceTier(tiers, item) {
  const price = Math.round(Number(item.effective_price))
  return (
    tiers.find(
      (tier) => tier.category === item.insurance_category && price >= tier.min_price && price <= tier.max_price
    ) ?? null
  )
}

// Pratinjau premi per SKU barang (qty mengikuti barang); backend menyimpannya sebagai satu baris per unit
export function getInsuranceLines(items, tiers) {
  const lines = new Map()
  for (const item of items) {
    const tier = findInsuranceTier(tiers, item)
    if (tier) lines.set(item.sku, { ...tier.item, quantity: item.quantity })
  }
  return lines
}

// Slot nomor per unit sepanjang qty; slot di luar qty disimpan pemanggil agar kembali bila qty dinaikkan lagi
export function toUnitInsuranceNumbers(numbers, quantity) {
  const units = Number(quantity)
  const length = Number.isInteger(units) && units > 0 ? units : 0
  return Array.from({ length }, (_, unitIndex) => numbers?.[unitIndex] ?? "")
}

export function findMissingInsuranceUnits(unitNumbers) {
  return unitNumbers.flatMap((number, unitIndex) => (isValidInsuranceNumber(number) ? [] : [unitIndex + 1]))
}

// Aturan sama dengan backend: nomor polis unik tanpa membedakan huruf besar/kecil
export function toInsuranceNumberKey(value) {
  return String(value ?? "").trim().toUpperCase()
}

export function findDuplicateInsuranceNumbers(unitNumberLists) {
  const seen = new Set()
  const duplicates = new Set()
  for (const key of unitNumberLists.flat().map(toInsuranceNumberKey).filter(Boolean)) {
    if (seen.has(key)) duplicates.add(key)
    seen.add(key)
  }
  return duplicates
}

// Label unit kosong untuk pesan "lengkapi", mis. "LG TV unit 2, 3"; barang qty 1 cukup namanya
export function toMissingInsuranceLabel(itemName, missingUnits, unitCount) {
  return unitCount > 1 ? `${itemName} unit ${missingUnits.join(", ")}` : itemName
}

// Unit yang diasuransikan: pilihan SPV (dibatasi qty), selain itu semua unit
export function toInsuredUnits(quantity, insuredCount) {
  const units = Number(quantity)
  const total = Number.isInteger(units) && units > 0 ? units : 0
  return insuredCount === undefined ? total : Math.min(insuredCount, total)
}

// Hapus satu unit; nomor unit sesudahnya bergeser agar tetap urut
export function removeInsuranceUnit(numbers, unitIndex) {
  return Array.from(numbers ?? [], (number) => number ?? "").filter((_, index) => index !== unitIndex)
}
