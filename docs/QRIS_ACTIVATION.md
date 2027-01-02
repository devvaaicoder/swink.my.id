# R8.3 — QRIS deployment gate
Payment proof intake and merchant display are fail-closed. Do not use an unverified or substituted QR.
The operator must verify the recipient/settlement account, match the decoded static QRIS merchant
name and NMID to the official payment application, check currency IDR, lack of fixed amount and EMV CRC,
and obtain explicit activation approval before accepting real customer money.

Production setup (not part of source deployment, no actual merchant values in git):
1. Keep QRIS_PAYMENT_ENABLED=false. Crop the authentic QR graphic with its quiet zone,
   leaving its pixels unchanged; decode offline and independently confirm checksum and merchant.
2. Stage the PNG only in the existing private R2 bucket at billing/merchant/qr.png (<=64 KB).
   Never serve it through /media or a static asset directory. Set the Worker secret
   QRIS_MERCHANT_CONFIG to JSON with exact merchantName, nmid and lowercase SHA-256 imageSha256.
3. Confirm dry-run/config tests and readiness. The actual boolean remains false until the owner
   approves enabling public payment. A flag alone fails if configuration or image digest mismatches.
4. On activation verify /api/billing/capabilities includes the correct merchant and authoritative
   XRV/XLV prices, and the canonical /api/billing/merchant/qr.png decodes to the confirmed QR.
   Check the payment screen. No real transfer is required for this smoke test.
5. Confirm an order only after the operator finds the original incoming transaction in the merchant
   ledger, matches recipient/exact total, submits original reference and settled amount, and attests
   the match. Screenshot alone is not settlement; no activation or receipt before this step.
6. To stop intake hide QR and block new checkout/proof writes by resetting QRIS_PAYMENT_ENABLED=false.
   Existing authenticated history remains available. Preserve provider bindings and other feature flags.
