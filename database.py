# database.py
# This file connects Python to MySQL
# Think of it as the BRIDGE between your code and the database

import pymysql
import pymysql.cursors
import os
from dotenv import load_dotenv

load_dotenv()  # reads your .env file to get the password


def get_connection():
    # This function opens a connection to MySQL
    # Call this function whenever you need to talk to the database
    connection = pymysql.connect(
        host     = os.getenv("DB_HOST",     "localhost"),
        port     = int(os.getenv("DB_PORT", 3306)),
        user     = os.getenv("DB_USER",     "root"),
        password = os.getenv("DB_PASSWORD", ""),
        database = os.getenv("DB_NAME",     "myproject"),
        charset  = "utf8mb4",
        cursorclass = pymysql.cursors.DictCursor,
        autocommit  = True,
    )
    return connection


def test_connection():
    # This function tests if MySQL is connected
    # It runs when the server starts
    try:
        conn = get_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT VERSION() AS v")
            row = cur.fetchone()
        conn.close()
        print(f"✅  MySQL connected successfully!")
        print(f"✅  MySQL version: {row['v']}")
    except Exception as e:
        print(f"❌  MySQL connection FAILED!")
        print(f"❌  Error: {e}")
        print(f"    Check your .env file password")