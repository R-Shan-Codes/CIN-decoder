/**
 * app.js
 * ------
 * UI controller for CIN Decoder.
 * Phase 1: Handles textarea counters, input limits, sample/clear actions,
 * and placeholder feedback for the Validate button.
 */

import {
  MAX_INPUT_CHARS,
  MAX_INPUT_LINES,
  parseInputLines,
} from "./validator.js";

const SAMPLE_IDENTIFIERS = [
  "L85110KA1981PLC013115",
  "U72900MH2016PTC281055",
  "U62011UW2026PTC200415",
  "AAA-1234",
  "AAE-9876",
  "U74900UK2020PTC123456",
  "INVALID-123",
].join("\n");

const elements = {
  input: document.getElementById("identifier-input"),
  lineCount: document.getElementById("line-count"),
  charCount: document.getElementById("char-count"),
  inputWarning: document.getElementById("input-warning"),
  validateBtn: document.getElementById("validate-btn"),
  sampleBtn: document.getElementById("sample-btn"),
  clearBtn: document.getElementById("clear-btn"),
  statTotal: document.getElementById("stat-total"),
  statValid: document.getElementById("stat-valid"),
  statInvalid: document.getElementById("stat-invalid"),
  statCin: document.getElementById("stat-cin"),
  statLlpin: document.getElementById("stat-llpin"),
  resultsContainer: document.getElementById("results-container"),
};

/**
 * Updates live character and non-empty line counts and checks limits.
 */
function updateInputStats() {
  const raw = elements.input.value;
  const lines = parseInputLines(raw);
  const charLen = raw.length;

  elements.lineCount.textContent = `${lines.length} ${lines.length === 1 ? "line" : "lines"}`;
  elements.charCount.textContent = `${charLen.toLocaleString()} / ${MAX_INPUT_CHARS.toLocaleString()} chars`;

  if (lines.length > MAX_INPUT_LINES) {
    showWarning(
      `Input exceeds the ${MAX_INPUT_LINES}-line limit (${lines.length} lines detected). Please reduce the batch size.`
    );
    return false;
  }

  hideWarning();
  return true;
}

function showWarning(message) {
  elements.inputWarning.textContent = message;
  elements.inputWarning.hidden = false;
}

function hideWarning() {
  elements.inputWarning.textContent = "";
  elements.inputWarning.hidden = true;
}

function resetSummaryCards() {
  elements.statTotal.textContent = "0";
  elements.statValid.textContent = "0";
  elements.statInvalid.textContent = "0";
  elements.statCin.textContent = "0";
  elements.statLlpin.textContent = "0";
}

function renderEmptyState() {
  elements.resultsContainer.replaceChildren();

  const wrapper = document.createElement("div");
  wrapper.className = "empty-state";

  const title = document.createElement("p");
  title.className = "empty-state-title";
  title.textContent = "No identifiers validated yet";

  const desc = document.createElement("p");
  desc.className = "empty-state-desc";
  desc.textContent =
    "Enter one or more CINs / LLPINs above and click Validate Identifiers, or click Load Sample to test with example data.";

  wrapper.append(title, desc);
  elements.resultsContainer.appendChild(wrapper);
}

function handleValidateClick() {
  const withinLimits = updateInputStats();
  if (!withinLimits) {
    return;
  }

  const lines = parseInputLines(elements.input.value);
  if (lines.length === 0) {
    resetSummaryCards();
    renderEmptyState();
    showWarning("Please enter at least one CIN or LLPIN before validating.");
    return;
  }

  elements.statTotal.textContent = String(lines.length);
  elements.resultsContainer.replaceChildren();

  const notice = document.createElement("div");
  notice.className = "phase-notice";

  const strong = document.createElement("strong");
  strong.textContent = `Ready to validate ${lines.length} ${lines.length === 1 ? "identifier" : "identifiers"}. `;

  const text = document.createTextNode(
    "The UI shell is active. The CIN/LLPIN validation and decoding engine will be wired in Phase 2."
  );

  notice.append(strong, text);
  elements.resultsContainer.appendChild(notice);
}

function handleSampleClick() {
  elements.input.value = SAMPLE_IDENTIFIERS;
  updateInputStats();
  elements.input.focus();
}

function handleClearClick() {
  elements.input.value = "";
  hideWarning();
  updateInputStats();
  resetSummaryCards();
  renderEmptyState();
  elements.input.focus();
}

function init() {
  elements.input.addEventListener("input", updateInputStats);
  elements.validateBtn.addEventListener("click", handleValidateClick);
  elements.sampleBtn.addEventListener("click", handleSampleClick);
  elements.clearBtn.addEventListener("click", handleClearClick);

  updateInputStats();
  resetSummaryCards();
}

init();
