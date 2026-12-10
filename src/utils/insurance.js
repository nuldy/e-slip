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

// Pratinjau baris asuransi per SKU barang (qty mengikuti barang); baris final ditentukan backend saat disimpan
export function getInsuranceLines(items, tiers) {
  const lines = new Map()
  for (const item of items) {
    const tier = findInsuranceTier(tiers, item)
    if (tier) lines.set(item.sku, { ...tier.item, quantity: item.quantity })
  }
  return lines
}
