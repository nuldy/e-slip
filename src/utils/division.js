import { FRESH_SLIP_STATUSES, SLIP_STATUSES } from "@/utils/slip"

export const DIVISIONS = Object.freeze({
  ELPRO: "ELPRO",
  FRESH: "FRESH",
})

const DIVISION_CONFIG = {
  [DIVISIONS.ELPRO]: {
    label: "elPRO",
    listPath: "/slips",
    createPath: "/slips/new",
    listTitle: "Daftar E-Slip",
    createLabel: "Buat E-Slip",
    statuses: SLIP_STATUSES,
  },
  [DIVISIONS.FRESH]: {
    label: "Fresh",
    listPath: "/fresh/slips",
    createPath: "/fresh/slips/new",
    listTitle: "Daftar E-Slip Fresh",
    createLabel: "Buat Booking",
    statuses: FRESH_SLIP_STATUSES,
  },
}

// Divisi di luar ELPRO/FRESH (mis. FMCG dari Mini Apps) diperlakukan sebagai elPRO agar tidak terjadi redirect berulang
export function getUserDivision(user) {
  return user?.division === DIVISIONS.FRESH ? DIVISIONS.FRESH : DIVISIONS.ELPRO
}

export function getDivisionConfig(division) {
  return DIVISION_CONFIG[division] ?? DIVISION_CONFIG[DIVISIONS.ELPRO]
}

export function isFreshSlip(slip) {
  return slip?.division === DIVISIONS.FRESH
}
