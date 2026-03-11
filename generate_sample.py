import uuid
import random

with open("sample_data.csv", "w") as f:
    f.write("id,tag,message,v1,v2,v3,v4,v5,v6,v7,v8,v9,v10\n")
    for i in range(150):
        c = i % 3
        cluster_offset = c * 5
        vec = [str(random.gauss(cluster_offset if j < 3 else 0, 1)) for j in range(10)]
        f.write(f"{uuid.uuid4()},Cluster {c},Item number {i},{','.join(vec)}\n")
print("sample_data.csv generated")
