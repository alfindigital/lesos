"""Buat SQL data contoh untuk D1 demo dari database hasil `src/lib/seed.ts`.

Pakai:
  1. TURSO_DATABASE_URL=file:tmp/demo-seed.db npx drizzle-kit push --force   (atau jalankan drizzle/*.sql)
  2. TURSO_DATABASE_URL=file:tmp/demo-seed.db npx tsx src/lib/seed.ts
  3. python -I scripts/make-demo-seed.py tmp/demo-seed.db tmp/demo-seed.sql
  4. npx wrangler d1 execute les-os-demo --remote --file tmp/demo-seed.sql

Semua tanggal digeser supaya sesi terbaru = kemarin, agar demo tidak terlihat basi.
Tabel dikosongkan dulu, jadi aman diulang untuk mereset demo.
"""
import datetime as dt
import sqlite3
import sys

TABLES = ["tutors", "students", "sessions", "invoices"]  # urutan aman untuk foreign key
MS_COLUMNS = {"created_at", "paid_at", "updated_at"}
DATE_COLUMNS = {"session_date"}


def sql_literal(value):
    if value is None:
        return "NULL"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def main(src: str, out: str) -> None:
    con = sqlite3.connect(src)
    latest = con.execute("SELECT max(session_date) FROM sessions").fetchone()[0]
    target = dt.date.today() - dt.timedelta(days=1)
    shift = target - dt.date.fromisoformat(latest)
    shift_ms = int(shift.total_seconds() * 1000)
    now_ms = int(dt.datetime.now(dt.timezone.utc).timestamp() * 1000)

    lines = [f"DELETE FROM {t};" for t in ["uploads", *reversed(TABLES)]]
    for table in TABLES:
        cur = con.execute(f"SELECT * FROM {table}")
        cols = [d[0] for d in cur.description]
        for row in cur.fetchall():
            values = []
            for col, val in zip(cols, row):
                if col in MS_COLUMNS and isinstance(val, int):
                    # Waktu yang sudah "sekarang" (mis. created_at murid saat seed) jangan digeser ke masa depan.
                    if val + shift_ms <= now_ms:
                        val += shift_ms
                elif col in DATE_COLUMNS and isinstance(val, str):
                    val = (dt.date.fromisoformat(val) + shift).isoformat()
                values.append(sql_literal(val))
            lines.append(f"INSERT INTO {table} ({', '.join(cols)}) VALUES ({', '.join(values)});")

    with open(out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")
    print(f"{out}: {len(lines)} pernyataan, tanggal digeser {shift.days} hari")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
