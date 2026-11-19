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

// Hanya barang yang asuransinya dihapus sales yang membawa penanda; barang lain tetap diasuransikan otomatis oleh backend
export function getInsurancePayload(item) {
  return item.skip_insurance ? { skip_insurance: true } : {}
}
