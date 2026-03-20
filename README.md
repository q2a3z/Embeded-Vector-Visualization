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

   ![import file](import%20file.png)
   ![Connect with DB](Connet%20with%20DB.png)

2. **Process Vectors:** Select the specific algorithm (`PCA` or `t-SNE`) and target dimensions (`2D` or `3D`) using the sidebar and hit "Process Vectors".

   ![Process data by type](Process%20data%20by%20type.png)

3. **Explore and Tag:** Explore data clusters through the scatterplot visualization and assign color-coded tags and semantic remarks using the points' specific properties. If a database is connected, tagging updates will reflect directly in the database.

   ![tools](tools.png)
   ![tools change the tag](tools%20change%20the%20tag.png)
   ![change tag's color](change%20tag's%20color.png)
   ![can also on-off the tag on the top-right..](can%20also%20on-off%20the%20tag%20on%20the%20top-right..png)

## Application Architecture Framework
The backend consumes incoming datasets, appends missing structural columns (`id`, `tag`, `message`) when necessary, limits reduction models (e.g. t-SNE perplexity calibration), formats coordinate data arrays based on dimensionality targets, and supplies normalized responses for visualization plotting schemas. All interactive states process locally and reflect the dynamic tags dynamically rendering color associations mapped by ECharts configurations.
