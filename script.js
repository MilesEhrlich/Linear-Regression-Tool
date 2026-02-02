// Global chart instance
let chart = null;
let canvasPoints = [];
let pointCounter = 0;

// Initialize tabs
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initManualInput();
    initFileUpload();
    initInteractiveCanvas();
    // Add initial points
    addPointRow();
    addPointRow();
});

// Tab functionality
function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');
            
            // Remove active class from all tabs
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked tab
            button.classList.add('active');
            document.getElementById(`${targetTab}-tab`).classList.add('active');
            
            // If switching to interactive tab, calculate if points exist
            if (targetTab === 'interactive' && canvasPoints.length > 0) {
                calculateAndDisplay(canvasPoints);
            }
        });
    });
}

// Manual input functionality
function initManualInput() {
    const pointsContainer = document.getElementById('points-container');
    const addPointBtn = document.getElementById('add-point-btn');
    const calculateBtn = document.getElementById('calculate-btn');
    
    addPointBtn.addEventListener('click', () => {
        addPointRow();
    });
    
    calculateBtn.addEventListener('click', () => {
        const data = getDataFromInputs();
        
        if (data.length < 2) {
            alert('Please enter at least 2 data points with valid x and y values.');
            return;
        }
        
        calculateAndDisplay(data);
    });
}

// Add a new point row
function addPointRow() {
    const pointsContainer = document.getElementById('points-container');
    pointCounter++;
    
    const pointRow = document.createElement('div');
    pointRow.className = 'point-row';
    pointRow.dataset.pointId = pointCounter;
    
    pointRow.innerHTML = `
        <div class="point-number">${pointCounter}</div>
        <div class="point-input-group">
            <label for="x-${pointCounter}">X Value</label>
            <input type="number" id="x-${pointCounter}" class="point-x" placeholder="0.0" step="any">
        </div>
        <div class="point-input-group">
            <label for="y-${pointCounter}">Y Value</label>
            <input type="number" id="y-${pointCounter}" class="point-y" placeholder="0.0" step="any">
        </div>
        <div class="point-input-group">
            <label for="xerr-${pointCounter}">X Error</label>
            <input type="number" id="xerr-${pointCounter}" class="point-xerr" placeholder="0.0" step="any" min="0">
        </div>
        <div class="point-input-group">
            <label for="yerr-${pointCounter}">Y Error</label>
            <input type="number" id="yerr-${pointCounter}" class="point-yerr" placeholder="0.0" step="any" min="0">
        </div>
        <button type="button" class="delete-btn" onclick="removePointRow(${pointCounter})">Remove</button>
    `;
    
    pointsContainer.appendChild(pointRow);
    updatePointNumbers();
}

// Remove a point row (global function for onclick handler)
window.removePointRow = function(pointId) {
    const pointRow = document.querySelector(`.point-row[data-point-id="${pointId}"]`);
    if (pointRow) {
        pointRow.remove();
        updatePointNumbers();
    }
}

// Update point numbers after deletion
function updatePointNumbers() {
    const pointRows = document.querySelectorAll('.point-row');
    pointRows.forEach((row, index) => {
        const numberElement = row.querySelector('.point-number');
        if (numberElement) {
            numberElement.textContent = index + 1;
        }
    });
    
    // Show empty state if no points
    const pointsContainer = document.getElementById('points-container');
    if (pointRows.length === 0) {
        if (!pointsContainer.querySelector('.empty-state')) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'Click "Add Point" to add data points';
            pointsContainer.appendChild(emptyState);
        }
    } else {
        const emptyState = pointsContainer.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }
    }
}

// Get data from input fields
function getDataFromInputs() {
    const pointRows = document.querySelectorAll('.point-row');
    const data = [];
    
    pointRows.forEach(row => {
        const xInput = row.querySelector('.point-x');
        const yInput = row.querySelector('.point-y');
        const xErrInput = row.querySelector('.point-xerr');
        const yErrInput = row.querySelector('.point-yerr');
        
        const x = parseFloat(xInput.value);
        const y = parseFloat(yInput.value);
        
        // Only add if both x and y are valid numbers
        if (!isNaN(x) && !isNaN(y)) {
            const point = { x, y };
            
            const xError = parseFloat(xErrInput.value);
            const yError = parseFloat(yErrInput.value);
            
            if (!isNaN(xError) && xError >= 0) {
                point.xError = xError;
            }
            
            if (!isNaN(yError) && yError >= 0) {
                point.yError = yError;
            }
            
            data.push(point);
        }
    });
    
    return data;
}

// File upload functionality
function initFileUpload() {
    const fileInput = document.getElementById('file-input');
    const fileInfo = document.getElementById('file-info');
    
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target.result;
            const data = parseDataInput(content);
            
            if (data.length < 2) {
                alert('File must contain at least 2 data points.');
                return;
            }
            
            fileInfo.textContent = `Loaded ${data.length} data points from ${file.name}`;
            fileInfo.classList.add('show');
            
            calculateAndDisplay(data);
        };
        reader.readAsText(file);
    });
}

// Interactive canvas functionality
function initInteractiveCanvas() {
    const canvas = document.getElementById('interactive-canvas');
    const ctx = canvas.getContext('2d');
    canvasPoints = [];
    
    // Set canvas size
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        redrawCanvas();
    }
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Add point on click
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Convert to data coordinates (assuming 0-10 range)
        const dataX = (x / rect.width) * 10;
        const dataY = 10 - (y / rect.height) * 10; // Flip Y axis
        
        canvasPoints.push({ x: dataX, y: dataY });
        redrawCanvas();
        
        // Auto-calculate if enough points
        if (canvasPoints.length >= 2) {
            calculateAndDisplay(canvasPoints);
        }
    });
    
    document.getElementById('clear-canvas-btn').addEventListener('click', () => {
        canvasPoints = [];
        redrawCanvas();
        document.getElementById('results-section').style.display = 'none';
    });
    
    document.getElementById('calculate-canvas-btn').addEventListener('click', () => {
        if (canvasPoints.length < 2) {
            alert('Please add at least 2 data points by clicking on the canvas.');
            return;
        }
        calculateAndDisplay(canvasPoints);
    });
    
    function redrawCanvas() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 10; i++) {
            const x = (i / 10) * canvas.width;
            const y = (i / 10) * canvas.height;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }
        
        // Draw axes
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        ctx.lineTo(canvas.width, canvas.height);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, canvas.height);
        ctx.stroke();
        
        // Draw points
        ctx.fillStyle = '#667eea';
        canvasPoints.forEach(point => {
            const x = (point.x / 10) * canvas.width;
            const y = canvas.height - (point.y / 10) * canvas.height;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fill();
        });
        
        // Draw regression line if exists
        if (canvasPoints.length >= 2) {
            const regression = calculateLinearRegression(canvasPoints);
            ctx.strokeStyle = '#f5576c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const x1 = 0;
            const y1 = regression.slope * 0 + regression.intercept;
            const x2 = 10;
            const y2 = regression.slope * 10 + regression.intercept;
            const screenX1 = (x1 / 10) * canvas.width;
            const screenY1 = canvas.height - (y1 / 10) * canvas.height;
            const screenX2 = (x2 / 10) * canvas.width;
            const screenY2 = canvas.height - (y2 / 10) * canvas.height;
            ctx.moveTo(screenX1, screenY1);
            ctx.lineTo(screenX2, screenY2);
            ctx.stroke();
        }
    }
}

// Parse data input (supports x,y or x,y,xerr,yerr formats)
function parseDataInput(input) {
    const lines = input.trim().split('\n');
    const data = [];
    
    lines.forEach(line => {
        line = line.trim();
        if (!line) return;
        
        // Try comma-separated first
        let parts = line.split(',');
        if (parts.length >= 2) {
            const x = parseFloat(parts[0].trim());
            const y = parseFloat(parts[1].trim());
            if (!isNaN(x) && !isNaN(y)) {
                const point = { x, y };
                
                // Parse optional errors
                if (parts.length >= 3) {
                    const xError = parseFloat(parts[2].trim());
                    if (!isNaN(xError) && xError >= 0) {
                        point.xError = xError;
                    }
                }
                if (parts.length >= 4) {
                    const yError = parseFloat(parts[3].trim());
                    if (!isNaN(yError) && yError >= 0) {
                        point.yError = yError;
                    }
                }
                
                data.push(point);
            }
        } else {
            // Try space-separated
            parts = line.split(/\s+/);
            if (parts.length >= 2) {
                const x = parseFloat(parts[0]);
                const y = parseFloat(parts[1]);
                if (!isNaN(x) && !isNaN(y)) {
                    const point = { x, y };
                    
                    // Parse optional errors
                    if (parts.length >= 3) {
                        const xError = parseFloat(parts[2]);
                        if (!isNaN(xError) && xError >= 0) {
                            point.xError = xError;
                        }
                    }
                    if (parts.length >= 4) {
                        const yError = parseFloat(parts[3]);
                        if (!isNaN(yError) && yError >= 0) {
                            point.yError = yError;
                        }
                    }
                    
                    data.push(point);
                }
            }
        }
    });
    
    return data;
}

// Calculate linear regression (supports weighted regression if errors are provided)
function calculateLinearRegression(data) {
    const n = data.length;
    
    // Check if we have errors for weighted regression
    const hasYErrors = data.some(point => point.yError !== undefined && point.yError > 0);
    const hasXErrors = data.some(point => point.xError !== undefined && point.xError > 0);
    
    if (hasYErrors || hasXErrors) {
        // Weighted regression (simplified - using y-errors as weights)
        let sumW = 0, sumWX = 0, sumWY = 0, sumWXY = 0, sumWX2 = 0;
        
        data.forEach(point => {
            // Use 1/yError^2 as weight, or 1 if no error
            const w = point.yError && point.yError > 0 ? 1 / (point.yError * point.yError) : 1;
            
            sumW += w;
            sumWX += w * point.x;
            sumWY += w * point.y;
            sumWXY += w * point.x * point.y;
            sumWX2 += w * point.x * point.x;
        });
        
        const delta = sumW * sumWX2 - sumWX * sumWX;
        const slope = delta !== 0 ? (sumW * sumWXY - sumWX * sumWY) / delta : 0;
        const intercept = sumW !== 0 ? (sumWY - slope * sumWX) / sumW : 0;
        
        // Calculate R²
        const meanY = sumWY / sumW;
        let ssRes = 0;
        let ssTot = 0;
        
        data.forEach(point => {
            const w = point.yError && point.yError > 0 ? 1 / (point.yError * point.yError) : 1;
            const predictedY = slope * point.x + intercept;
            ssRes += w * Math.pow(point.y - predictedY, 2);
            ssTot += w * Math.pow(point.y - meanY, 2);
        });
        
        const r2 = ssTot !== 0 ? 1 - (ssRes / ssTot) : 0;
        
        return {
            slope,
            intercept,
            r2: Math.max(0, Math.min(1, r2)),
            weighted: true
        };
    } else {
        // Standard (unweighted) regression
        const meanX = data.reduce((sum, point) => sum + point.x, 0) / n;
        const meanY = data.reduce((sum, point) => sum + point.y, 0) / n;
        
        // Calculate slope (m)
        let numerator = 0;
        let denominator = 0;
        
        data.forEach(point => {
            numerator += (point.x - meanX) * (point.y - meanY);
            denominator += Math.pow(point.x - meanX, 2);
        });
        
        const slope = denominator !== 0 ? numerator / denominator : 0;
        
        // Calculate intercept (b)
        const intercept = meanY - slope * meanX;
        
        // Calculate R²
        let ssRes = 0; // Sum of squares of residuals
        let ssTot = 0; // Total sum of squares
        
        data.forEach(point => {
            const predictedY = slope * point.x + intercept;
            ssRes += Math.pow(point.y - predictedY, 2);
            ssTot += Math.pow(point.y - meanY, 2);
        });
        
        const r2 = ssTot !== 0 ? 1 - (ssRes / ssTot) : 0;
        
        return {
            slope,
            intercept,
            r2: Math.max(0, Math.min(1, r2)),
            weighted: false
        };
    }
}

// Calculate and display results
function calculateAndDisplay(data) {
    const regression = calculateLinearRegression(data);
    
    // Update parameter displays
    document.getElementById('slope-value').textContent = regression.slope.toFixed(4);
    document.getElementById('intercept-value').textContent = regression.intercept.toFixed(4);
    document.getElementById('r2-value').textContent = regression.r2.toFixed(4);
    
    // Update equation
    const equationText = `y = ${regression.slope.toFixed(4)}x + ${regression.intercept.toFixed(4)}`;
    document.getElementById('equation-text').textContent = equationText;
    
    // Show results section
    document.getElementById('results-section').style.display = 'block';
    
    // Create or update chart
    updateChart(data, regression);
}

// Error bar plugin for Chart.js
const errorBarPlugin = {
    id: 'errorBars',
    afterDatasetsDraw: (chart) => {
        const ctx = chart.ctx;
        const meta = chart.getDatasetMeta(0);
        const xScale = chart.scales.x;
        const yScale = chart.scales.y;
        
        if (!meta || !meta.data) return;
        
        ctx.save();
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.8)';
        ctx.lineWidth = 2;
        
        meta.data.forEach((element, index) => {
            const point = meta.data[index];
            if (!point) return;
            
            const model = point;
            const rawData = chart.data.datasets[0].data[index];
            
            if (!rawData) return;
            
            const pixelX = model.x;
            const pixelY = model.y;
            
            // Draw y-error bars
            if (rawData.yError && rawData.yError > 0) {
                const errorValueY = rawData.yError;
                const topY = yScale.getPixelForValue(rawData.y + errorValueY);
                const bottomY = yScale.getPixelForValue(rawData.y - errorValueY);
                
                // Vertical line
                ctx.beginPath();
                ctx.moveTo(pixelX, topY);
                ctx.lineTo(pixelX, bottomY);
                ctx.stroke();
                
                // Top cap
                ctx.beginPath();
                ctx.moveTo(pixelX - 4, topY);
                ctx.lineTo(pixelX + 4, topY);
                ctx.stroke();
                
                // Bottom cap
                ctx.beginPath();
                ctx.moveTo(pixelX - 4, bottomY);
                ctx.lineTo(pixelX + 4, bottomY);
                ctx.stroke();
            }
            
            // Draw x-error bars
            if (rawData.xError && rawData.xError > 0) {
                const errorValueX = rawData.xError;
                const leftX = xScale.getPixelForValue(rawData.x - errorValueX);
                const rightX = xScale.getPixelForValue(rawData.x + errorValueX);
                
                // Horizontal line
                ctx.beginPath();
                ctx.moveTo(leftX, pixelY);
                ctx.lineTo(rightX, pixelY);
                ctx.stroke();
                
                // Left cap
                ctx.beginPath();
                ctx.moveTo(leftX, pixelY - 4);
                ctx.lineTo(leftX, pixelY + 4);
                ctx.stroke();
                
                // Right cap
                ctx.beginPath();
                ctx.moveTo(rightX, pixelY - 4);
                ctx.lineTo(rightX, pixelY + 4);
                ctx.stroke();
            }
        });
        
        ctx.restore();
    }
};

// Create/update the chart with error bars
function updateChart(data, regression) {
    const ctx = document.getElementById('regression-chart').getContext('2d');
    
    // Sort data by x for better line rendering
    const sortedData = [...data].sort((a, b) => a.x - b.x);
    
    // Calculate regression line points
    const minX = Math.min(...data.map(p => p.x));
    const maxX = Math.max(...data.map(p => p.x));
    const lineData = [
        { x: minX, y: regression.slope * minX + regression.intercept },
        { x: maxX, y: regression.slope * maxX + regression.intercept }
    ];
    
    if (chart) {
        chart.destroy();
    }
    
    // Prepare data points with error bar information
    const dataPoints = sortedData.map(point => ({
        x: point.x,
        y: point.y,
        xError: point.xError || 0,
        yError: point.yError || 0
    }));
    
    chart = new Chart(ctx, {
        type: 'scatter',
        plugins: [errorBarPlugin],
        data: {
            datasets: [
                {
                    label: 'Data Points',
                    data: dataPoints,
                    backgroundColor: 'rgba(30, 64, 175, 0.7)',
                    borderColor: 'rgba(30, 58, 138, 1)',
                    pointRadius: 6,
                    pointHoverRadius: 8
                },
                {
                    label: 'Linear Fit',
                    data: lineData,
                    type: 'line',
                    borderColor: 'rgba(220, 38, 38, 1)',
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false,
                    tension: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2,
            plugins: {
                title: {
                    display: true,
                    text: 'Linear Regression Fit' + (regression.weighted ? ' (Weighted)' : ''),
                    font: {
                        size: 18,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (context.datasetIndex === 0) {
                                const point = dataPoints[context.dataIndex];
                                let label = `(${point.x.toFixed(2)}, ${point.y.toFixed(2)})`;
                                if (point.xError > 0 || point.yError > 0) {
                                    label += `\nErrors: x=${point.xError.toFixed(3)}, y=${point.yError.toFixed(3)}`;
                                }
                                return label;
                            } else {
                                return `y = ${regression.slope.toFixed(4)}x + ${regression.intercept.toFixed(4)}`;
                            }
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'X',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Y',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                }
            }
        }
    });
}
