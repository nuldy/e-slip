// Nilai negatif (voucher) ditulis −Rp 50.000, sama dengan penulisan potongan lain
export function formatRupiah(amount) {
  if (typeof amount !== "number" || isNaN(amount)) {
    return "Rp 0"
  }
  const formatted = `Rp ${Math.abs(amount).toLocaleString("id-ID")}`
  return amount < 0 ? `−${formatted}` : formatted
}

export function formatPercent(value) {
  return `${Number(value).toLocaleString("id-ID")}%`
}

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
})

export function formatDateTime(value) {
  if (!value) return "-"
  const date = new Date(value)
  return isNaN(date.getTime()) ? "-" : dateTimeFormatter.format(date)
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" })

// "YYYY-MM-DD" dibaca sebagai tanggal lokal; new Date("YYYY-MM-DD") dianggap UTC dan bisa bergeser hari
export function formatDate(value) {
  if (!value) return "-"
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return isNaN(date.getTime()) ? "-" : dateFormatter.format(date)
}

// Nilai untuk input type="date" (YYYY-MM-DD) menurut tanggal lokal perangkat
export function toDateInputValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
