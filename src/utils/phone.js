// Aturan sama dengan backend: hanya angka, awalan 62 atau 8 menjadi 08, total 10–13 angka
const PHONE_PATTERN = /^08\d{8,11}$/

export function normalizePhone(value) {
  return String(value ?? "").replace(/\D/g, "").replace(/^62/, "0").replace(/^8/, "08")
}

export function isValidPhone(value) {
  return PHONE_PATTERN.test(normalizePhone(value))
}
