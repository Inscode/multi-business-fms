-- New GRNs validate and retain the supplier's tax-inclusive invoice total.
-- Nullable preserves the meaning of historical notes that pre-date VAT capture.
ALTER TABLE inv_grns
    ADD COLUMN vat_pct NUMERIC(5,2),
    ADD COLUMN supplier_final_amount NUMERIC(14,2);
