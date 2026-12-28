# CIN Decoder — Indian Corporate Identity & LLPIN Checker

A lightweight, client-side web application for structurally validating and decoding Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)**.

## Features

- **Batch Processing**: Paste multiple CINs and LLPINs (one per line), ignoring blank lines and extra whitespace, with a `50,000`-character / `500`-line safety limit.
- **CIN Validation & Decoding (21 Characters)**:
  - Position 1: Listing Status (`L` / `U`)
  - Positions 2–6: 5-digit Industry (NIC) Code with NIC-2008 2-digit division reference
  - Positions 7–8: 2-character State / UT / ROC Jurisdiction Code (including legacy codes `OR`, `TG`, `UR`, sub-state ROCs `PN`, `TZ`, and Feb 2026 split ROCs `DC`, `MR`, `ME`, `UW`, `WR`)
  - Positions 9–12: 4-digit Incorporation Year (`1850`–current year)
  - Positions 13–15: 3-character Company Type (`PTC`, `PLC`, `OPC`, `NPL`, `FTC`, `FLC`, `GOI`, `SGC`, `GAP`, `GAT`, `ULL`, `ULT`)
  - Positions 16–21: 6-digit ROC Registration Number
- **Independent LLPIN Validation (`AAA-1234`)**: Validates LLPIN syntax and identifies the entity as a Limited Liability Partnership without inferring unencoded metadata.
- **Interactive Dashboard**: Summary cards, status/type filters, live search, collapsible result cards, individual/batch clipboard copy, CSV export, and dark mode.

## Accuracy & Scope

This application performs **structural validation and decoding only** in the browser. A validly formatted CIN or LLPIN does **not** verify that the entity exists in the Ministry of Corporate Affairs (MCA) database or that it is currently active.

## Running Locally & Testing

Serve the root directory with any static HTTP server:

```bash
python3 -m http.server 8080
```

Run the automated unit tests (Node.js 22+):

```bash
node --test tests/validator.test.js
```
