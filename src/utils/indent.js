let lastRowKey = 0

// Baris tambahan menyalin data supplier dari baris sebelumnya karena biasanya supplier-nya sama
export function createIndentRow(source) {
  lastRowKey += 1
  return {
    key: lastRowKey,
    sku: "",
    supplierPic: source?.supplierPic ?? "",
    supplierContact: source?.supplierContact ?? "",
    arrivalDate: source?.arrivalDate ?? "",
  }
}

// Slip dengan satu item: item itu otomatis menjadi item indent. Item yang sudah tidak ada di slip dianggap belum dipilih
export function getIndentEntries(rows, items) {
  if (items.length === 1) return [{ ...rows[0], sku: items[0].sku }]
  return rows
    .slice(0, Math.max(items.length, 1))
    .map((row) => ({ ...row, sku: items.some((item) => item.sku === row.sku) ? row.sku : "" }))
}

// Item yang tadinya otomatis terpilih (slip satu item) tetap terpilih saat item kedua ditambahkan
export function keepAutoIndentItem(rows, items) {
  if (items.length !== 1 || rows[0].sku) return rows
  return [{ ...rows[0], sku: items[0].sku }, ...rows.slice(1)]
}

// Baris yang memakai item yang dihapus: baris pertama dikosongkan, baris berikutnya dihapus
export function removeIndentItem(rows, sku, remainingItemCount) {
  return rows
    .filter((row, index) => index === 0 || row.sku !== sku)
    .slice(0, Math.max(remainingItemCount, 1))
    .map((row) => (row.sku === sku ? { ...row, sku: "" } : row))
}

export function getIndentMissingRequirements(entries, today) {
  const missing = []
  if (entries.some((entry) => !entry.sku)) missing.push("barang inden")
  if (entries.some((entry) => !entry.supplierPic.trim())) missing.push("PIC supplier")
  if (entries.some((entry) => !entry.supplierContact.trim())) missing.push("kontak supplier")
  if (entries.some((entry) => !entry.arrivalDate)) missing.push("tanggal datang")
  if (entries.some((entry) => entry.arrivalDate && entry.arrivalDate < today)) missing.push("tanggal datang minimal hari ini")
  return missing
}

export function getIndentPayload(entries, sku) {
  const entry = entries.find((candidate) => candidate.sku === sku)
  if (!entry) return {}
  return {
    is_indent: true,
    indent_supplier_pic: entry.supplierPic.trim(),
    indent_supplier_contact: entry.supplierContact.trim(),
    indent_arrival_date: entry.arrivalDate,
  }
}
