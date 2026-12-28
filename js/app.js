/**
 * app.js
 * ------
 * UI controller for CIN Decoder.
 * Handles input counters, batch validation, summary cards, filtering, searching,
 * collapsible result cards, copy actions, and CSV export.
 */

import {
  MAX_INPUT_CHARS,
  MAX_INPUT_LINES,
  parseInputLines,
  validateBatch,
} from "./validator.js";
import {
  formatBatchForCopy,
  formatResultForCopy,
  formatResultsAsCSV,
} from "./exporter.js";

const SAMPLE_IDENTIFIERS = [
  "L85110KA1981PLC013115",
  "U72900MH2016PTC281055",
  "U62011UW2026PTC200415",
  "U74900OR2012PTC015123",
  "AAA-1234",
  "AAE-9876",
  "U74900UK2020PTC123456",
  "X7290AUK2099XYZ000000",
  "INVALID-123",
].join("\n");

const state = {
  results: [],
  filter: "all",
  search: "",
  collapsedIndices: new Set(),
};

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
  resultsToolbar: document.getElementById("results-toolbar"),
  resultsMeta: document.getElementById("results-meta"),
  resultsSearch: document.getElementById("results-search"),
  filterButtons: Array.from(document.querySelectorAll(".filter-pill")),
  expandAllBtn: document.getElementById("expand-all-btn"),
  collapseAllBtn: document.getElementById("collapse-all-btn"),
  copyAllBtn: document.getElementById("copy-all-btn"),
  exportCsvBtn: document.getElementById("export-csv-btn"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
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

  if (charLen > MAX_INPUT_CHARS) {
    showWarning(
      `Input exceeds the ${MAX_INPUT_CHARS.toLocaleString()}-character limit (${charLen.toLocaleString()} characters). Please shorten your input.`
    );
    return false;
  }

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

function updateSummaryCards(summary) {
  elements.statTotal.textContent = String(summary.total);
  elements.statValid.textContent = String(summary.valid);
  elements.statInvalid.textContent = String(summary.invalid);
  elements.statCin.textContent = String(summary.cinCount);
  elements.statLlpin.textContent = String(summary.llpinCount);
}

function resetSummaryCards() {
  updateSummaryCards({
    total: 0,
    valid: 0,
    invalid: 0,
    cinCount: 0,
    llpinCount: 0,
  });
}

function setGlobalActionsEnabled(enabled) {
  elements.expandAllBtn.disabled = !enabled;
  elements.collapseAllBtn.disabled = !enabled;
  elements.copyAllBtn.disabled = !enabled;
  elements.exportCsvBtn.disabled = !enabled;
  elements.resultsToolbar.hidden = !enabled;
  elements.resultsMeta.hidden = !enabled;
}

function renderEmptyState(titleText, descText) {
  elements.resultsContainer.replaceChildren();

  const wrapper = document.createElement("div");
  wrapper.className = "empty-state";

  const title = document.createElement("p");
  title.className = "empty-state-title";
  title.textContent = titleText;

  const desc = document.createElement("p");
  desc.className = "empty-state-desc";
  desc.textContent = descText;

  wrapper.append(title, desc);
  elements.resultsContainer.appendChild(wrapper);
}

function createDecodedField(label, value, subtext = "") {
  const field = document.createElement("div");
  field.className = "decoded-field";

  const labelEl = document.createElement("span");
  labelEl.className = "decoded-label";
  labelEl.textContent = label;

  const valueEl = document.createElement("span");
  valueEl.className = "decoded-value";
  valueEl.textContent = value;

  field.append(labelEl, valueEl);

  if (subtext) {
    const subEl = document.createElement("span");
    subEl.className = "decoded-sub";
    subEl.textContent = subtext;
    field.appendChild(subEl);
  }

  return field;
}

const copyButtonTimers = new WeakMap();

function setTemporaryButtonLabel(buttonEl, tempLabel, originalLabel) {
  if (!buttonEl) return;
  const existingTimer = copyButtonTimers.get(buttonEl);
  if (existingTimer) {
    window.clearTimeout(existingTimer);
  }
  buttonEl.textContent = tempLabel;
  const timerId = window.setTimeout(() => {
    buttonEl.textContent = originalLabel;
    copyButtonTimers.delete(buttonEl);
  }, 1500);
  copyButtonTimers.set(buttonEl, timerId);
}

async function copyTextToClipboard(text, buttonEl, originalLabel) {
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "absolute";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }
    setTemporaryButtonLabel(buttonEl, "Copied!", originalLabel);
  } catch {
    setTemporaryButtonLabel(buttonEl, "Copy failed", originalLabel);
  }
}

function buildResultCard(item) {
  const isCollapsed = state.collapsedIndices.has(item.index);
  const card = document.createElement("article");
  card.className = `result-card ${
    item.valid ? "result-card--valid" : "result-card--invalid"
  }${isCollapsed ? " result-card--collapsed" : ""}`;

  // Header
  const header = document.createElement("div");
  header.className = "result-card-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "result-card-title-group";

  const indexEl = document.createElement("span");
  indexEl.className = "result-index";
  indexEl.textContent = `#${item.index}`;

  const idEl = document.createElement("span");
  idEl.className = "result-identifier";
  idEl.textContent = item.original;

  const statusBadge = document.createElement("span");
  statusBadge.className = `status-badge ${
    item.valid ? "status-badge--valid" : "status-badge--invalid"
  }`;
  statusBadge.textContent = item.valid ? "Valid" : "Invalid";

  const typeBadge = document.createElement("span");
  typeBadge.className = "type-badge";
  typeBadge.textContent = item.type;

  titleGroup.append(indexEl, idEl, statusBadge, typeBadge);

  if (item.isDuplicate) {
    const dupBadge = document.createElement("span");
    dupBadge.className = "dup-badge";
    dupBadge.textContent = "Duplicate";
    titleGroup.appendChild(dupBadge);
  }

  const actions = document.createElement("div");
  actions.className = "result-card-actions";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn btn-ghost btn-sm";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", () => {
    copyTextToClipboard(formatResultForCopy(item), copyBtn, "Copy");
  });

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "btn btn-ghost btn-sm";
  toggleBtn.setAttribute("aria-expanded", String(!isCollapsed));
  toggleBtn.textContent = isCollapsed ? "Expand" : "Collapse";
  toggleBtn.addEventListener("click", () => {
    if (state.collapsedIndices.has(item.index)) {
      state.collapsedIndices.delete(item.index);
    } else {
      state.collapsedIndices.add(item.index);
    }
    renderFilteredResults();
  });

  actions.append(copyBtn, toggleBtn);
  header.append(titleGroup, actions);

  // Body
  const body = document.createElement("div");
  body.className = "result-card-body";

  if (item.type === "CIN" && item.decoded) {
    const d = item.decoded;
    const grid = document.createElement("div");
    grid.className = "decoded-grid";

    grid.append(
      createDecodedField(
        "Listing Status",
        d.listingStatus ? `${d.listingStatus.label} (${d.listingStatus.code})` : "Invalid",
        d.listingStatus ? d.listingStatus.description : ""
      ),
      createDecodedField(
        "Industry Code",
        d.industryCode ? d.industryCode.code : "Invalid",
        d.industryCode?.divisionName
          ? `Div ${d.industryCode.division}: ${d.industryCode.divisionName} (NIC-2008 ref)`
          : ""
      ),
      createDecodedField(
        "State / Jurisdiction",
        d.jurisdiction ? `${d.jurisdiction.name} (${d.jurisdiction.code})` : "Invalid",
        d.jurisdiction ? `${d.jurisdiction.roc} • ${d.jurisdiction.status}` : ""
      ),
      createDecodedField(
        "Incorporation Year",
        d.incorporationYear != null ? String(d.incorporationYear) : "Invalid"
      ),
      createDecodedField(
        "Company Type",
        d.companyType ? `${d.companyType.label} (${d.companyType.code})` : "Invalid",
        d.companyType ? d.companyType.description : ""
      ),
      createDecodedField(
        "ROC Registration No.",
        d.registrationNumber ?? "Invalid"
      )
    );

    body.appendChild(grid);
  } else if (item.type === "LLPIN") {
    const grid = document.createElement("div");
    grid.className = "decoded-grid";

    grid.append(
      createDecodedField(
        "Entity Type",
        item.valid ? item.entityType : "Invalid LLPIN"
      ),
      createDecodedField(
        "LLPIN Prefix",
        item.decoded ? item.decoded.prefix : "Invalid"
      ),
      createDecodedField(
        "Serial Number",
        item.decoded ? item.decoded.serialNumber : "Invalid"
      )
    );
    body.appendChild(grid);

    const note = document.createElement("div");
    note.className = "llpin-note";
    note.textContent =
      "LLPIN is a sequential identifier. State/jurisdiction, listing status, industry code, incorporation year, and company type are not encoded in an LLPIN.";
    body.appendChild(note);
  }

  if (item.errors && item.errors.length > 0) {
    const errorPanel = document.createElement("div");
    errorPanel.className = "error-panel";

    const errorTitle = document.createElement("p");
    errorTitle.className = "error-panel-title";
    errorTitle.textContent = `Validation ${
      item.errors.length === 1 ? "Error" : "Errors"
    } (${item.errors.length}):`;

    const list = document.createElement("ul");
    list.className = "error-list";
    for (const err of item.errors) {
      const li = document.createElement("li");
      li.textContent = err;
      list.appendChild(li);
    }

    errorPanel.append(errorTitle, list);
    body.appendChild(errorPanel);
  }

  card.append(header, body);
  return card;
}

function getFilteredResults() {
  const q = state.search.trim().toLowerCase();

  return state.results.filter((item) => {
    if (state.filter === "valid" && !item.valid) return false;
    if (state.filter === "invalid" && item.valid) return false;
    if (state.filter === "cin" && item.type !== "CIN") return false;
    if (state.filter === "llpin" && item.type !== "LLPIN") return false;

    if (!q) return true;

    const searchableParts = [
      item.original,
      item.normalized,
      item.type,
      item.entityType,
      item.decoded?.jurisdiction?.name,
      item.decoded?.jurisdiction?.code,
      item.decoded?.jurisdiction?.roc,
      item.decoded?.companyType?.label,
      item.decoded?.companyType?.code,
      item.decoded?.listingStatus?.label,
      item.decoded?.industryCode?.code,
      item.decoded?.industryCode?.divisionName,
      String(item.decoded?.incorporationYear ?? ""),
      ...(item.errors ?? []),
    ];

    return searchableParts
      .filter(Boolean)
      .some((part) => String(part).toLowerCase().includes(q));
  });
}

function setGlobalButtonsDisabled(disabled) {
  elements.expandAllBtn.disabled = disabled;
  elements.collapseAllBtn.disabled = disabled;
  elements.copyAllBtn.disabled = disabled;
  elements.exportCsvBtn.disabled = disabled;
}

function renderFilteredResults() {
  if (state.results.length === 0) {
    setGlobalActionsEnabled(false);
    renderEmptyState(
      "No identifiers validated yet",
      "Enter one or more CINs / LLPINs above and click Validate Identifiers, or click Load Sample to test with example data."
    );
    return;
  }

  setGlobalActionsEnabled(true);
  const filtered = getFilteredResults();

  elements.resultsMeta.textContent = `Showing ${filtered.length} of ${state.results.length} ${
    state.results.length === 1 ? "entry" : "entries"
  }`;

  if (filtered.length === 0) {
    setGlobalButtonsDisabled(true);
    renderEmptyState(
      "No matching results",
      "Try clearing your search query or switching the active status/type filter."
    );
    return;
  }

  setGlobalButtonsDisabled(false);

  const fragment = document.createDocumentFragment();
  for (const item of filtered) {
    fragment.appendChild(buildResultCard(item));
  }
  elements.resultsContainer.replaceChildren(fragment);
}

function handleValidateClick() {
  const withinLimits = updateInputStats();
  if (!withinLimits) {
    return;
  }

  const lines = parseInputLines(elements.input.value);
  if (lines.length === 0) {
    state.results = [];
    state.collapsedIndices.clear();
    resetSummaryCards();
    renderFilteredResults();
    showWarning("Please enter at least one CIN or LLPIN before validating.");
    return;
  }

  const { results, summary } = validateBatch(lines);
  state.results = results;
  state.collapsedIndices.clear();

  updateSummaryCards(summary);
  renderFilteredResults();
}

function handleSampleClick() {
  elements.input.value = SAMPLE_IDENTIFIERS;
  updateInputStats();
  handleValidateClick();
}

function setActiveFilter(filterValue) {
  state.filter = filterValue || "all";
  for (const pill of elements.filterButtons) {
    const isActive = pill.dataset.filter === state.filter;
    pill.classList.toggle("is-active", isActive);
    pill.setAttribute("aria-pressed", String(isActive));
  }
}

function handleClearClick() {
  elements.input.value = "";
  state.results = [];
  state.search = "";
  state.collapsedIndices.clear();

  elements.resultsSearch.value = "";
  setActiveFilter("all");

  hideWarning();
  updateInputStats();
  resetSummaryCards();
  renderFilteredResults();
  elements.input.focus();
}

function handleFilterClick(event) {
  const btn = event.currentTarget;
  setActiveFilter(btn.dataset.filter);
  renderFilteredResults();
}

function handleExportCsv() {
  const filtered = getFilteredResults();
  if (filtered.length === 0) return;

  const csv = formatResultsAsCSV(filtered);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cin-decoder-results.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    elements.themeToggleBtn.textContent = isDark ? "Light Mode" : "Dark Mode";
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = window.localStorage.getItem("cin-decoder-theme");
  } catch {
    saved = null;
  }
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

function handleThemeToggle() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    window.localStorage.setItem("cin-decoder-theme", next);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

function init() {
  initTheme();
  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.addEventListener("click", handleThemeToggle);
  }

  elements.input.addEventListener("input", updateInputStats);
  elements.validateBtn.addEventListener("click", handleValidateClick);
  elements.sampleBtn.addEventListener("click", handleSampleClick);
  elements.clearBtn.addEventListener("click", handleClearClick);

  for (const pill of elements.filterButtons) {
    pill.setAttribute("aria-pressed", String(pill.classList.contains("is-active")));
    pill.addEventListener("click", handleFilterClick);
  }

  elements.resultsSearch.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderFilteredResults();
  });

  elements.expandAllBtn.addEventListener("click", () => {
    state.collapsedIndices.clear();
    renderFilteredResults();
  });

  elements.collapseAllBtn.addEventListener("click", () => {
    for (const item of state.results) {
      state.collapsedIndices.add(item.index);
    }
    renderFilteredResults();
  });

  elements.copyAllBtn.addEventListener("click", () => {
    const filtered = getFilteredResults();
    if (filtered.length === 0) return;
    const text = formatBatchForCopy(filtered);
    copyTextToClipboard(text, elements.copyAllBtn, "Copy All");
  });

  elements.exportCsvBtn.addEventListener("click", handleExportCsv);

  updateInputStats();
  resetSummaryCards();
  renderFilteredResults();
}

init();
