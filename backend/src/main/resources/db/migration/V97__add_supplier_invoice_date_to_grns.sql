-- Supplier document date is distinct from the date goods physically arrived.
-- Nullable so existing GRNs remain valid; new GRN entry requires both dates.
ALTER TABLE inv_grns
    ADD COLUMN supplier_invoice_date DATE;
