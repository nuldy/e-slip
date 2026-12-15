import { FRESH_SLIP_STATUSES, SLIP_STATUSES, TLTH_SLIP_STATUSES } from "@/utils/slip"

export const DIVISIONS = Object.freeze({
  ELPRO: "ELPRO",
  FRESH: "FRESH",
  TLTH: "TLTH",
})

// Sama dengan kebijakan divisi di backend: TLTH memakai halaman elPRO tanpa SPO, persetujuan SPV, inden, dan asuransi
const NO_SLIP_FEATURES = Object.freeze({ spo: false, approval: false, indent: false, insurance: false })

const DIVISION_CONFIG = {
  [DIVISIONS.ELPRO]: {
    label: "elPRO",
    listPath: "/slips",
    createPath: "/slips/new",
    listTitle: "Daftar E-Slip",
    createLabel: "Buat E-Slip",
    statuses: SLIP_STATUSES,
    features: Object.freeze({ spo: true, approval: true, indent: true, insurance: true }),
  },
  [DIVISIONS.TLTH]: {
    label: "TLTH",
    listPath: "/slips",
    createPath: "/slips/new",
    listTitle: "Daftar E-Slip",
    createLabel: "Buat E-Slip",
    statuses: TLTH_SLIP_STATUSES,
    features: NO_SLIP_FEATURES,
  },
  [DIVISIONS.FRESH]: {
    label: "Fresh",
    listPath: "/fresh/slips",
    createPath: "/fresh/slips/new",
    listTitle: "Daftar E-Slip Fresh",
    createLabel: "Buat Booking",
    statuses: FRESH_SLIP_STATUSES,
    features: NO_SLIP_FEATURES,
  },
}

// Divisi di luar ELPRO/FRESH/TLTH (mis. FMCG dari Mini Apps) diperlakukan sebagai elPRO agar tidak terjadi redirect berulang
export function getUserDivision(user) {
  return [DIVISIONS.FRESH, DIVISIONS.TLTH].includes(user?.division) ? user.division : DIVISIONS.ELPRO
}

export function getDivisionConfig(division) {
  return DIVISION_CONFIG[division] ?? DIVISION_CONFIG[DIVISIONS.ELPRO]
}

export function isFreshSlip(slip) {
  return slip?.division === DIVISIONS.FRESH
}
