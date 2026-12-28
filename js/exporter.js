/**
 * exporter.js
 * -----------
 * Pure formatting helpers for copying individual/batch results and exporting CSV.
 * Kept DOM-free so they can be unit-tested in Node and reused in the browser.
 */

/**
 * Formats a single validation result into a human-readable plain-text summary.
 * @param {object} item
 * @returns {string}
 */
export function formatResultForCopy(item) {
  const lines = [
    `Identifier: ${item.original}`,
    `Type: ${item.type}`,
    `Status: ${item.valid ? "Valid Format" : "Invalid Format"}`,
  ];

  if (item.type === "CIN" && item.decoded) {
    const d = item.decoded;
    lines.push(
      `Listing Status: ${d.listingStatus ? `${d.listingStatus.label} (${d.listingStatus.code})` : "Invalid"}`,
      `Industry Code: ${d.industryCode ? `${d.industryCode.code}${d.industryCode.divisionName ? ` — ${d.industryCode.divisionName}` : ""}` : "Invalid"}`,
      `State / Jurisdiction: ${d.jurisdiction ? `${d.jurisdiction.name} (${d.jurisdiction.code}, ${d.jurisdiction.roc})` : "Invalid"}`,
      `Incorporation Year: ${d.incorporationYear ?? "Invalid"}`,
      `Company Type: ${d.companyType ? `${d.companyType.label} (${d.companyType.code})` : "Invalid"}`,
      `ROC Registration No.: ${d.registrationNumber ?? "Invalid"}`
    );
  } else if (item.type === "LLPIN") {
    lines.push(
      `Entity Type: ${item.valid ? item.entityType : "N/A (Invalid LLPIN)"}`
    );
    if (item.decoded) {
      lines.push(
        `LLPIN Prefix: ${item.decoded.prefix}`,
        `Serial Number: ${item.decoded.serialNumber}`,
        `Note: ${item.decoded.note}`
      );
    }
  }

  if (item.errors && item.errors.length > 0) {
    lines.push(`Errors: ${item.errors.join(" | ")}`);
  }

  return lines.join("\n");
}

/**
 * Formats an array of validation results for clipboard copy.
 * @param {object[]} results
 * @returns {string}
 */
export function formatBatchForCopy(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return "";
  }
  return results.map((item) => formatResultForCopy(item)).join("\n\n---\n\n");
}

/**
 * Escapes a single CSV cell safely (RFC 4180 + spreadsheet formula-injection guard).
 * @param {unknown} value
 * @returns {string}
 */
function escapeCsvCell(value) {
  let str = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts validation results into a CSV string.
 * @param {object[]} results
 * @returns {string}
 */
export function formatResultsAsCSV(results) {
  const headers = [
    "Index",
    "Identifier",
    "Normalized",
    "Type",
    "Status",
    "Duplicate",
    "Listing Status",
    "Industry Code",
    "NIC-2008 Division",
    "State / Jurisdiction",
    "ROC Office",
    "Incorporation Year",
    "Company / Entity Type",
    "ROC Registration / LLP Serial",
    "Errors",
  ];

  const rows = (Array.isArray(results) ? results : []).map((item) => {
    const isCin = item.type === "CIN";
    const d = item.decoded;

    return [
      item.index ?? "",
      item.original ?? "",
      item.normalized ?? "",
      item.type ?? "",
      item.valid ? "Valid" : "Invalid",
      item.isDuplicate ? "Yes" : "No",
      isCin && d?.listingStatus ? `${d.listingStatus.label} (${d.listingStatus.code})` : "N/A",
      isCin && d?.industryCode ? d.industryCode.code : "N/A",
      isCin && d?.industryCode?.divisionName ? d.industryCode.divisionName : "N/A",
      isCin && d?.jurisdiction ? `${d.jurisdiction.name} (${d.jurisdiction.code})` : "N/A",
      isCin && d?.jurisdiction ? d.jurisdiction.roc : "N/A",
      isCin && d?.incorporationYear ? d.incorporationYear : "N/A",
      isCin
        ? d?.companyType
          ? `${d.companyType.label} (${d.companyType.code})`
          : "N/A"
        : item.valid
        ? item.entityType ?? "N/A"
        : "N/A",
      isCin
        ? d?.registrationNumber ?? "N/A"
        : d
        ? `${d.prefix}-${d.serialNumber}`
        : "N/A",
      item.errors?.length ? item.errors.join("; ") : "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
