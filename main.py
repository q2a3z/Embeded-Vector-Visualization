from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List
import pandas as pd
import numpy as np
import io
import uuid
import re
import json
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sqlalchemy import create_engine, text
import urllib.parse

app = FastAPI(title="Embedded Vector Visualization", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory data store for the uploaded session
session_data = []

# Global database connection info for persistence
db_engine_url = None
db_table_name = None

class ProcessRequest(BaseModel):
    algorithm: str # 'pca' or 'tsne'
    dimensions: int # 2 or 3

class DBConnectionRequest(BaseModel):
    db_type: str # 'postgresql', 'mysql', or 'sqlite'
    host: str = ""
    port: str = ""
    user: str = ""
    password: str = ""
    database: str = ""
    query: str

class UpdateTagRequest(BaseModel):
    id: str
    tag: str
    message: str

class UpdateTagsRequest(BaseModel):
    ids: List[str]
    tag: str
    message: str

class RenameTagRequest(BaseModel):
    old_tag: str
    new_tag: str

def parse_vector(val):
    if isinstance(val, str):
        val = val.strip()
        if val.startswith('[') and val.endswith(']'):
            try:
                return json.loads(val)
            except:
                pass
    elif isinstance(val, list):
        return val
    elif isinstance(val, np.ndarray):
        return val.tolist()
    return None

def standardize_dataframe(df):
    for col in ['id', 'tag', 'message']:
        if col not in df.columns:
            if col == 'id':
                df['id'] = [str(uuid.uuid4()) for _ in range(len(df))]
            else:
                df[col] = ''
    
    df['tag'] = df['tag'].fillna('Unknown').astype(str)
    df['message'] = df['message'].fillna('No message').astype(str)
    
    array_col = None
    for col in df.columns:
        if col.lower() in ['embedding', 'vector', 'vec', 'features']:
            sample = df[col].dropna().iloc[0] if len(df[col].dropna()) > 0 else None
            if parse_vector(sample) is not None:
                array_col = col
                break
                
    if array_col:
        df['vector_data'] = df[array_col].apply(parse_vector)
        if array_col != 'vector_data':
            df = df.drop(columns=[array_col])
    else:
        exclude_cols = ['id', 'tag', 'message']
        for c in df.columns:
            if c not in exclude_cols:
                df[c] = pd.to_numeric(df[c], errors='ignore')
        vector_cols = [c for c in df.columns if c not in exclude_cols and pd.api.types.is_numeric_dtype(df[c])]
        
        if vector_cols:
            df['vector_data'] = df[vector_cols].values.tolist()
            df = df.drop(columns=vector_cols)
        else:
            df['vector_data'] = None

    return df

@app.post("/upload")
async def upload_data(file: UploadFile = File(...)):
    global session_data, db_engine_url, db_table_name
    db_engine_url = None
    db_table_name = None
    content = await file.read()
    try:
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(content))
        elif file.filename.endswith('.json'):
            df = pd.read_json(io.BytesIO(content))
        else:
            raise HTTPException(status_code=400, detail="Only CSV or JSON files are allowed.")
            
        df = standardize_dataframe(df)
        session_data = df.to_dict(orient='records')
        return {"status": "success", "count": len(session_data), "message": f"Successfully loaded {len(session_data)} vectors."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/connect_db")
async def connect_db(request: DBConnectionRequest):
    global session_data, db_engine_url, db_table_name
    try:
        # Construct SQLAlchemy database URL
        if request.db_type == 'sqlite':
            # For sqlite, database field acts as the file path
            db_url = f"sqlite:///{request.database}"
        else:
            # PostgreSQL or MySQL
            encoded_pwd = urllib.parse.quote_plus(request.password) if request.password else ""
            driver = "postgresql+psycopg2" if request.db_type == 'postgresql' else "mysql+pymysql"
            # Optional port
            port_str = f":{request.port}" if request.port else ""
            db_url = f"{driver}://{request.user}:{encoded_pwd}@{request.host}{port_str}/{request.database}"
            
        engine = create_engine(db_url)
        
        query = request.query.strip()
        table_name = None
        # If the user just typed a table name instead of a query, format it
        if " " not in query and not query.lower().startswith("select"):
            table_name = query
            query = f"SELECT * FROM {query}"
        else:
            # Try to infer table name from simple SELECT * FROM table
            m = re.match(r"(?i)^\s*select\s+\*\s+from\s+([a-zA-Z0-9_]+)\s*$", query)
            if m:
                table_name = m.group(1)
            
        with engine.connect() as conn:
            df = pd.read_sql(query, conn)
            
        if df.empty:
            raise HTTPException(status_code=400, detail="Query returned zero rows.")
            
        df = standardize_dataframe(df)
        session_data = df.to_dict(orient='records')
        db_engine_url = db_url
        db_table_name = table_name
        return {"status": "success", "count": len(session_data), "message": f"Successfully loaded {len(session_data)} vectors from DB."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database connection error: {str(e)}")

@app.post("/process")
async def process_vectors(request: ProcessRequest):
    global session_data
    if not session_data:
        raise HTTPException(status_code=400, detail="No data uploaded. Please upload a file first.")
        
    df = pd.DataFrame(session_data)
    
    if 'vector_data' not in df.columns or df['vector_data'].isnull().any():
        raise HTTPException(status_code=400, detail="Missing or invalid vector data.")
        
    vector_lengths = df['vector_data'].apply(lambda x: len(x) if isinstance(x, list) else 0)
    unique_lengths = vector_lengths.unique()
    
    if len(unique_lengths) > 1:
        raise HTTPException(status_code=400, detail=f"Inconsistent vector sizes found: {unique_lengths.tolist()}")
    
    if unique_lengths[0] == 0:
        raise HTTPException(status_code=400, detail="Vectors are empty.")
        
    X = np.stack(df['vector_data'].values)
    n_samples = X.shape[0]
    
    dims = request.dimensions
    if dims not in [2, 3]:
        raise HTTPException(status_code=400, detail="Supported dimensions: 2 or 3.")
        
    algo = request.algorithm.lower()
    
    try:
        n_components = min(dims, X.shape[1]) if algo == 'pca' else dims
        if algo == "pca":
            reducer = PCA(n_components=n_components)
        elif algo == "tsne":
            # t-SNE perplexity needs to be smaller than n_samples
            perplexity = min(30.0, max(5.0, n_samples / 3))
            reducer = TSNE(n_components=dims, perplexity=perplexity, random_state=42)
        else:
            raise HTTPException(status_code=400, detail="Algorithm must be 'pca' or 'tsne'.")
            
        reduced = reducer.fit_transform(X)
        
        # If input has fewer features than dimensions requested for PCA
        if n_components < dims:
            # Pad with zeros
            pad = np.zeros((n_samples, dims - n_components))
            reduced = np.hstack((reduced, pad))
            
        results = []
        for i, row in enumerate(session_data):
            results.append({
                "id": row['id'],
                "tag": row['tag'],
                "message": row['message'],
                "coords": reduced[i].tolist()
            })
            
        return {"data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reduction error: {str(e)}")

@app.post("/update_tag")
async def update_tag(request: UpdateTagRequest):
    global session_data, db_engine_url, db_table_name
    for row in session_data:
        if str(row.get('id')) == request.id:
            row['tag'] = request.tag
            row['message'] = request.message
            
            db_warning = None
            if db_engine_url and db_table_name:
                try:
                    engine = create_engine(db_engine_url)
                    with engine.begin() as conn:
                        stmt = text(f"UPDATE {db_table_name} SET tag = :tag WHERE id = :id")
                        conn.execute(stmt, {"tag": request.tag, "id": request.id})
                except Exception as e:
                    print(f"Database update error: {e}")
                    db_warning = str(e)
            
            response = {"status": "success", "id": request.id, "tag": request.tag, "message": request.message}
            if db_warning:
                response["db_warning"] = db_warning
            return response
            
    raise HTTPException(status_code=404, detail="Node ID not found.")

@app.post("/update_tags")
async def update_tags(request: UpdateTagsRequest):
    global session_data, db_engine_url, db_table_name
    updated_count = 0
    id_set = set(request.ids)
    for row in session_data:
        if str(row.get('id')) in id_set:
            row['tag'] = request.tag
            row['message'] = request.message
            updated_count += 1
            
    if updated_count == 0:
        raise HTTPException(status_code=404, detail="No matching Node IDs found.")
        
    db_warning = None
    if db_engine_url and db_table_name and request.ids:
        try:
            engine = create_engine(db_engine_url)
            with engine.begin() as conn:
                stmt = text(f"UPDATE {db_table_name} SET tag = :tag WHERE id = :id")
                conn.execute(stmt, [{"tag": request.tag, "id": i} for i in request.ids])
        except Exception as e:
            print(f"Database update error: {e}")
            db_warning = str(e)
            
    response = {"status": "success", "updated_count": updated_count, "tag": request.tag, "message": request.message}
    if db_warning:
        response["db_warning"] = db_warning
    return response

@app.post("/rename_tag")
async def rename_tag(request: RenameTagRequest):
    global session_data, db_engine_url, db_table_name
    updated_count = 0
    for row in session_data:
        if row.get('tag') == request.old_tag:
            row['tag'] = request.new_tag
            updated_count += 1
            
    if updated_count == 0:
        raise HTTPException(status_code=404, detail="Old tag not found.")
        
    db_warning = None
    if db_engine_url and db_table_name:
        try:
            engine = create_engine(db_engine_url)
            with engine.begin() as conn:
                stmt = text(f"UPDATE {db_table_name} SET tag = :new_tag WHERE tag = :old_tag")
                conn.execute(stmt, {"new_tag": request.new_tag, "old_tag": request.old_tag})
        except Exception as e:
            print(f"Database update error: {e}")
            db_warning = str(e)
            
    response = {"status": "success", "updated_count": updated_count, "old_tag": request.old_tag, "new_tag": request.new_tag}
    if db_warning:
        response["db_warning"] = db_warning
    return response

@app.get("/data")
async def get_data():
    return {"data": session_data}

# Mount static files at the end to not shadow API routes
app.mount("/", StaticFiles(directory="static", html=True), name="static")
