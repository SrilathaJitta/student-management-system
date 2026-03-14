# server.py
# This is the BRAIN of your web application
# It listens for requests from the browser
# and talks to MySQL to get or save data

import json
import os
import re
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer
from database import get_connection, test_connection

PORT = 8000


class MyHandler(BaseHTTPRequestHandler):

    # This runs for every GET request
    # GET = browser is ASKING for data
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path   = parsed.path

        # Route: get all students from MySQL
        if path == "/api/students":
            self.get_students()

        # Route: serve HTML, CSS, JS files
        elif path == "/" or path.endswith((".html", ".css", ".js")):
            self.serve_file(path)

        else:
            self.send_json({"error": "Not found"}, 404)

    # This runs for every POST request
    # POST = browser is SENDING data to save
    def do_POST(self):
        if self.path == "/api/students":
            length = int(self.headers.get("Content-Length", 0))
            raw    = self.rfile.read(length)
            data   = json.loads(raw or "{}")
            self.add_student(data)
        else:
            self.send_json({"error": "Not found"}, 404)

    # Handle DELETE request
    # DELETE = browser wants to remove data
    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path   = parsed.path

        if path.startswith("/api/students/"):
            student_id = path.split("/")[-1]
            self.delete_student(student_id)
        else:
            self.send_json({"error": "Not found"}, 404)

    # Allow browser to call our server
    def do_OPTIONS(self):
        self.send_response(200)
        self.cors_headers()
        self.end_headers()

    # ── GET all students from MySQL ──────────────────────────
    def get_students(self):
        try:
            conn = get_connection()
            with conn.cursor() as cur:
                cur.execute("SELECT * FROM students ORDER BY created_at DESC")
                students = cur.fetchall()
            conn.close()

            # Convert datetime to string for JSON
            for s in students:
                if s.get("created_at"):
                    s["created_at"] = str(s["created_at"])

            self.send_json({"success": True, "students": students})

        except Exception as e:
            print(f"Error: {e}")
            self.send_json({"success": False, "error": str(e)}, 500)

    # ── ADD a new student to MySQL ───────────────────────────
    def add_student(self, data):
        name   = str(data.get("name",   "")).strip()
        email  = str(data.get("email",  "")).strip()
        course = str(data.get("course", "")).strip()
        mark   = data.get("mark", 0)

        # Validation - check all fields are filled
        errors = []
        if len(name) < 2:
            errors.append("Name must be at least 2 characters.")
        if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
            errors.append("Enter a valid email address.")
        if len(course) < 2:
            errors.append("Course name is required.")
        if not str(mark).isdigit() or int(mark) < 0 or int(mark) > 100:
            errors.append("Mark must be a number between 0 and 100.")

        if errors:
            self.send_json({"success": False, "errors": errors}, 400)
            return

        try:
            conn = get_connection()
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO students (name, email, course, mark) VALUES (%s, %s, %s, %s)",
                    (name, email, course, int(mark))
                )
                new_id = cur.lastrowid
            conn.close()
            print(f"  ✅  New student added: {name}")
            self.send_json({"success": True, "id": new_id}, 201)

        except Exception as e:
            print(f"Error: {e}")
            self.send_json({"success": False, "errors": [str(e)]}, 500)

    # ── DELETE a student from MySQL ──────────────────────────
    def delete_student(self, student_id):
        try:
            conn = get_connection()
            with conn.cursor() as cur:
                cur.execute("DELETE FROM students WHERE id = %s", (student_id,))
            conn.close()
            print(f"  🗑️   Student {student_id} deleted")
            self.send_json({"success": True})

        except Exception as e:
            self.send_json({"success": False, "error": str(e)}, 500)

    # ── Serve HTML / CSS / JS files ──────────────────────────
    def serve_file(self, path):
        if path == "/":
            path = "/index.html"

        file_path = os.path.join(
            os.path.dirname(__file__), "public" + path
        )

        types = {
            ".html": "text/html",
            ".css":  "text/css",
            ".js":   "application/javascript",
        }
        ext          = os.path.splitext(path)[1]
        content_type = types.get(ext, "text/plain")

        try:
            with open(file_path, "rb") as f:
                content = f.read()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.cors_headers()
            self.end_headers()
            self.wfile.write(content)
        except FileNotFoundError:
            self.send_json({"error": "File not found"}, 404)

    # ── Helper: send JSON response ───────────────────────────
    def send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.cors_headers()
        self.end_headers()
        self.wfile.write(body)

    # ── CORS: allows browser to call our server ──────────────
    def cors_headers(self):
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    # ── Hide default request logs ────────────────────────────
    def log_message(self, format, *args):
        print(f"  {self.command}  {self.path}")


# ── Start the server ─────────────────────────────────────────
if __name__ == "__main__":
    print("\n🚀  Student Management System")
    print("─" * 35)
    test_connection()
    print(f"\n    Open → http://localhost:{PORT}\n")
    server = HTTPServer(("", PORT), MyHandler)
    server.serve_forever()