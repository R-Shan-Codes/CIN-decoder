/**
 * validator.js
 * ------------
 * Pure CIN validation and decoding engine.
 * Completely decoupled from DOM / UI logic so every function is reusable and testable.
 */

import {
  JURISDICTION_CONFUSION_HINTS,
  lookupCompanyType,
  lookupJurisdiction,
  lookupListingStatus,
  lookupNicDivision,
} from "./lookups.js";

export const MAX_INPUT_CHARS = 50000;
export const MAX_INPUT_LINES = 500;
export const CIN_LENGTH = 21;
export const LLPIN_LENGTH = 8;
export const MIN_INCORPORATION_YEAR = 1850;

/**
 * Splits raw textarea input into trimmed, non-empty lines.
 * @param {string} rawText
 * @returns {string[]}
 */
export function parseInputLines(rawText) {
  if (typeof rawText !== "string") {
    return [];
  }
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * 1. Validates that a CIN is a 21-character string with no internal whitespace.
 * @param {string} cin
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateCinLength(cin) {
  if (typeof cin !== "string" || cin.length === 0) {
    return { valid: false, error: "CIN cannot be empty." };
  }
  if (/\s/.test(cin)) {
    return {
      valid: false,
      error: `CIN must not contain spaces or whitespace (found ${cin.length} characters).`,
    };
  }
  if (cin.length !== CIN_LENGTH) {
    return {
      valid: false,
      error: `Incorrect length: expected ${CIN_LENGTH} characters, got ${cin.length}.`,
    };
  }
  return { valid: true, error: null };
}

/**
 * 2. Validates Position 1: Listing Status ('L' or 'U').
 * @param {string} code
 * @returns {{ valid: boolean, value: object | null, error: string | null }}
 */
export function validateListingStatus(code) {
  if (typeof code !== "string" || !/^[A-Z]$/.test(code)) {
    return {
      valid: false,
      value: null,
      error: `Invalid listing status format '${code ?? ""}' at position 1: must be 1 uppercase letter ('L' or 'U').`,
    };
  }
  const entry = lookupListingStatus(code);
  if (!entry) {
    return {
      valid: false,
      value: null,
      error: `Unknown listing status '${code}' at position 1: must be 'L' (Listed) or 'U' (Unlisted).`,
    };
  }
  return { valid: true, value: entry, error: null };
}

/**
 * 3. Validates Positions 2–6: Five-digit Industry (NIC) Code.
 * Note: Older CINs (pre-2023) may use NIC-1998/2004 instead of NIC-2008.
 * @param {string} code
 * @returns {{ valid: boolean, value: { code: string, division: string, divisionName: string | null, note: string } | null, error: string | null }}
 */
export function validateIndustryCode(code) {
  if (typeof code !== "string" || !/^\d{5}$/.test(code)) {
    return {
      valid: false,
      value: null,
      error: `Invalid industry code '${code ?? ""}' at positions 2–6: must be 5 numeric digits.`,
    };
  }
  const division = code.slice(0, 2);
  const nicDiv = lookupNicDivision(code);

  return {
    valid: true,
    value: {
      code,
      division,
      divisionName: nicDiv ? nicDiv.name : null,
      note: nicDiv
        ? "NIC-2008 2-digit division reference (pre-2023 CINs may use NIC-1998/2004)."
        : "5-digit NIC code (no matching NIC-2008 2-digit division).",
    },
    error: null,
  };
}

/**
 * 4. Validates Positions 7–8: Two-character State / UT / ROC Jurisdiction Code.
 * Distinguishes invalid format (non-alpha) from unknown jurisdiction codes.
 * @param {string} code
 * @returns {{ valid: boolean, value: object | null, error: string | null }}
 */
export function validateJurisdictionCode(code) {
  if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code)) {
    return {
      valid: false,
      value: null,
      error: `Invalid jurisdiction code format '${code ?? ""}' at positions 7–8: must be 2 uppercase letters.`,
    };
  }

  const entry = lookupJurisdiction(code);
  if (!entry) {
    const hint = JURISDICTION_CONFUSION_HINTS[code];
    const baseMsg = `Unknown jurisdiction code '${code}' at positions 7–8: not a recognised MCA state, UT, or ROC code.`;
    return {
      valid: false,
      value: null,
      error: hint ? `${baseMsg} ${hint}` : baseMsg,
    };
  }

  return { valid: true, value: entry, error: null };
}

/**
 * 5. Validates Positions 9–12: Four-digit Incorporation Year.
 * @param {string} yearStr
 * @param {number} [maxYear]
 * @returns {{ valid: boolean, value: number | null, error: string | null }}
 */
export function validateIncorporationYear(
  yearStr,
  maxYear = new Date().getFullYear()
) {
  if (typeof yearStr !== "string" || !/^\d{4}$/.test(yearStr)) {
    return {
      valid: false,
      value: null,
      error: `Invalid incorporation year '${yearStr ?? ""}' at positions 9–12: must be 4 numeric digits.`,
    };
  }

  const year = Number.parseInt(yearStr, 10);
  if (year < MIN_INCORPORATION_YEAR || year > maxYear) {
    return {
      valid: false,
      value: null,
      error: `Invalid incorporation year '${yearStr}' at positions 9–12: must be between ${MIN_INCORPORATION_YEAR} and ${maxYear}.`,
    };
  }

  return { valid: true, value: year, error: null };
}

/**
 * 6. Validates Positions 13–15: Three-character Company Type Code.
 * Distinguishes invalid format (non-alpha) from unknown company type codes.
 * @param {string} code
 * @returns {{ valid: boolean, value: object | null, error: string | null }}
 */
export function validateCompanyType(code) {
  if (typeof code !== "string" || !/^[A-Z]{3}$/.test(code)) {
    return {
      valid: false,
      value: null,
      error: `Invalid company type format '${code ?? ""}' at positions 13–15: must be 3 uppercase letters.`,
    };
  }

  const entry = lookupCompanyType(code);
  if (!entry) {
    return {
      valid: false,
      value: null,
      error: `Unknown company type code '${code}' at positions 13–15: not a recognised MCA company classification.`,
    };
  }

  return { valid: true, value: entry, error: null };
}

/**
 * 7. Validates Positions 16–21: Six-digit ROC Registration Number.
 * @param {string} regStr
 * @returns {{ valid: boolean, value: string | null, error: string | null }}
 */
export function validateRegistrationNumber(regStr) {
  if (typeof regStr !== "string" || !/^\d{6}$/.test(regStr)) {
    return {
      valid: false,
      value: null,
      error: `Invalid registration number '${regStr ?? ""}' at positions 16–21: must be 6 numeric digits.`,
    };
  }

  if (regStr === "000000") {
    return {
      valid: false,
      value: null,
      error: "Invalid registration number '000000' at positions 16–21: cannot be all zeros.",
    };
  }

  return { valid: true, value: regStr, error: null };
}

/**
 * Validates and decodes a full CIN string into a structured result object.
 * Collects all component errors when length is 21.
 *
 * @param {string} rawInput
 * @param {{ maxYear?: number }} [options]
 * @returns {{
 *   original: string,
 *   normalized: string,
 *   type: "CIN",
 *   valid: boolean,
 *   decoded: {
 *     listingStatus: object | null,
 *     industryCode: { code: string, division: string, divisionName: string | null } | null,
 *     jurisdiction: object | null,
 *     incorporationYear: number | null,
 *     companyType: object | null,
 *     registrationNumber: string | null,
 *   } | null,
 *   errors: string[]
 * }}
 */
export function validateCIN(rawInput, options = {}) {
  const original = typeof rawInput === "string" ? rawInput.trim() : "";
  const normalized = original.toUpperCase();

  const lengthCheck = validateCinLength(normalized);
  if (!lengthCheck.valid) {
    return {
      original,
      normalized,
      type: "CIN",
      valid: false,
      decoded: null,
      errors: [lengthCheck.error],
    };
  }

  const listingPart = normalized.slice(0, 1);
  const industryPart = normalized.slice(1, 6);
  const jurisdictionPart = normalized.slice(6, 8);
  const yearPart = normalized.slice(8, 12);
  const companyTypePart = normalized.slice(12, 15);
  const regNumberPart = normalized.slice(15, 21);

  const listingRes = validateListingStatus(listingPart);
  const industryRes = validateIndustryCode(industryPart);
  const jurisdictionRes = validateJurisdictionCode(jurisdictionPart);
  const yearRes = validateIncorporationYear(yearPart, options.maxYear);
  const companyTypeRes = validateCompanyType(companyTypePart);
  const regNumberRes = validateRegistrationNumber(regNumberPart);

  const errors = [
    listingRes.error,
    industryRes.error,
    jurisdictionRes.error,
    yearRes.error,
    companyTypeRes.error,
    regNumberRes.error,
  ].filter(Boolean);

  const valid = errors.length === 0;

  return {
    original,
    normalized,
    type: "CIN",
    valid,
    decoded: {
      listingStatus: listingRes.value,
      industryCode: industryRes.value,
      jurisdiction: jurisdictionRes.value,
      incorporationYear: yearRes.value,
      companyType: companyTypeRes.value,
      registrationNumber: regNumberRes.value,
    },
    errors,
  };
}

/**
 * Validates an Indian Limited Liability Partnership Identification Number (LLPIN).
 * Independent from CIN validation.
 *
 * Format: AAA-1234 (3 uppercase letters, hyphen, 4 digits; total 8 characters).
 * Note: LLPIN is a sequential identifier assigned by MCA under the LLP Act, 2008.
 * It does NOT encode state/jurisdiction, listing status, industry, year, or company type.
 *
 * @param {string} rawInput
 * @returns {{
 *   original: string,
 *   normalized: string,
 *   type: "LLPIN",
 *   entityType: "Limited Liability Partnership (LLP)",
 *   valid: boolean,
 *   decoded: {
 *     prefix: string,
 *     serialNumber: string,
 *     note: string,
 *   } | null,
 *   errors: string[]
 * }}
 */
export function validateLLPIN(rawInput) {
  const original = typeof rawInput === "string" ? rawInput.trim() : "";
  const normalized = original.toUpperCase();
  const errors = [];

  if (normalized.length === 0) {
    errors.push("LLPIN cannot be empty.");
  } else if (/\s/.test(normalized)) {
    errors.push(
      `LLPIN must not contain spaces or whitespace (found ${normalized.length} characters).`
    );
  } else {
    if (normalized.length !== LLPIN_LENGTH) {
      errors.push(
        `Incorrect LLPIN length: expected ${LLPIN_LENGTH} characters (AAA-1234), got ${normalized.length}.`
      );
    }

    const parts = normalized.split("-");
    if (parts.length !== 2) {
      errors.push(
        "Invalid LLPIN format: must contain a single hyphen separating 3 letters and 4 digits (e.g., AAA-1234)."
      );
    } else {
      const [prefix, serial] = parts;
      if (!/^[A-Z]{3}$/.test(prefix)) {
        errors.push(
          `Invalid LLPIN prefix '${prefix}': must be exactly 3 uppercase letters (A–Z).`
        );
      }
      if (!/^\d{4}$/.test(serial)) {
        errors.push(
          `Invalid LLPIN number '${serial}': must be exactly 4 numeric digits (0–9).`
        );
      } else if (serial === "0000") {
        errors.push("Invalid LLPIN number '0000': serial number cannot be all zeros.");
      }
    }
  }

  const valid = errors.length === 0;
  const [prefix = "", serialNumber = ""] = valid ? normalized.split("-") : [];

  return {
    original,
    normalized,
    type: "LLPIN",
    entityType: "Limited Liability Partnership (LLP)",
    valid,
    decoded: valid
      ? {
          prefix,
          serialNumber,
          note: "LLPIN is a sequential identifier and does not encode state, year, industry, listing status, or company type.",
        }
      : null,
    errors,
  };
}

/**
 * Classifies a single identifier as LLPIN or CIN and runs the appropriate validator.
 * @param {string} rawInput
 * @param {{ maxYear?: number }} [options]
 */
export function classifyAndValidate(rawInput, options = {}) {
  const trimmed = typeof rawInput === "string" ? rawInput.trim() : "";
  const upper = trimmed.toUpperCase();

  if (upper.includes("-") || /^[A-Z]{3}\d{4}$/.test(upper)) {
    return validateLLPIN(trimmed);
  }
  return validateCIN(trimmed, options);
}

/**
 * Validates an array of identifier lines and computes summary metrics.
 * Marks duplicate normalized identifiers without dropping rows.
 *
 * @param {string[]} lines
 * @param {{ maxYear?: number }} [options]
 */
export function validateBatch(lines, options = {}) {
  if (!Array.isArray(lines)) {
    return {
      results: [],
      summary: { total: 0, valid: 0, invalid: 0, cinCount: 0, llpinCount: 0, duplicateCount: 0 },
    };
  }

  const seen = new Map();
  let validCount = 0;
  let invalidCount = 0;
  let cinCount = 0;
  let llpinCount = 0;
  let duplicateCount = 0;

  const results = lines.map((line, index) => {
    const result = classifyAndValidate(line, options);
    const key = result.normalized || `__EMPTY_${index}`;
    const priorCount = seen.get(key) ?? 0;
    const isDuplicate = priorCount > 0;
    seen.set(key, priorCount + 1);

    if (isDuplicate) duplicateCount += 1;
    if (result.valid) validCount += 1;
    else invalidCount += 1;

    if (result.type === "CIN") cinCount += 1;
    else if (result.type === "LLPIN") llpinCount += 1;

    return {
      ...result,
      index: index + 1,
      isDuplicate,
    };
  });

  return {
    results,
    summary: {
      total: results.length,
      valid: validCount,
      invalid: invalidCount,
      cinCount,
      llpinCount,
      duplicateCount,
    },
  };
}


