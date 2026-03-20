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

    const dbType = document.getElementById('db-type');
    const dbCredentialsWrapper = document.getElementById('db-credentials-wrapper');
    const dbHost = document.getElementById('db-host');
    const dbPort = document.getElementById('db-port');
    const dbUser = document.getElementById('db-user');
    const dbPass = document.getElementById('db-pass');
    const dbName = document.getElementById('db-name');
    const dbQuery = document.getElementById('db-query');
    const connectDbBtn = document.getElementById('connect-db-btn');
    const dbStatus = document.getElementById('db-status');

    const editPanel = document.getElementById('edit-panel');
    const editId = document.getElementById('edit-id');
    const editTag = document.getElementById('edit-tag');
    const editMessage = document.getElementById('edit-message');
    const saveBtn = document.getElementById('save-btn');

    let currentPlotData = [];
    let currentDimensions = 2;
    let chartInstance = null;

    const tagColorsPanel = document.getElementById('tag-colors-panel');
    const tagColorsList = document.getElementById('tag-colors-list');
    let tagColorMap = {};
    const defaultColors = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc'];
    let colorIndex = 0;

    window.addEventListener('resize', () => {
        if (chartInstance) chartInstance.resize();
    });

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
        if (files.length) handleFile(files[0]);
    });

    fileInput.addEventListener('change', function () {
        if (this.files.length) handleFile(this.files[0]);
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
                showToast('File uploaded successfully!', 'success');
                processBtn.disabled = false;
                // Clear previous plot if any
                if (chartInstance) {
                    chartInstance.dispose();
                    chartInstance = null;
                }
                plotContainer.innerHTML = '';
                editPanel.style.display = 'none';
                tagColorsPanel.style.display = 'none';
                tagColorMap = {};
                colorIndex = 0;
            } else {
                setStatus(uploadStatus, data.detail || 'Upload failed', true);
                showToast(`Upload failed: ${data.detail || 'Unknown error'}`, 'error');
            }
        } catch (e) {
            setStatus(uploadStatus, 'Network error', true);
            showToast('Network error during upload', 'error');
        }
    }

    dbType.addEventListener('change', () => {
        if (dbType.value === 'sqlite') {
            dbCredentialsWrapper.style.display = 'none';
        } else {
            dbCredentialsWrapper.style.display = 'flex';
        }
    });

    connectDbBtn.addEventListener('click', async () => {
        const payload = {
            db_type: dbType.value,
            host: dbHost.value,
            port: dbPort.value,
            user: dbUser.value,
            password: dbPass.value,
            database: dbName.value,
            query: dbQuery.value
        };

        // Reset old errors
        const allFields = [dbType, dbHost, dbPort, dbUser, dbPass, dbName, dbQuery];
        allFields.forEach(el => el.classList.remove('error-field'));

        let hasError = false;

        // Frontend validation
        if (payload.db_type === 'sqlite') {
            if (!payload.database) { dbName.classList.add('error-field'); hasError = true; }
        } else {
            if (!payload.host) { dbHost.classList.add('error-field'); hasError = true; }
            if (!payload.user) { dbUser.classList.add('error-field'); hasError = true; }
            if (!payload.database) { dbName.classList.add('error-field'); hasError = true; }
        }
        
        if (!payload.query) { dbQuery.classList.add('error-field'); hasError = true; }

        // Remove error field when user types something
        allFields.forEach(el => {
            const removeFunc = () => { el.classList.remove('error-field'); el.removeEventListener('input', removeFunc); };
            el.addEventListener('input', removeFunc);
        });

        if (hasError) {
            setStatus(dbStatus, 'Please fill in required fields.', true);
            showToast('Please fill in required fields.', 'error');
            return;
        }

        setStatus(dbStatus, 'Connecting & fetching...');
        const originalBtnText = connectDbBtn.textContent;
        connectDbBtn.textContent = 'Connecting...';
        connectDbBtn.disabled = true;

        try {
            const res = await fetch('/connect_db', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (res.ok) {
                setStatus(dbStatus, data.message);
                showToast('Database Connected Successfully!', 'success');
                connectDbBtn.textContent = 'Connected!';
                connectDbBtn.classList.add('success');
                setTimeout(() => {
                    connectDbBtn.textContent = originalBtnText;
                    connectDbBtn.classList.remove('success');
                }, 2000);
                
                processBtn.disabled = false;
                if (chartInstance) {
                    chartInstance.dispose();
                    chartInstance = null;
                }
                plotContainer.innerHTML = '';
                editPanel.style.display = 'none';
                tagColorsPanel.style.display = 'none';
                tagColorMap = {};
                colorIndex = 0;
            } else {
                const errText = (data.detail || 'Connection failed').toLowerCase();
                setStatus(dbStatus, data.detail || 'Connection failed', true);
                showToast(`Connection failed: ${data.detail || 'Unknown Error'}`, 'error');
                
                connectDbBtn.textContent = originalBtnText;
                connectDbBtn.classList.add('error-btn');
                setTimeout(() => connectDbBtn.classList.remove('error-btn'), 2000);

                // Backend error heuristics to highlight specific fields
                if (errText.includes('password') || errText.includes('authentication') || errText.includes('access denied')) {
                    dbPass.classList.add('error-field');
                    dbUser.classList.add('error-field');
                } else if (errText.includes('host') || errText.includes('port') || errText.includes('connection refused') || errText.includes('timeout')) {
                    dbHost.classList.add('error-field');
                    dbPort.classList.add('error-field');
                } else if (errText.includes('database') && (errText.includes('exist') || errText.includes('unknown'))) {
                    dbName.classList.add('error-field');
                } else if (errText.includes('relation') || errText.includes('table') || errText.includes('syntax') || errText.includes('sql')) {
                    dbQuery.classList.add('error-field');
                }
            }
        } catch (e) {
            console.error("Connection try failed:", e);
            setStatus(dbStatus, e.message || 'Network error', true);
            showToast(`Connection error: ${e.message || 'Check console'}`, 'error');
            
            connectDbBtn.textContent = originalBtnText;
            connectDbBtn.classList.add('error-btn');
            setTimeout(() => connectDbBtn.classList.remove('error-btn'), 2000);
        } finally {
            connectDbBtn.disabled = false;
        }
    });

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

        if (chartInstance) {
            chartInstance.dispose();
        }
        chartInstance = echarts.init(plotContainer);

        // Group data by tags
        const tracesMap = {};

        currentPlotData.forEach((point, i) => {
            const t = point.tag || 'Unknown';
            if (!tagColorMap[t]) {
                tagColorMap[t] = defaultColors[colorIndex % defaultColors.length];
                colorIndex++;
            }
            if (!tracesMap[t]) {
                tracesMap[t] = {
                    name: t,
                    type: currentDimensions === 3 ? 'scatter3D' : 'scatter',
                    symbolSize: currentDimensions === 3 ? 6 : 8,
                    itemStyle: { opacity: 0.8, color: tagColorMap[t] },
                    data: []
                };
            }

            const dataItem = {
                value: [point.coords[0], point.coords[1]],
                customData: { id: point.id, msg: point.message, tag: t }
            };

            if (currentDimensions === 3) {
                dataItem.value.push(point.coords[2]);
            }

            tracesMap[t].data.push(dataItem);
        });

        const series = Object.values(tracesMap);

        const option = {
            backgroundColor: 'transparent',
            textStyle: { fontFamily: "'Inter', sans-serif" },
            legend: {
                textStyle: { color: '#e2e8f0' },
                top: 20,
                right: 20,
                orient: 'vertical',
                backgroundColor: 'rgba(15,17,21,0.5)',
                padding: 10,
                borderRadius: 4,
                type: 'scroll'
            },
            tooltip: {
                trigger: 'item',
                backgroundColor: 'rgba(15,17,21,0.9)',
                borderColor: '#334155',
                textStyle: { color: '#e2e8f0' },
                formatter: function (params) {
                    const cd = params.data.customData;
                    if (!cd) return '';
                    return `ID: ${cd.id}<br>Tag: ${cd.tag}<br>Msg: ${cd.msg}`;
                }
            },
            series: series
        };

        if (currentDimensions === 3) {
            option.grid3D = {
                viewControl: { projection: 'perspective' },
                environment: 'auto',
                axisLine: { lineStyle: { color: '#334155' } },
                axisLabel: { textStyle: { color: '#e2e8f0' } },
                axisPointer: { lineStyle: { color: '#6366f1' } }
            };
            option.xAxis3D = { name: 'X', splitLine: { lineStyle: { color: '#334155' } } };
            option.yAxis3D = { name: 'Y', splitLine: { lineStyle: { color: '#334155' } } };
            option.zAxis3D = { name: 'Z', splitLine: { lineStyle: { color: '#334155' } } };
        } else {
            option.grid = {
                left: 40, right: 120, bottom: 40, top: 40,
                containLabel: true
            };
            option.toolbox = {
                itemSize: 24,
                right: 20,
                bottom: 40,
                orient: 'vertical',
                feature: {
                    brush: {
                        type: ['rect', 'polygon', 'clear']
                    }
                }
            };
            option.brush = {};
            option.xAxis = {
                type: 'value',
                splitLine: { lineStyle: { color: '#334155' } },
                axisLine: { lineStyle: { color: '#6366f1' } },
                axisLabel: { color: '#e2e8f0' }
            };
            option.yAxis = {
                type: 'value',
                splitLine: { lineStyle: { color: '#334155' } },
                axisLine: { lineStyle: { color: '#6366f1' } },
                axisLabel: { color: '#e2e8f0' }
            };
        }

        chartInstance.setOption(option);

        // Setup click handler
        chartInstance.on('click', (params) => {
            if (params.data && params.data.customData) {
                const cd = params.data.customData;

                editId.dataset.selectedIds = JSON.stringify([cd.id]);
                editId.value = cd.id;
                editTag.value = cd.tag;
                editMessage.value = cd.msg;

                editPanel.style.display = 'flex';
                saveBtn.textContent = 'Save Changes';
                saveBtn.disabled = false;
            }
        });

        // Close edit panel when clicking on an empty area
        chartInstance.getZr().on('click', (event) => {
            // If there's no target, we clicked on empty space
            if (!event.target) {
                editPanel.style.display = 'none';
                editId.dataset.selectedIds = "";
            }
        });

        const tags = Object.keys(tracesMap);
        if (tags.length > 0) {
            tagColorsList.innerHTML = '';
            tags.forEach(tag => {
                const row = document.createElement('div');
                row.className = 'tag-color-row';
                row.innerHTML = `
                    <input type="color" class="tag-color-picker" value="${tagColorMap[tag]}" data-tag="${tag}">
                    <input type="text" class="text-input tag-name-input" value="${tag}" style="flex: 1; min-width: 0; padding: 6px; font-size: 13px;">
                    <button class="btn-primary rename-btn" data-tag="${tag}" style="padding: 6px 10px; font-size: 12px; height: 32px; flex-shrink: 0;">Rename</button>
                `;
                tagColorsList.appendChild(row);
            });
            tagColorsPanel.style.display = 'flex';
            tagColorsPanel.style.flexDirection = 'column'; // Ensure proper layout for control-group

            const colorInputs = tagColorsList.querySelectorAll('.tag-color-picker');
            colorInputs.forEach(input => {
                input.addEventListener('input', (e) => {
                    const changedTag = e.target.getAttribute('data-tag');
                    const newColor = e.target.value;
                    tagColorMap[changedTag] = newColor;

                    const option = chartInstance.getOption();
                    const seriesIndex = option.series.findIndex(s => s.name === changedTag);
                    if (seriesIndex !== -1) {
                        option.series[seriesIndex].itemStyle.color = newColor;
                        chartInstance.setOption(option);
                    }
                });
            });

            const renameBtns = tagColorsList.querySelectorAll('.rename-btn');
            renameBtns.forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const oldTag = e.target.getAttribute('data-tag');
                    const row = e.target.closest('.tag-color-row');
                    const newTag = row.querySelector('.tag-name-input').value.trim();
                    
                    if (!newTag || newTag === oldTag) return;
                    
                    btn.disabled = true;
                    btn.textContent = '...';
                    
                    try {
                        const res = await fetch('/rename_tag', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ old_tag: oldTag, new_tag: newTag })
                        });
                        
                        if (res.ok) {
                            // Update local point data tags
                            currentPlotData.forEach(p => {
                                if (p.tag === oldTag) p.tag = newTag;
                            });
                            
                            // Propagate colors so the new tag color matches the old
                            if (!tagColorMap[newTag]) {
                                tagColorMap[newTag] = tagColorMap[oldTag];
                            }
                            delete tagColorMap[oldTag]; // cleanup old
                            
                            // Re-render plot and sidebar
                            renderPlot();
                        } else {
                            const data = await res.json();
                            alert('Failed to rename: ' + (data.detail || 'Unknown error'));
                            btn.disabled = false;
                            btn.textContent = 'Rename';
                        }
                    } catch (err) {
                        alert('Network error while renaming');
                        btn.disabled = false;
                        btn.textContent = 'Rename';
                    }
                });
            });
        } else {
            tagColorsPanel.style.display = 'none';
        }

        // Setup brush handler for range selection
        chartInstance.on('brushSelected', (params) => {
            const brushComponent = params.batch[0];
            let selectedIds = [];
            
            if (brushComponent.selected) {
                for (let i = 0; i < brushComponent.selected.length; i++) {
                    const dataIndices = brushComponent.selected[i].dataIndex;
                    const seriesIndex = brushComponent.selected[i].seriesIndex;
                    const seriesData = option.series[seriesIndex].data;
                    
                    dataIndices.forEach(dataIndex => {
                        const item = seriesData[dataIndex];
                        if (item && item.customData) {
                            selectedIds.push(item.customData.id);
                        }
                    });
                }
            }
            
            if (selectedIds.length > 0) {
                editId.dataset.selectedIds = JSON.stringify(selectedIds);
                if (selectedIds.length === 1) {
                    const id = selectedIds[0];
                    const pt = currentPlotData.find(p => p.id === id);
                    editId.value = id;
                    editTag.value = pt ? pt.tag : '';
                    editMessage.value = pt ? pt.message : '';
                } else {
                    editId.value = `${selectedIds.length} Points Selected`;
                    editTag.value = '';
                    editMessage.value = '';
                }
                
                editPanel.style.display = 'flex';
                saveBtn.textContent = `Save Changes (${selectedIds.length})`;
                saveBtn.disabled = false;
            } else {
                editId.dataset.selectedIds = "";
                // Do not hide the panel so the user can easily re-select or adjust clear action if needed, or maybe leave it hidden
            }
        });
    }

    saveBtn.addEventListener('click', async () => {
        const updatedTag = editTag.value;
        const updatedMsg = editMessage.value;

        let selectedIds = [];
        if (editId.dataset.selectedIds) {
            try {
                selectedIds = JSON.parse(editId.dataset.selectedIds);
            } catch(e) {}
        } 
        
        if (selectedIds.length === 0 && editId.value && !editId.value.includes('Selected')) {
            selectedIds = [editId.value];
        }

        if (selectedIds.length === 0) {
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            const isMultiple = selectedIds.length > 1;
            const endpoint = isMultiple ? '/update_tags' : '/update_tag';
            const bodyData = isMultiple 
                ? { ids: selectedIds, tag: updatedTag, message: updatedMsg }
                : { id: selectedIds[0], tag: updatedTag, message: updatedMsg };

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyData)
            });
            const data = await res.json();

            if (res.ok) {
                saveBtn.textContent = 'Saved!';
                setTimeout(() => { 
                    saveBtn.textContent = isMultiple ? `Save Changes (${selectedIds.length})` : 'Save Changes'; 
                    saveBtn.disabled = false; 
                    editPanel.style.display = 'none';
                }, 1000);

                // Update local data
                selectedIds.forEach(id => {
                    const pt = currentPlotData.find(p => p.id === id);
                    if (pt) {
                        pt.tag = updatedTag;
                        pt.message = updatedMsg;
                    }
                });
                
                // Re-render plot to show changes
                renderPlot();
            } else {
                alert('Failed to save: ' + (data.detail || 'Unknown error'));
                saveBtn.disabled = false;
                saveBtn.textContent = isMultiple ? `Save Changes (${selectedIds.length})` : 'Save Changes';
            }
        } catch (e) {
            alert('Network error while saving.');
            saveBtn.disabled = false;
            saveBtn.textContent = isMultiple ? `Save Changes (${selectedIds.length})` : 'Save Changes';
        }
    });

    function setStatus(el, msg, isError = false) {
        el.textContent = msg;
        if (isError) el.classList.add('error');
        else el.classList.remove('error');
    }

    function showToast(message, type = 'success') {
        let toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        toastContainer.appendChild(toast);

        // trigger animation
        setTimeout(() => toast.classList.add('show'), 10);

        // remove after 4s
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 4000);
    }
});
