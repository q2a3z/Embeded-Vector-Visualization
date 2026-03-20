# EmbededVectorVisualization

A web-based tool to interactively explore and visualize high-dimensional embedded vectors using dimensionality reduction algorithms like Principal Component Analysis (PCA) and t-Distributed Stochastic Neighbor Embedding (t-SNE).

## Features

- **Dimensionality Reduction**: Supports reducing dimensions to **2D** and **3D** using PCA and t-SNE algorithms.
- **Data Formats**: Easily load high-dimensional data via `.csv` or `.json` file formats.
- **Interactive Visualization**: ECharts-powered front-end with drag-and-drop functionality for smooth user operations.
- **Tag Management**: Directly edit tags and details of specific nodes/clusters in the visualization workspace.
- **Containerized**: Deployed ready using Docker and Docker Compose.

## Tech Stack

- **Backend (Python)**:
  - Framework: [FastAPI](https://fastapi.tiangolo.com/) (uvicorn)
  - Data Processing pipeline powered by `pandas`, `numpy`, and `scikit-learn`.
- **Frontend (HTML/JS/CSS)**:
  - Responsive pure HTML/JS vanilla stack.
  - Interactive charts driven by [ECharts](https://echarts.apache.org/) and `echarts-gl`.
- **Deployment**:
  - `Docker` + `docker-compose` setup out-of-the-box.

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

1. **Upload Data:** Drag & drop a `.csv` or `.json` file containing vectors into the designated drop zone. Note that the data structure needs numeric columns for modeling along with optional identifying columns.
2. **Process Vectors:** Select the specific algorithm (`PCA` or `t-SNE`) and target dimensions (`2D` or `3D`) using the sidebar and hit "Process Vectors".
3. **Explore and Tag:** Explore data clusters through the scatterplot visualization and assign color-coded tags and semantic remarks using the points' specific properties.

## Application Architecture Framework
The backend consumes incoming datasets, appends missing structural columns (`id`, `tag`, `message`) when necessary, limits reduction models (e.g. t-SNE perplexity calibration), formats coordinate data arrays based on dimensionality targets, and supplies normalized responses for visualization plotting schemas. All interactive states process locally and reflect the dynamic tags dynamically rendering color associations mapped by ECharts configurations.
