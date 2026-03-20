import csv
import psycopg2
import time

print("Waiting for Postgres to start...")
time.sleep(5)

try:
    conn = psycopg2.connect(
        host="db",
        database="testdb",
        user="postgres",
        password="postgres"
    )
    c = conn.cursor()

    c.execute("DROP TABLE IF EXISTS vector;")

    with open("sample_data.csv", "r") as f:
        reader = csv.reader(f)
        headers = next(reader)
        
        # Create table
        cols = []
        for h in headers:
            if h in ['id', 'tag', 'message']:
                cols.append(f"{h} TEXT")
            else:
                cols.append(f"{h} FLOAT")
        c.execute(f"CREATE TABLE vector ({', '.join(cols)})")
        
        # Insert data
        qs = ','.join(['%s']*len(headers))
        for row in reader:
            c.execute(f"INSERT INTO vector VALUES ({qs})", row)

    conn.commit()
    conn.close()
    print("Created testdb and inserted data from sample_data.csv into vector table")
except Exception as e:
    print(f"Failed to connect and populate db: {e}")
