# EmbededVectorVisualization

A web-based tool to interactively explore and visualize high-dimensional embedded vectors using dimensionality reduction algorithms like Principal Component Analysis (PCA) and t-Distributed Stochastic Neighbor Embedding (t-SNE).

## Features

- **Dimensionality Reduction**: Supports reducing dimensions to **2D** and **3D** using PCA and t-SNE algorithms.
- **Data Integration**: Load high-dimensional data via `.csv`/`.json` file uploads, or connect directly to PostgreSQL, MySQL, and SQLite databases.
- **Interactive Visualization**: ECharts-powered front-end with drag-and-drop functionality for smooth user operations.
- **Tag Management**: Directly edit tags and details of specific nodes/clusters. Tag updates can be automatically synchronized back to the connected database.
- **Containerized**: Deploy ready using Docker and Docker Compose (includes a `pgvector` PostgreSQL instance out-of-the-box).

## Tech Stack

- **Backend (Python)**:
  - Framework: [FastAPI](https://fastapi.tiangolo.com/) (uvicorn)
  - Data Processing pipeline powered by `pandas`, `numpy`, `scikit-learn`, and `SQLAlchemy`.
- **Frontend (HTML/JS/CSS)**:
  - Responsive pure HTML/JS vanilla stack.
  - Interactive charts driven by [ECharts](https://echarts.apache.org/) and `echarts-gl`.
- **Deployment**:
  - `Docker` + `docker-compose` setup out-of-the-box (includes a `pgvector` PostgreSQL database).

## Getting Started

### Prerequisites

Ensure you have [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed on your machine.

### Installation & Run via Docker Compose

1. Clone this repository (if not already local).
2. Start the service with `docker-compose`:
    ```bash
    docker-compose up -d --build
    ```
3. The server should now be running. You can access the application through your browser at:
    ```
    http://localhost:8000
    ```

### Running Locally (Without Docker)

1. Create a virtual environment and step into it:
    ```bash
    python3 -m venv venv
    source venv/bin/activate
    ```
2. Install Python dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3. Start the FastAPI development server:
    ```bash
    uvicorn main:app --host 0.0.0.0 --port 8000
    ```
4. Find the web interface at `http://localhost:8000`.

## How to Use

1. **Upload Data or Connect DB:** Drag & drop a `.csv` or `.json` file containing vectors into the designated drop zone. Alternatively, use the explicit "Connect to Database" feature to query data directly from PostgreSQL, MySQL, or SQLite. Note that the data structure needs numeric columns for modeling along with optional identifying columns (like `id`, `tag`, `message`).
   
  <img width="1192" height="720" alt="import file" src="https://github.com/user-attachments/assets/ea50ab69-a698-4dee-9dc2-64db6dba5b20" />
  <img width="1190" height="720" alt="Connet with DB" src="https://github.com/user-attachments/assets/5be73c8d-0a83-4bad-9f4a-102583e0987f" />

3. **Process Vectors:** Select the specific algorithm (`PCA` or `t-SNE`) and target dimensions (`2D` or `3D`) using the sidebar and hit "Process Vectors".
   
  <img width="339" height="568" alt="Process data by type" src="https://github.com/user-attachments/assets/11681c57-e970-4cbc-ac35-4fe928c7e9cb" />

5. **Explore and Tag:** Explore data clusters through the scatterplot visualization and assign color-coded tags and semantic remarks using the points' specific properties. If a database is connected, tagging updates will reflect directly in the database.
   
  <img width="347" height="440" alt="change tag&#39;s color" src="https://github.com/user-attachments/assets/b60eef68-25cb-46a2-9365-5eeb6cd2b3b6" />
  <img width="88" height="162" alt="tools" src="https://github.com/user-attachments/assets/53a9a712-72f3-44a8-b1fd-3d5ba55139cb" />
  <img width="1192" height="718" alt="tools change the tag" src="https://github.com/user-attachments/assets/153bf4d5-bba1-4c6e-a482-70506733ebfe" />
  <img width="847" height="695" alt="can also on-off the tag on the top-right" src="https://github.com/user-attachments/assets/39691282-2e36-4da7-a61e-42cf8a93b904" />

## Application Architecture Framework
The backend consumes incoming datasets, appends missing structural columns (`id`, `tag`, `message`) when necessary, limits reduction models (e.g. t-SNE perplexity calibration), formats coordinate data arrays based on dimensionality targets, and supplies normalized responses for visualization plotting schemas. All interactive states process locally and reflect the dynamic tags dynamically rendering color associations mapped by ECharts configurations.
