import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  validateCinLength,
  validateListingStatus,
  validateIndustryCode,
  validateJurisdictionCode,
  validateIncorporationYear,
  validateCompanyType,
  validateRegistrationNumber,
  validateCIN,
  validateLLPIN,
  classifyAndValidate,
  validateBatch,
  parseInputLines,
} from "../js/validator.js";
import {
  formatResultForCopy,
  formatBatchForCopy,
  formatResultsAsCSV,
} from "../js/exporter.js";
import {
  COMPANY_TYPES,
  JURISDICTION_CODES,
  LISTING_STATUS,
  NIC_DIVISIONS,
  lookupCompanyType,
  lookupJurisdiction,
  lookupListingStatus,
  lookupNicDivision,
} from "../js/lookups.js";

describe("Individual CIN component validators", () => {
  it("validateCinLength accepts 21-char strings and rejects others", () => {
    assert.equal(validateCinLength("L85110KA1981PLC013115").valid, true);
    assert.equal(validateCinLength("").valid, false);
    assert.equal(validateCinLength("L85110KA1981PLC01311").valid, false);
    assert.equal(validateCinLength("L85110KA1981PLC0131155").valid, false);
    assert.match(
      validateCinLength("L85110 KA1981PLC013115").error,
      /spaces or whitespace/i
    );
  });

  it("validateListingStatus accepts L and U only", () => {
    assert.equal(validateListingStatus("L").value.label, "Listed");
    assert.equal(validateListingStatus("U").value.label, "Unlisted");
    assert.equal(validateListingStatus("A").valid, false);
    assert.equal(validateListingStatus("1").valid, false);
  });

  it("validateIndustryCode validates 5 digits and maps NIC division", () => {
    const res = validateIndustryCode("62011");
    assert.equal(res.valid, true);
    assert.equal(res.value.code, "62011");
    assert.equal(res.value.division, "62");
    assert.match(res.value.divisionName, /Computer programming/i);

    assert.equal(validateIndustryCode("6201A").valid, false);
    assert.equal(validateIndustryCode("6201").valid, false);
  });

  it("validateJurisdictionCode supports states, UTs, legacy codes, and 2026 ROCs", () => {
    assert.equal(validateJurisdictionCode("MH").value.name, "Maharashtra");
    assert.equal(validateJurisdictionCode("DL").value.category, "Union Territory");
    assert.equal(validateJurisdictionCode("OR").value.status, "Legacy");
    assert.equal(validateJurisdictionCode("OD").value.status, "Current");
    assert.equal(validateJurisdictionCode("UW").value.category, "ROC Jurisdiction");

    const ukRes = validateJurisdictionCode("UK");
    assert.equal(ukRes.valid, false);
    assert.match(ukRes.error, /UT.*UR/);

    assert.equal(validateJurisdictionCode("ZZ").valid, false);
  });

  it("validateIncorporationYear enforces 4 digits and statutory bounds", () => {
    assert.equal(validateIncorporationYear("1981", 2026).value, 1981);
    assert.equal(validateIncorporationYear("2026", 2026).value, 2026);
    assert.equal(validateIncorporationYear("1849", 2026).valid, false);
    assert.equal(validateIncorporationYear("2099", 2026).valid, false);
    assert.equal(validateIncorporationYear("20A6", 2026).valid, false);
  });

  it("validateCompanyType recognises MCA company classification codes", () => {
    assert.equal(validateCompanyType("PTC").value.label, "Private Limited Company");
    assert.equal(validateCompanyType("OPC").value.label, "One Person Company");
    assert.equal(validateCompanyType("NPL").valid, true);
    assert.equal(validateCompanyType("XYZ").valid, false);
  });

  it("validateRegistrationNumber requires 6 digits and rejects 000000", () => {
    assert.equal(validateRegistrationNumber("013115").value, "013115");
    assert.equal(validateRegistrationNumber("000000").valid, false);
    assert.equal(validateRegistrationNumber("01311A").valid, false);
    assert.equal(validateRegistrationNumber("12345").valid, false);
  });
});

describe("validateCIN end-to-end", () => {
  it("decodes a valid listed CIN (Infosys)", () => {
    const res = validateCIN("L85110KA1981PLC013115", { maxYear: 2026 });
    assert.equal(res.valid, true);
    assert.equal(res.type, "CIN");
    assert.deepEqual(res.errors, []);
    assert.equal(res.decoded.listingStatus.code, "L");
    assert.equal(res.decoded.industryCode.code, "85110");
    assert.equal(res.decoded.jurisdiction.name, "Karnataka");
    assert.equal(res.decoded.incorporationYear, 1981);
    assert.equal(res.decoded.companyType.code, "PLC");
    assert.equal(res.decoded.registrationNumber, "013115");
  });

  it("normalizes lowercase and surrounding whitespace while preserving original", () => {
    const res = validateCIN("  u72900mh2016ptc281055  ", { maxYear: 2026 });
    assert.equal(res.valid, true);
    assert.equal(res.original, "u72900mh2016ptc281055");
    assert.equal(res.normalized, "U72900MH2016PTC281055");
    assert.equal(res.decoded.jurisdiction.code, "MH");
  });

  it("supports Feb 2026 split ROC codes (UW, DC, MR, ME, WR)", () => {
    for (const code of ["UW", "DC", "MR", "ME", "WR"]) {
      const res = validateCIN(`U62011${code}2026PTC200415`, { maxYear: 2026 });
      assert.equal(res.valid, true, `Expected ${code} to be valid`);
    }
  });

  it("returns length error for wrong length CINs", () => {
    const res = validateCIN("U72900MH2016PTC");
    assert.equal(res.valid, false);
    assert.equal(res.decoded, null);
    assert.match(res.errors[0], /expected 21 characters, got 15/i);
  });

  it("collects all specific component errors in a 21-char invalid CIN", () => {
    // Invalid listing (X), industry (7290A), jurisdiction (UK), year (2099), type (XYZ), reg (000000)
    const res = validateCIN("X7290AUK2099XYZ000000", { maxYear: 2026 });
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 6);
    assert.match(res.errors[0], /listing status/i);
    assert.match(res.errors[1], /industry code/i);
    assert.match(res.errors[2], /jurisdiction code/i);
    assert.match(res.errors[3], /incorporation year/i);
    assert.match(res.errors[4], /company type/i);
    assert.match(res.errors[5], /registration number/i);
  });
});

describe("validateLLPIN", () => {
  it("validates standard AAA-1234 LLPIN and identifies it as an LLP", () => {
    const res = validateLLPIN("AAA-1234");
    assert.equal(res.valid, true);
    assert.equal(res.type, "LLPIN");
    assert.equal(res.entityType, "Limited Liability Partnership (LLP)");
    assert.equal(res.normalized, "AAA-1234");
    assert.equal(res.decoded.prefix, "AAA");
    assert.equal(res.decoded.serialNumber, "1234");
    assert.equal(res.decoded.jurisdiction, undefined);
    assert.equal(res.decoded.incorporationYear, undefined);
    assert.equal(res.decoded.listingStatus, undefined);
    assert.deepEqual(res.errors, []);
  });

  it("normalizes lowercase and surrounding whitespace for LLPIN", () => {
    const res = validateLLPIN("  aae-9876 ");
    assert.equal(res.valid, true);
    assert.equal(res.original, "aae-9876");
    assert.equal(res.normalized, "AAE-9876");
  });

  it("rejects empty or whitespace-containing LLPINs", () => {
    assert.equal(validateLLPIN("").valid, false);
    const spaceRes = validateLLPIN("AAA 1234");
    assert.equal(spaceRes.valid, false);
    assert.match(spaceRes.errors[0], /spaces or whitespace/i);
  });

  it("rejects missing hyphen, wrong prefix, wrong digits, and 0000", () => {
    const noHyphen = validateLLPIN("AAA1234");
    assert.equal(noHyphen.valid, false);
    assert.match(noHyphen.errors.join(" "), /hyphen/i);

    const shortPrefix = validateLLPIN("AA-1234");
    assert.equal(shortPrefix.valid, false);
    assert.match(shortPrefix.errors.join(" "), /prefix/i);

    const alphaSuffix = validateLLPIN("AAA-12AB");
    assert.equal(alphaSuffix.valid, false);
    assert.match(alphaSuffix.errors.join(" "), /4 numeric digits/i);

    const zeroSuffix = validateLLPIN("AAA-0000");
    assert.equal(zeroSuffix.valid, false);
    assert.match(zeroSuffix.errors.join(" "), /all zeros/i);
  });
});

describe("Lookup tables and unknown vs invalid distinction (Phase 4)", () => {
  it("contains all 47 verified MCA jurisdiction codes, 12 company types, and 2 listing statuses", () => {
    assert.equal(Object.keys(JURISDICTION_CODES).length, 47);
    assert.equal(Object.keys(COMPANY_TYPES).length, 12);
    assert.equal(Object.keys(LISTING_STATUS).length, 2);
    assert.equal(lookupListingStatus("L").label, "Listed");
    assert.equal(lookupJurisdiction("LH").name, "Ladakh");
    assert.equal(lookupCompanyType("NPL").code, "NPL");
    assert.equal(lookupNicDivision("99000").division, "99");
    assert.ok(NIC_DIVISIONS["97"]);
  });

  it("distinguishes unknown codes from invalid format characters", () => {
    const unknownJur = validateJurisdictionCode("ZZ");
    assert.equal(unknownJur.valid, false);
    assert.match(unknownJur.error, /Unknown jurisdiction code/i);

    const invalidJur = validateJurisdictionCode("1A");
    assert.equal(invalidJur.valid, false);
    assert.match(invalidJur.error, /Invalid jurisdiction code format/i);

    const unknownType = validateCompanyType("ZZZ");
    assert.equal(unknownType.valid, false);
    assert.match(unknownType.error, /Unknown company type code/i);

    const invalidType = validateCompanyType("P1C");
    assert.equal(invalidType.valid, false);
    assert.match(invalidType.error, /Invalid company type format/i);
  });
});

describe("Batch classification & export formatting (Phase 5)", () => {
  it("validates mixed CIN and LLPIN batch and tracks duplicates", () => {
    const batch = validateBatch(
      [
        "L85110KA1981PLC013115",
        "aaa-1234",
        "L85110KA1981PLC013115",
        "INVALID-123",
      ],
      { maxYear: 2026 }
    );

    assert.equal(batch.summary.total, 4);
    assert.equal(batch.summary.valid, 3);
    assert.equal(batch.summary.invalid, 1);
    assert.equal(batch.summary.cinCount, 2);
    assert.equal(batch.summary.llpinCount, 2);
    assert.equal(batch.summary.duplicateCount, 1);
    assert.equal(batch.results[2].isDuplicate, true);
    assert.equal(classifyAndValidate("AAA1234").type, "LLPIN");
  });

  it("formats individual, batch copy text, and CSV output safely", () => {
    const batch = validateBatch(["L85110KA1981PLC013115", "AAA-1234"], {
      maxYear: 2026,
    });
    const singleText = formatResultForCopy(batch.results[0]);
    assert.match(singleText, /Infosys|Listed \(L\)/);
    assert.match(singleText, /Karnataka \(KA/);

    const batchText = formatBatchForCopy(batch.results);
    assert.match(batchText, /---/);

    const csv = formatResultsAsCSV(batch.results);
    const lines = csv.split("\n");
    assert.equal(lines.length, 3);
    assert.match(lines[0], /Identifier,Normalized,Type,Status/);
    assert.match(lines[1], /L85110KA1981PLC013115/);
    assert.match(lines[2], /Limited Liability Partnership/);
  });
});

describe("Error handling & edge cases (Phase 6)", () => {
  it("handles empty, whitespace-only, and non-string inputs safely without crashing", () => {
    assert.deepEqual(parseInputLines(""), []);
    assert.deepEqual(parseInputLines("   \n\n  \t \r\n "), []);
    assert.deepEqual(parseInputLines(null), []);
    assert.equal(validateCIN(null).valid, false);
    assert.equal(validateCIN(undefined).valid, false);
    assert.equal(validateLLPIN(null).valid, false);
    assert.equal(validateBatch(null).summary.total, 0);
  });

  it("ignores blank lines and trims extra spaces in multi-line input", () => {
    const raw = "\n  L85110KA1981PLC013115  \r\n\r\n   aaa-1234   \n\n";
    const lines = parseInputLines(raw);
    assert.deepEqual(lines, ["L85110KA1981PLC013115", "aaa-1234"]);

    const batch = validateBatch(lines, { maxYear: 2026 });
    assert.equal(batch.summary.total, 2);
    assert.equal(batch.summary.valid, 2);
  });

  it("rejects internal spaces and non-ASCII characters cleanly", () => {
    const spacedCin = validateCIN("L85110 KA1981PLC013115");
    assert.equal(spacedCin.valid, false);
    assert.match(spacedCin.errors[0], /spaces/i);

    const zwspCin = validateCIN("L85110KA1981PLC01311\u200B");
    assert.equal(zwspCin.valid, false);
  });

  it("rejects alphabetic characters in numeric positions and invalid years", () => {
    const res = validateCIN("U7290AMH20A6PTC28105B", { maxYear: 2026 });
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 3);
    assert.match(res.errors[0], /industry code/i);
    assert.match(res.errors[1], /incorporation year/i);
    assert.match(res.errors[2], /registration number/i);
  });

  it("rejects various malformed LLPIN structures", () => {
    for (const bad of ["AA-1234", "AAAA-1234", "AAA-123", "AAA-12345", "123-1234", "AAA--1234"]) {
      const res = validateLLPIN(bad);
      assert.equal(res.valid, false, `Expected ${bad} to be invalid`);
      assert.ok(res.errors.length > 0);
    }
  });

  it("processes large batches (500 identifiers) quickly without errors", () => {
    const largeList = Array.from({ length: 500 }, (_, i) =>
      i % 2 === 0 ? "L85110KA1981PLC013115" : "AAA-1234"
    );
    const batch = validateBatch(largeList, { maxYear: 2026 });
    assert.equal(batch.summary.total, 500);
    assert.equal(batch.summary.valid, 500);
    assert.equal(batch.summary.duplicateCount, 498);
  });
});

describe("Comprehensive audit (Phase 8)", () => {
  it("verifies every jurisdiction and company type lookup entry has complete metadata", () => {
    for (const [code, entry] of Object.entries(JURISDICTION_CODES)) {
      assert.equal(entry.code, code);
      assert.ok(entry.name.length > 0);
      assert.ok(entry.roc.length > 0);
      assert.ok(["State", "Union Territory", "ROC Jurisdiction"].includes(entry.category));
      assert.ok(["Current", "Legacy"].includes(entry.status));
    }

    for (const [code, entry] of Object.entries(COMPANY_TYPES)) {
      assert.equal(entry.code, code);
      assert.ok(entry.label.length > 0);
      assert.ok(entry.description.length > 0);
    }
  });

  it("guards CSV export against spreadsheet formula injection", () => {
    const batch = validateBatch(["=CMD()"]);
    const csv = formatResultsAsCSV(batch.results);
    assert.match(csv, /'=CMD\(\)/);
  });

  it("does not label invalid LLPINs as valid LLP entities in copy or CSV exports", () => {
    const batch = validateBatch(["INVALID-123"]);
    const copyText = formatResultForCopy(batch.results[0]);
    assert.match(copyText, /Entity Type: N\/A \(Invalid LLPIN\)/);

    const csv = formatResultsAsCSV(batch.results);
    assert.doesNotMatch(csv, /Limited Liability Partnership/);
  });
});





