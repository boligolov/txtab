CREATE TABLE shop.orders (
  id     bigint,
  amount numeric(12,2)
);
COMMENT ON TABLE shop.orders IS 'one row per order';
