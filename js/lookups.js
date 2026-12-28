/**
 * lookups.js
 * ----------
 * Authoritative Ministry of Corporate Affairs (MCA) lookup tables and pure
 * lookup helpers for decoding Corporate Identity Numbers (CIN).
 *
 * Kept strictly separate from validation logic.
 *
 * Sources:
 * - Companies Act, 2013 (Section 7(3)) & MCA CIN Specification
 * - MCA Notification S.O. 4850(E) dated 23 Oct 2025 (effective 16 Feb 2026)
 *   introducing split ROCs: DC, MR, ME, UW, WR
 * - MoSPI National Industrial Classification (NIC-2008) 2-digit divisions
 */

/**
 * Position 1: Listing Status
 */
export const LISTING_STATUS = Object.freeze({
  L: {
    code: "L",
    label: "Listed",
    description: "Listed on a recognised stock exchange in India",
  },
  U: {
    code: "U",
    label: "Unlisted",
    description: "Unlisted company",
  },
});

/**
 * Positions 7–8: State / Union Territory / ROC Jurisdiction Codes (47 codes)
 *
 * Note: These codes identify the Registrar of Companies (ROC) jurisdiction,
 * not strictly Indian states. They include Union Territories, sub-state ROCs
 * (PN, TZ), legacy codes (OR, TG, UR), and split ROCs effective 16 Feb 2026
 * (DC, MR, ME, UW, WR).
 */
export const JURISDICTION_CODES = Object.freeze({
  AN: { code: "AN", name: "Andaman and Nicobar Islands", roc: "ROC Andaman & Nicobar", category: "Union Territory", status: "Current" },
  AP: { code: "AP", name: "Andhra Pradesh", roc: "ROC Vijayawada / Hyderabad (pre-2014)", category: "State", status: "Current" },
  AR: { code: "AR", name: "Arunachal Pradesh", roc: "ROC Guwahati / Shillong", category: "State", status: "Current" },
  AS: { code: "AS", name: "Assam", roc: "ROC Guwahati", category: "State", status: "Current" },
  BR: { code: "BR", name: "Bihar", roc: "ROC Patna", category: "State", status: "Current" },
  CH: { code: "CH", name: "Chandigarh", roc: "ROC Chandigarh", category: "Union Territory", status: "Current" },
  CT: { code: "CT", name: "Chhattisgarh", roc: "ROC Bilaspur", category: "State", status: "Current" },
  DC: { code: "DC", name: "Delhi (ROC Delhi-II)", roc: "ROC Delhi-II (from 16 Feb 2026)", category: "ROC Jurisdiction", status: "Current" },
  DD: { code: "DD", name: "Daman and Diu", roc: "ROC Ahmedabad", category: "Union Territory", status: "Current" },
  DL: { code: "DL", name: "Delhi", roc: "ROC Delhi", category: "Union Territory", status: "Current" },
  DN: { code: "DN", name: "Dadra and Nagar Haveli", roc: "ROC Ahmedabad", category: "Union Territory", status: "Current" },
  GA: { code: "GA", name: "Goa", roc: "ROC Goa", category: "State", status: "Current" },
  GJ: { code: "GJ", name: "Gujarat", roc: "ROC Ahmedabad", category: "State", status: "Current" },
  HP: { code: "HP", name: "Himachal Pradesh", roc: "ROC Shimla", category: "State", status: "Current" },
  HR: { code: "HR", name: "Haryana", roc: "ROC Chandigarh / Delhi", category: "State", status: "Current" },
  JH: { code: "JH", name: "Jharkhand", roc: "ROC Ranchi", category: "State", status: "Current" },
  JK: { code: "JK", name: "Jammu and Kashmir", roc: "ROC Jammu & Kashmir", category: "Union Territory", status: "Current" },
  KA: { code: "KA", name: "Karnataka", roc: "ROC Bengaluru", category: "State", status: "Current" },
  KL: { code: "KL", name: "Kerala", roc: "ROC Ernakulam", category: "State", status: "Current" },
  LD: { code: "LD", name: "Lakshadweep", roc: "ROC Ernakulam", category: "Union Territory", status: "Current" },
  LH: { code: "LH", name: "Ladakh", roc: "ROC Jammu & Kashmir", category: "Union Territory", status: "Current" },
  ME: { code: "ME", name: "Maharashtra (ROC Nagpur)", roc: "ROC Nagpur (from 16 Feb 2026)", category: "ROC Jurisdiction", status: "Current" },
  MH: { code: "MH", name: "Maharashtra", roc: "ROC Mumbai", category: "State", status: "Current" },
  ML: { code: "ML", name: "Meghalaya", roc: "ROC Shillong", category: "State", status: "Current" },
  MN: { code: "MN", name: "Manipur", roc: "ROC Shillong / Guwahati", category: "State", status: "Current" },
  MP: { code: "MP", name: "Madhya Pradesh", roc: "ROC Gwalior", category: "State", status: "Current" },
  MR: { code: "MR", name: "Maharashtra (ROC Mumbai-II)", roc: "ROC Mumbai-II, Navi Mumbai (from 16 Feb 2026)", category: "ROC Jurisdiction", status: "Current" },
  MZ: { code: "MZ", name: "Mizoram", roc: "ROC Shillong / Guwahati", category: "State", status: "Current" },
  NL: { code: "NL", name: "Nagaland", roc: "ROC Shillong / Guwahati", category: "State", status: "Current" },
  OD: { code: "OD", name: "Odisha", roc: "ROC Cuttack", category: "State", status: "Current" },
  OR: { code: "OR", name: "Odisha (Legacy Code)", roc: "ROC Cuttack (replaced by OD for new registrations)", category: "State", status: "Legacy" },
  PB: { code: "PB", name: "Punjab", roc: "ROC Chandigarh", category: "State", status: "Current" },
  PN: { code: "PN", name: "Maharashtra (ROC Pune)", roc: "ROC Pune", category: "ROC Jurisdiction", status: "Current" },
  PY: { code: "PY", name: "Puducherry", roc: "ROC Puducherry", category: "Union Territory", status: "Current" },
  RJ: { code: "RJ", name: "Rajasthan", roc: "ROC Jaipur", category: "State", status: "Current" },
  SK: { code: "SK", name: "Sikkim", roc: "ROC Gangtok / Kolkata", category: "State", status: "Current" },
  TG: { code: "TG", name: "Telangana (Legacy Code)", roc: "ROC Hyderabad (replaced by TS for new registrations)", category: "State", status: "Legacy" },
  TN: { code: "TN", name: "Tamil Nadu", roc: "ROC Chennai", category: "State", status: "Current" },
  TR: { code: "TR", name: "Tripura", roc: "ROC Shillong / Guwahati", category: "State", status: "Current" },
  TS: { code: "TS", name: "Telangana", roc: "ROC Hyderabad", category: "State", status: "Current" },
  TZ: { code: "TZ", name: "Tamil Nadu (ROC Coimbatore)", roc: "ROC Coimbatore", category: "ROC Jurisdiction", status: "Current" },
  UP: { code: "UP", name: "Uttar Pradesh", roc: "ROC Kanpur", category: "State", status: "Current" },
  UR: { code: "UR", name: "Uttarakhand (Legacy Code)", roc: "ROC Uttarakhand (replaced by UT for new registrations)", category: "State", status: "Legacy" },
  UT: { code: "UT", name: "Uttarakhand", roc: "ROC Uttarakhand", category: "State", status: "Current" },
  UW: { code: "UW", name: "Uttar Pradesh (ROC UP-II)", roc: "ROC Uttar Pradesh-II, Noida (from 16 Feb 2026)", category: "ROC Jurisdiction", status: "Current" },
  WB: { code: "WB", name: "West Bengal", roc: "ROC Kolkata", category: "State", status: "Current" },
  WR: { code: "WR", name: "West Bengal (ROC Kolkata-II)", roc: "ROC Kolkata-II (from 16 Feb 2026)", category: "ROC Jurisdiction", status: "Current" },
});

/**
 * Common non-MCA codes users confuse with MCA jurisdiction codes.
 * Used only to provide helpful error hints; these codes remain unknown/unrecognised.
 */
export const JURISDICTION_CONFUSION_HINTS = Object.freeze({
  UK: "MCA uses UT (current) or UR (legacy) for Uttarakhand, not UK.",
  LA: "MCA uses LH for Ladakh, not LA.",
  CG: "MCA uses CT for Chhattisgarh, not CG.",
});

/**
 * Positions 13–15: Company Type / Classification Codes (12 codes)
 */
export const COMPANY_TYPES = Object.freeze({
  PTC: {
    code: "PTC",
    label: "Private Limited Company",
    description: "Private company limited by shares",
  },
  PLC: {
    code: "PLC",
    label: "Public Limited Company",
    description: "Public company limited by shares",
  },
  OPC: {
    code: "OPC",
    label: "One Person Company",
    description: "Private company with a single member",
  },
  NPL: {
    code: "NPL",
    label: "Not-for-Profit Company (Section 8)",
    description: "Licensed not-for-profit company under Section 8 (formerly Section 25)",
  },
  FTC: {
    code: "FTC",
    label: "Foreign Subsidiary (Private)",
    description: "Private company that is a subsidiary of a foreign company",
  },
  FLC: {
    code: "FLC",
    label: "Foreign Subsidiary / Financial Lease (Public)",
    description: "Public company that is a subsidiary of a foreign company / financial lease company",
  },
  GOI: {
    code: "GOI",
    label: "Central Government Company",
    description: "Company owned by the Government of India",
  },
  SGC: {
    code: "SGC",
    label: "State Government Company",
    description: "Company owned by a State Government",
  },
  GAP: {
    code: "GAP",
    label: "Public Company Limited by Guarantee",
    description: "General Association – Public (limited by guarantee)",
  },
  GAT: {
    code: "GAT",
    label: "Private Company Limited by Guarantee",
    description: "General Association – Private (limited by guarantee)",
  },
  ULL: {
    code: "ULL",
    label: "Public Unlimited Company",
    description: "Public company with unlimited liability",
  },
  ULT: {
    code: "ULT",
    label: "Private Unlimited Company",
    description: "Private company with unlimited liability",
  },
});

/**
 * Complete 2-Digit NIC-2008 Division Reference (Divisions 01–99).
 *
 * Important accuracy note:
 * Older CINs (pre-2023) may encode NIC-1998 or NIC-2004 codes rather than NIC-2008.
 * Therefore, division names are presented as NIC-2008 reference context only,
 * without assuming an exact 5-digit activity match across NIC versions.
 */
export const NIC_DIVISIONS = Object.freeze({
  "01": "Crop and animal production, hunting and related service activities",
  "02": "Forestry and logging",
  "03": "Fishing and aquaculture",
  "05": "Mining of coal and lignite",
  "06": "Extraction of crude petroleum and natural gas",
  "07": "Mining of metal ores",
  "08": "Other mining and quarrying",
  "09": "Mining support service activities",
  "10": "Manufacture of food products",
  "11": "Manufacture of beverages",
  "12": "Manufacture of tobacco products",
  "13": "Manufacture of textiles",
  "14": "Manufacture of wearing apparel",
  "15": "Manufacture of leather and related products",
  "16": "Manufacture of wood and products of wood and cork",
  "17": "Manufacture of paper and paper products",
  "18": "Printing and reproduction of recorded media",
  "19": "Manufacture of coke and refined petroleum products",
  "20": "Manufacture of chemicals and chemical products",
  "21": "Manufacture of pharmaceuticals, medicinal chemical and botanical products",
  "22": "Manufacture of rubber and plastics products",
  "23": "Manufacture of other non-metallic mineral products",
  "24": "Manufacture of basic metals",
  "25": "Manufacture of fabricated metal products",
  "26": "Manufacture of computer, electronic and optical products",
  "27": "Manufacture of electrical equipment",
  "28": "Manufacture of machinery and equipment n.e.c.",
  "29": "Manufacture of motor vehicles, trailers and semi-trailers",
  "30": "Manufacture of other transport equipment",
  "31": "Manufacture of furniture",
  "32": "Other manufacturing",
  "33": "Repair and installation of machinery and equipment",
  "35": "Electricity, gas, steam and air conditioning supply",
  "36": "Water collection, treatment and supply",
  "37": "Sewerage",
  "38": "Waste collection, treatment and disposal activities",
  "39": "Remediation activities and other waste management services",
  "41": "Construction of buildings",
  "42": "Civil engineering",
  "43": "Specialised construction activities",
  "45": "Wholesale and retail trade and repair of motor vehicles and motorcycles",
  "46": "Wholesale trade, except of motor vehicles and motorcycles",
  "47": "Retail trade, except of motor vehicles and motorcycles",
  "49": "Land transport and transport via pipelines",
  "50": "Water transport",
  "51": "Air transport",
  "52": "Warehousing and support activities for transportation",
  "53": "Postal and courier activities",
  "55": "Accommodation",
  "56": "Food and beverage service activities",
  "58": "Publishing activities",
  "59": "Motion picture, video and television programme production",
  "60": "Programming and broadcasting activities",
  "61": "Telecommunications",
  "62": "Computer programming, consultancy and related activities",
  "63": "Information service activities",
  "64": "Financial service activities, except insurance and pension funding",
  "65": "Insurance, reinsurance and pension funding",
  "66": "Other financial activities",
  "68": "Real estate activities",
  "69": "Legal and accounting activities",
  "70": "Activities of head offices; management consultancy activities",
  "71": "Architectural and engineering activities; technical testing and analysis",
  "72": "Scientific research and development",
  "73": "Advertising and market research",
  "74": "Other professional, scientific and technical activities",
  "75": "Veterinary activities",
  "77": "Rental and leasing activities",
  "78": "Employment activities",
  "79": "Travel agency, tour operator and other reservation service activities",
  "80": "Security and investigation activities",
  "81": "Services to buildings and landscape activities",
  "82": "Office administrative, office support and other business support activities",
  "84": "Public administration and defence; compulsory social security",
  "85": "Education",
  "86": "Human health activities",
  "87": "Residential care activities",
  "88": "Social work activities without accommodation",
  "90": "Creative, arts and entertainment activities",
  "91": "Libraries, archives, museums and other cultural activities",
  "92": "Gambling and betting activities",
  "93": "Sports activities and amusement and recreation activities",
  "94": "Activities of membership organisations",
  "95": "Repair of computers and personal and household goods",
  "96": "Other personal service activities",
  "97": "Activities of households as employers of domestic personnel",
  "98": "Undifferentiated goods- and services-producing activities of private households for own use",
  "99": "Activities of extraterritorial organisations and bodies",
});

/**
 * Pure lookup helpers (independent of validation rules).
 */
export function lookupListingStatus(code) {
  return LISTING_STATUS[code] ?? null;
}

export function lookupJurisdiction(code) {
  return JURISDICTION_CODES[code] ?? null;
}

export function lookupCompanyType(code) {
  return COMPANY_TYPES[code] ?? null;
}

export function lookupNicDivision(fiveDigitCode) {
  if (typeof fiveDigitCode !== "string" || fiveDigitCode.length < 2) {
    return null;
  }
  const division = fiveDigitCode.slice(0, 2);
  const name = NIC_DIVISIONS[division] ?? null;
  return name ? { division, name } : null;
}
