document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const uploadStatus = document.getElementById('upload-status');
    const processBtn = document.getElementById('process-btn');
    const processStatus = document.getElementById('process-status');
    const algoSelect = document.getElementById('algo-select');
    const dimSelect = document.getElementById('dim-select');
    const loadingOverlay = document.getElementById('loading-overlay');
    const plotContainer = document.getElementById('plot-container');
    
    const editPanel = document.getElementById('edit-panel');
    const editId = document.getElementById('edit-id');
    const editTag = document.getElementById('edit-tag');
    const editMessage = document.getElementById('edit-message');
    const saveBtn = document.getElementById('save-btn');

    let currentPlotData = [];
    let currentDimensions = 2;

    // Drag and Drop logic
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if(files.length) handleFile(files[0]);
    });

    fileInput.addEventListener('change', function() {
        if(this.files.length) handleFile(this.files[0]);
    });

    async function handleFile(file) {
        if (!file.name.endsWith('.csv') && !file.name.endsWith('.json')) {
            setStatus(uploadStatus, 'Only CSV or JSON files allowed', true);
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        
        setStatus(uploadStatus, 'Uploading...');
        
        try {
            const res = await fetch('/upload', { method: 'POST', body: formData });
            const data = await res.json();
            
            if (res.ok) {
                setStatus(uploadStatus, data.message);
                processBtn.disabled = false;
                // Clear previous plot if any
                Plotly.purge(plotContainer);
                editPanel.style.display = 'none';
            } else {
                setStatus(uploadStatus, data.detail || 'Upload failed', true);
            }
        } catch (e) {
            setStatus(uploadStatus, 'Network error', true);
        }
    }

    processBtn.addEventListener('click', async () => {
        const algo = algoSelect.value;
        const dims = parseInt(dimSelect.value, 10);
        
        loadingOverlay.style.display = 'flex';
        setStatus(processStatus, 'Processing...');
        editPanel.style.display = 'none';
        
        try {
            const res = await fetch('/process', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ algorithm: algo, dimensions: dims })
            });
            const data = await res.json();
            
            if (res.ok) {
                setStatus(processStatus, 'Rendering plot...');
                currentPlotData = data.data;
                currentDimensions = dims;
                renderPlot();
                setStatus(processStatus, '');
            } else {
                setStatus(processStatus, data.detail || 'Processing failed', true);
            }
        } catch (e) {
            setStatus(processStatus, 'Network error', true);
        } finally {
            loadingOverlay.style.display = 'none';
        }
    });

    function renderPlot() {
        if (!currentPlotData || currentPlotData.length === 0) return;

        // Group data by tags
        const tracesMap = {};
        
        currentPlotData.forEach((point, i) => {
            const t = point.tag || 'Unknown';
            if (!tracesMap[t]) {
                tracesMap[t] = {
                    x: [], y: [], z: [],
                    text: [], customdata: [],
                    mode: 'markers',
                    type: currentDimensions === 3 ? 'scatter3d' : 'scattergl',
                    name: t,
                    marker: { size: currentDimensions === 3 ? 5 : 8, opacity: 0.8 }
                };
            }
            
            tracesMap[t].x.push(point.coords[0]);
            tracesMap[t].y.push(point.coords[1]);
            if(currentDimensions === 3) tracesMap[t].z.push(point.coords[2]);
            
            tracesMap[t].text.push(`ID: ${point.id}<br>Tag: ${t}<br>Msg: ${point.message}`);
            // Store original point properties in customdata
            tracesMap[t].customdata.push({ id: point.id, msg: point.message });
        });

        const traces = Object.values(tracesMap);

        const layout = {
            plot_bgcolor: 'rgba(0,0,0,0)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { color: '#e2e8f0', family: "'Inter', sans-serif" },
            margin: { t: 40, l: 40, r: 40, b: 40 },
            hovermode: 'closest',
            showlegend: true,
            legend: { x: 1, y: 1, font: { color: '#e2e8f0' }, bgcolor: 'rgba(15,17,21,0.5)' },
            scene: {
                xaxis: { backgroundcolor: "rgba(0,0,0,0)", gridcolor: "#334155", zerolinecolor: "#334155" },
                yaxis: { backgroundcolor: "rgba(0,0,0,0)", gridcolor: "#334155", zerolinecolor: "#334155" },
                zaxis: { backgroundcolor: "rgba(0,0,0,0)", gridcolor: "#334155", zerolinecolor: "#334155" }
            },
            xaxis: { gridcolor: "#334155", zerolinecolor: "#6366f1", zerolinewidth: 2 },
            yaxis: { gridcolor: "#334155", zerolinecolor: "#6366f1", zerolinewidth: 2 }
        };

        const config = { responsive: true, displayModeBar: true };

        Plotly.newPlot(plotContainer, traces, layout, config);

        // Setup click handler
        plotContainer.on('plotly_click', (data) => {
            if (data.points.length > 0) {
                const pt = data.points[0];
                const cd = pt.customdata;
                const traceName = pt.data.name; // Tag
                
                editId.value = cd.id;
                editTag.value = traceName;
                editMessage.value = cd.msg;
                
                editPanel.style.display = 'flex';
                saveBtn.textContent = 'Save Changes';
                saveBtn.disabled = false;
            }
        });
    }

    saveBtn.addEventListener('click', async () => {
        const updatedId = editId.value;
        const updatedTag = editTag.value;
        const updatedMsg = editMessage.value;
        
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        
        try {
            const res = await fetch('/update_tag', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: updatedId, tag: updatedTag, message: updatedMsg })
            });
            const data = await res.json();
            
            if (res.ok) {
                saveBtn.textContent = 'Saved!';
                setTimeout(() => { saveBtn.textContent = 'Save Changes'; saveBtn.disabled = false; }, 2000);
                
                // Update local data
                const pt = currentPlotData.find(p => p.id === updatedId);
                if (pt) {
                    pt.tag = updatedTag;
                    pt.message = updatedMsg;
                    // Re-render plot to show changes
                    renderPlot();
                }
            } else {
                alert('Failed to save: ' + (data.detail || 'Unknown error'));
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save Changes';
            }
        } catch (e) {
            alert('Network error while saving.');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Changes';
        }
    });

    function setStatus(el, msg, isError = false) {
        el.textContent = msg;
        if(isError) el.classList.add('error');
        else el.classList.remove('error');
    }
});
