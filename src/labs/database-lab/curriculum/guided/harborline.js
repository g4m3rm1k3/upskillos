// Harborline Craft Supply's database as each sprint ends, so the next sprint can start from it.
// Keys are named <table>_id, so a foreign key has the same name as the key it points at.

export const CUSTOMERS = `CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
INSERT INTO customers (customer_id, full_name, email, phone, city) VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', NULL, NULL);`

export const ORDERS = `CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL
);
INSERT INTO orders (order_id, customer_id, order_date, status) VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'pending');`

const ORDER_ITEMS_V3 = `CREATE TABLE order_items (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL
);
INSERT INTO order_items (order_item_id, order_id, product_id, quantity) VALUES
  (1, 101, 1, 2),
  (2, 101, 2, 1),
  (3, 102, 3, 4),
  (4, 103, 1, 1);`

// Sprint 4 starts here: a temp has copied supplier details onto every product.
export const SPRINT4_SEED = `${CUSTOMERS}
${ORDERS}
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL,
  supplier_name TEXT NOT NULL,
  supplier_country TEXT NOT NULL
);
INSERT INTO products (product_id, sku, name, current_price, stock_qty, supplier_name, supplier_country) VALUES
  (1, 'CMP-01', 'Brass Compass', 45.00, 30, 'Nordic Forge', 'Norway'),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 50, 'Nordic Forge', 'Norway'),
  (3, 'JRN-03', 'Linen Journal', 18.00, 80, 'Kyoto Paperworks', 'Japan'),
  (4, 'LTH-04', 'Leather Journal Cover', 35.00, 12, 'Lisbon Leatherworks', 'Portugal');
${ORDER_ITEMS_V3}`

export const SPRINT3_SEED = `${CUSTOMERS}
${ORDERS}`

export const SPRINT2_SEED = CUSTOMERS

// The normalized database from Sprint 4 on, with a fuller quarter of data.
export const FULL_SCHEMA = `CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT
);
CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE suppliers (
  supplier_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL
);
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  current_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(supplier_id)
);
CREATE TABLE order_items (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL,
  unit_price REAL
);`

export const FULL_DATA = `INSERT INTO customers (customer_id, full_name, email, phone, city) VALUES
  (1, 'Alex Rivera', 'alex.r@studio.co', '555-0101', 'Portland'),
  (2, 'Alex Rivera', 'arivera@north.io', NULL, 'Seattle'),
  (3, 'Priya Patel', 'priya.p@craftmail.com', NULL, NULL),
  (4, 'Liam Brooks', 'liam@makerhub.org', '555-0177', 'Tacoma');
INSERT INTO orders (order_id, customer_id, order_date, status) VALUES
  (101, 1, '2025-03-01', 'paid'),
  (102, 1, '2025-03-14', 'shipped'),
  (103, 3, '2025-03-18', 'paid'),
  (104, 3, '2025-03-22', 'cancelled'),
  (105, 2, '2025-03-25', 'shipped');
INSERT INTO suppliers (supplier_id, name, country) VALUES
  (1, 'Nordic Forge', 'Norway'),
  (2, 'Kyoto Paperworks', 'Japan'),
  (3, 'Lisbon Leatherworks', 'Portugal');
INSERT INTO products (product_id, sku, name, current_price, stock_qty, supplier_id) VALUES
  (1, 'CMP-01', 'Brass Compass', 52.00, 30, 1),
  (2, 'WAX-02', 'Wax Seal Kit', 22.50, 50, 1),
  (3, 'JRN-03', 'Linen Journal', 18.00, 80, 2),
  (4, 'LTH-04', 'Leather Journal Cover', 35.00, 12, 3);
INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 101, 1, 2, 45.00),
  (2, 101, 2, 1, 22.50),
  (3, 102, 3, 4, 18.00),
  (4, 103, 1, 1, 45.00),
  (5, 104, 2, 3, 22.50),
  (6, 105, 3, 1, 18.00);`
