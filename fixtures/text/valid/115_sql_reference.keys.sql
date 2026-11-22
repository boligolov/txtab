ALTER TABLE shop.orders ADD PRIMARY KEY (id);
CREATE INDEX orders_amount ON shop.orders (amount);
