"""Seed SQLite sample database for Vanna backend."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "sample.db"

CUSTOMERS = [
    (1, "Alice Johnson", "alice@example.com", "New York", "USA", "2025-11-05"),
    (2, "Bob Smith", "bob@example.com", "San Francisco", "USA", "2025-11-18"),
    (3, "Carol Davis", "carol@example.com", "London", "UK", "2025-12-02"),
    (4, "David Kim", "david@example.com", "Toronto", "Canada", "2025-12-14"),
    (5, "Elena Rossi", "elena@example.com", "Milan", "Italy", "2026-01-08"),
    (6, "Frank Miller", "frank@example.com", "Chicago", "USA", "2026-01-21"),
    (7, "Grace Lee", "grace@example.com", "Seattle", "USA", "2026-02-03"),
    (8, "Henry Wilson", "henry@example.com", "Austin", "USA", "2026-02-19"),
    (9, "Iris Chen", "iris@example.com", "Singapore", "Singapore", "2026-03-11"),
    (10, "Jack Brown", "jack@example.com", "Sydney", "Australia", "2026-03-25"),
    (11, "Karen Patel", "karen@example.com", "Mumbai", "India", "2026-04-06"),
    (12, "Liam O'Connor", "liam@example.com", "Dublin", "Ireland", "2026-04-17"),
]

PRODUCTS = [
    (1, "Wireless Keyboard", "Electronics", 79.99, 45),
    (2, "4K Monitor 27-inch", "Electronics", 349.00, 18),
    (3, "USB-C Docking Station", "Electronics", 149.50, 32),
    (4, "Ergonomic Office Chair", "Furniture", 429.00, 12),
    (5, "Standing Desk Frame", "Furniture", 389.00, 9),
    (6, "Monitor Arm Mount", "Furniture", 89.00, 27),
    (7, "Notebook Pack (5x)", "Office Supplies", 18.50, 120),
    (8, "Gel Pen Set (12x)", "Office Supplies", 14.00, 150),
    (9, "Desk Organizer Tray", "Office Supplies", 26.00, 64),
    (10, "Analytics Pro License", "Software", 199.00, 999),
    (11, "Cloud Backup Plan", "Software", 99.00, 999),
    (12, "Team Collab Suite", "Software", 149.00, 999),
]

ORDERS = [
    (1, 1, 1, 2, 159.98, "completed", "2026-01-05"),
    (2, 2, 2, 1, 349.00, "completed", "2026-01-12"),
    (3, 3, 7, 3, 55.50, "completed", "2026-01-19"),
    (4, 4, 10, 1, 199.00, "completed", "2026-01-27"),
    (5, 5, 4, 1, 429.00, "completed", "2026-02-02"),
    (6, 1, 8, 4, 56.00, "completed", "2026-02-08"),
    (7, 6, 3, 2, 299.00, "completed", "2026-02-14"),
    (8, 7, 11, 2, 198.00, "completed", "2026-02-22"),
    (9, 8, 5, 1, 389.00, "shipped", "2026-03-03"),
    (10, 2, 6, 2, 178.00, "completed", "2026-03-09"),
    (11, 9, 12, 3, 447.00, "completed", "2026-03-16"),
    (12, 10, 9, 2, 52.00, "completed", "2026-03-24"),
    (13, 3, 2, 2, 698.00, "completed", "2026-04-04"),
    (14, 11, 1, 1, 79.99, "completed", "2026-04-11"),
    (15, 12, 10, 2, 398.00, "completed", "2026-04-18"),
    (16, 4, 7, 5, 92.50, "completed", "2026-04-26"),
    (17, 5, 3, 1, 149.50, "completed", "2026-05-03"),
    (18, 6, 4, 1, 429.00, "completed", "2026-05-10"),
    (19, 7, 8, 3, 42.00, "completed", "2026-05-17"),
    (20, 8, 11, 1, 99.00, "cancelled", "2026-05-25"),
    (21, 9, 2, 1, 349.00, "completed", "2026-06-02"),
    (22, 10, 5, 1, 389.00, "completed", "2026-06-11"),
    (23, 11, 12, 2, 298.00, "completed", "2026-06-19"),
    (24, 12, 9, 3, 78.00, "completed", "2026-06-28"),
    (25, 1, 6, 1, 89.00, "completed", "2026-07-06"),
    (26, 2, 10, 1, 199.00, "completed", "2026-07-14"),
    (27, 3, 1, 3, 239.97, "completed", "2026-07-21"),
    (28, 4, 3, 2, 299.00, "shipped", "2026-07-29"),
    (29, 5, 7, 4, 74.00, "completed", "2026-08-05"),
    (30, 6, 11, 3, 297.00, "completed", "2026-08-13"),
    (31, 7, 4, 2, 858.00, "completed", "2026-08-22"),
    (32, 8, 8, 2, 28.00, "completed", "2026-08-30"),
    (33, 9, 6, 2, 178.00, "completed", "2026-09-07"),
    (34, 10, 12, 1, 149.00, "completed", "2026-09-15"),
    (35, 11, 2, 1, 349.00, "completed", "2026-09-23"),
    (36, 12, 5, 1, 389.00, "pending", "2026-09-29"),
    (37, 1, 10, 2, 398.00, "completed", "2026-10-04"),
    (38, 3, 9, 4, 104.00, "completed", "2026-10-12"),
    (39, 6, 1, 2, 159.98, "completed", "2026-10-20"),
    (40, 9, 3, 1, 149.50, "completed", "2026-10-27"),
]


def seed() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE customers (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                city TEXT NOT NULL,
                country TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE products (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price REAL NOT NULL,
                stock INTEGER NOT NULL
            );

            CREATE TABLE orders (
                id INTEGER PRIMARY KEY,
                customer_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL,
                total_amount REAL NOT NULL,
                status TEXT NOT NULL,
                order_date TEXT NOT NULL,
                FOREIGN KEY (customer_id) REFERENCES customers(id),
                FOREIGN KEY (product_id) REFERENCES products(id)
            );
            """
        )

        cur.executemany(
            "INSERT INTO customers (id, name, email, city, country, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            CUSTOMERS,
        )
        cur.executemany(
            "INSERT INTO products (id, name, category, price, stock) VALUES (?, ?, ?, ?, ?)",
            PRODUCTS,
        )
        cur.executemany(
            "INSERT INTO orders (id, customer_id, product_id, quantity, total_amount, status, order_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ORDERS,
        )
        conn.commit()

        for table in ("customers", "products", "orders"):
            count = cur.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            print(f"{table}: {count} rows")
    finally:
        conn.close()


if __name__ == "__main__":
    seed()
