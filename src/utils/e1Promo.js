// Harga E1 dihitung backend (e1_price); item yang memakai E1 dihitung dengan harga itu untuk subtotal dan tier asuransi
export function withE1Price(item) {
  return item.use_e1 ? { ...item, effective_price: item.e1_price } : item
}

// Total potongan E1 satu baris item slip: (harga sebelum E1 − harga E1) × qty
export function getE1DiscountTotal(item) {
  return (item.e1_base_price - item.effective_price) * item.quantity
}

// Hanya item yang memakai E1 yang membawa field E1; persen yang dilihat sales ikut dikirim untuk dicocokkan backend
export function getE1Payload(item) {
  return item.use_e1 ? { use_e1: true, e1_percent_discount: item.e1_percent_discount } : {}
}
