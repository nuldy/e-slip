// Aturan sama dengan backend: spasi dan baris ganda menjadi satu spasi, kata dipisah spasi
export function normalizeSpaces(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim()
}

export function countWords(value) {
  const text = normalizeSpaces(value)
  return text ? text.split(" ").length : 0
}
