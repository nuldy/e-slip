import { apiRequest } from "@/services/apiClient"

// created_by hanya berlaku untuk SPV
export function getSlips({ page, limit, status, search, createdBy } = {}) {
  return apiRequest("/slips", { query: { page, limit, status, search, created_by: createdBy } })
}

// Pembuat E-Slip di toko aktif untuk filter daftar SPV
export function getSlipCreators() {
  return apiRequest("/slips/creators")
}

export function getSlipDetail(slipNumber) {
  return apiRequest(`/slips/${encodeURIComponent(slipNumber)}`)
}

export function createSlip(payload) {
  return apiRequest("/slips", { method: "POST", body: payload })
}

// Validasi SPO untuk slip berstatus Confirm; mengembalikan detail slip terbaru (Open + barcode)
export function confirmSlipSpo(slipNumber, spoNumber) {
  return apiRequest(`/slips/${encodeURIComponent(slipNumber)}/spo`, { method: "POST", body: { spo_number: spoNumber } })
}

// Opsi persetujuan SPV untuk slip Need Approval: E1 per barang, voucher, dan tier asuransi toko slip
export function getSlipApproval(slipNumber) {
  return apiRequest(`/slips/${encodeURIComponent(slipNumber)}/approval`)
}

// Mengembalikan detail slip terbaru: Open + barcode, atau Confirm bila slip ber-SPO
export function approveSlip(slipNumber, payload) {
  return apiRequest(`/slips/${encodeURIComponent(slipNumber)}/approve`, { method: "POST", body: payload })
}

export function rejectSlip(slipNumber, reason) {
  return apiRequest(`/slips/${encodeURIComponent(slipNumber)}/reject`, { method: "POST", body: { reason } })
}
