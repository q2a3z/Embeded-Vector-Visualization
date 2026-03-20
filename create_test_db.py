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

    c.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    c.execute("DROP TABLE IF EXISTS vectors;")

    with open("sample_data.csv", "r") as f:
        reader = csv.reader(f)
        headers = next(reader)
        
        id_idx = headers.index('id') if 'id' in headers else -1
        tag_idx = headers.index('tag') if 'tag' in headers else -1
        msg_idx = headers.index('message') if 'message' in headers else -1
        vec_indices = [i for i, h in enumerate(headers) if h not in ['id', 'tag', 'message']]
        dim = len(vec_indices)
        
        # Create table
        c.execute(f"CREATE TABLE vectors (id TEXT, tag TEXT, message TEXT, embedding vector({dim}))")
        
        # Insert data
        for row in reader:
            id_val = row[id_idx] if id_idx != -1 else ""
            tag_val = row[tag_idx] if tag_idx != -1 else ""
            message_val = row[msg_idx] if msg_idx != -1 else ""
            vec_vals = [row[i] for i in vec_indices]
            vec_str = "[" + ",".join(vec_vals) + "]"
            
            c.execute("INSERT INTO vectors (id, tag, message, embedding) VALUES (%s, %s, %s, %s)", 
                      (id_val, tag_val, message_val, vec_str))

    conn.commit()
    conn.close()
    print("Created testdb and inserted data from sample_data.csv into vectors table")
except Exception as e:
    print(f"Failed to connect and populate db: {e}")
