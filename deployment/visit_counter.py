"""Portable WSGI visitor counter, using an independent SQLite database."""
import json
import sqlite3
from pathlib import Path

COUNTER_PATH = "/api/visits"


def with_visit_counter(application, database, allowed_origins, excluded_ips=()):
    """Wrap an existing WSGI app. Only the aggregate total is retained."""
    database = Path(database)
    allowed_origins = frozenset(allowed_origins)
    excluded_ips = frozenset(excluded_ips)

    def visit_counter(environ, start_response):
        if environ.get("PATH_INFO") != COUNTER_PATH:
            return application(environ, start_response)

        origin = environ.get("HTTP_ORIGIN")
        method = environ.get("REQUEST_METHOD", "GET")
        headers = [("Content-Type", "application/json; charset=utf-8"),
                   ("Cache-Control", "no-store"), ("Vary", "Origin")]
        if origin in allowed_origins:
            headers.append(("Access-Control-Allow-Origin", origin))

        def respond(status, payload):
            data = json.dumps(payload).encode("utf-8")
            start_response(status, headers + [("Content-Length", str(len(data)))])
            return [data]

        if method not in {"GET", "POST"}:
            return respond("405 Method Not Allowed", {"error": "method"})
        if method == "POST" and origin not in allowed_origins:
            return respond("403 Forbidden", {"error": "origin"})

        increment = method == "POST" and environ.get("REMOTE_ADDR") not in excluded_ips
        try:
            database.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            with sqlite3.connect(database, timeout=5) as conn:
                conn.execute("CREATE TABLE IF NOT EXISTS counter (id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL)")
                conn.execute("INSERT OR IGNORE INTO counter VALUES (1, 0)")
                if increment:
                    conn.execute("UPDATE counter SET total = total + 1 WHERE id = 1")
                total = conn.execute("SELECT total FROM counter WHERE id = 1").fetchone()[0]
            return respond("200 OK", {"total": total})
        except (OSError, sqlite3.Error):
            return respond("503 Service Unavailable", {"error": "counter unavailable"})

    return visit_counter
