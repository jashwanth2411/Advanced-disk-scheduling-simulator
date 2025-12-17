let myChart = null;

// --- UX HELPER: Randomize Data ---
function randomizeData() {
    const diskSize = parseInt(document.getElementById('diskSize').value) || 199;
    const count = 8; // Generate 8 random requests
    let arr = [];
    for(let i=0; i<count; i++) {
        arr.push(Math.floor(Math.random() * diskSize));
    }
    document.getElementById('reqQueue').value = arr.join(', ');
    document.getElementById('headPos').value = Math.floor(Math.random() * diskSize);
    simulate(); // Auto run after randomize
}

function simulate() {
    // 1. Get Inputs
    const queueStr = document.getElementById('reqQueue').value;
    const startHead = parseInt(document.getElementById('headPos').value);
    const diskSize = parseInt(document.getElementById('diskSize').value);
    const direction = document.getElementById('direction').value;
    const algo = document.getElementById('algo').value;

    // Validate
    let queue = queueStr.split(',').map(n => parseInt(n)).filter(n => !isNaN(n));
    if(queue.length === 0) {
        alert("Please enter a valid request queue.");
        return;
    }

    // 2. Select Algorithm
    let result = { sequence: [], totalSeek: 0 };
    
    // Clone queue to avoid mutation issues between runs
    const qCopy = [...queue];

    switch(algo) {
        case 'FCFS': result = runFCFS(startHead, qCopy); break;
        case 'SSTF': result = runSSTF(startHead, qCopy); break;
        case 'SCAN': result = runSCAN(startHead, qCopy, diskSize, direction); break;
        case 'CSCAN': result = runCSCAN(startHead, qCopy, diskSize, direction); break;
        case 'LOOK': result = runLOOK(startHead, qCopy, direction); break;
        case 'CLOOK': result = runCLOOK(startHead, qCopy, direction); break;
    }

    // 3. Update DOM
    updateStats(result.totalSeek, result.sequence.length - 1); // -1 because start node doesn't count as a request serviced
    updateChips(result.sequence);
    renderChart(result.sequence);
}

function updateStats(total, count) {
    // Simple counting animation logic could go here, but direct update is snappier
    document.getElementById('totalSeek').innerText = total;
    document.getElementById('avgSeek').innerText = (count > 0 ? (total / count).toFixed(2) : 0);
}

function updateChips(sequence) {
    const container = document.getElementById('seqChips');
    container.innerHTML = '';
    sequence.forEach((track, index) => {
        const chip = document.createElement('span');
        chip.className = index === 0 ? 'chip start' : 'chip';
        chip.innerText = track;
        container.appendChild(chip);
    });
}

// --- ALGORITHMS (Standard Logic) ---
function runFCFS(head, queue) {
    let totalSeek = 0;
    let sequence = [head];
    let current = head;
    for(let i=0; i<queue.length; i++) {
        totalSeek += Math.abs(current - queue[i]);
        current = queue[i];
        sequence.push(current);
    }
    return { sequence, totalSeek };
}

function runSSTF(head, queue) {
    let totalSeek = 0;
    let sequence = [head];
    let current = head;
    while(queue.length > 0) {
        let minIndex = 0;
        let minDiff = Math.abs(current - queue[0]);
        for(let i=1; i<queue.length; i++) {
            let diff = Math.abs(current - queue[i]);
            if(diff < minDiff) {
                minDiff = diff;
                minIndex = i;
            }
        }
        totalSeek += minDiff;
        current = queue[minIndex];
        sequence.push(current);
        queue.splice(minIndex, 1);
    }
    return { sequence, totalSeek };
}

function runSCAN(head, queue, diskSize, direction) {
    let totalSeek = 0;
    let left = [], right = [];
    if(direction === 'left') left.push(0);
    else right.push(diskSize);

    for(let i=0; i<queue.length; i++) {
        if(queue[i] < head) left.push(queue[i]);
        else right.push(queue[i]);
    }
    left.sort((a,b) => b-a);
    right.sort((a,b) => a-b);
    
    let runSeq = direction === 'left' ? left.concat(right) : right.concat(left);
    let sequence = [head, ...runSeq];

    for(let i=0; i<sequence.length - 1; i++) {
        totalSeek += Math.abs(sequence[i] - sequence[i+1]);
    }
    return { sequence, totalSeek };
}

function runCSCAN(head, queue, diskSize, direction) {
    let totalSeek = 0;
    let left = [], right = [];
    left.push(0); right.push(diskSize);

    for(let i=0; i<queue.length; i++) {
        if(queue[i] < head) left.push(queue[i]);
        else right.push(queue[i]);
    }
    left.sort((a,b) => a-b);
    right.sort((a,b) => a-b);

    let runSeq = [];
    if(direction === 'right') {
        runSeq = [...right, 0, ...left];
    } else {
        left.sort((a,b) => b-a);
        right.sort((a,b) => b-a);
        runSeq = [...left, diskSize, ...right];
    }
    
    let sequence = [head, ...runSeq];
    for(let i=0; i<sequence.length - 1; i++) {
        totalSeek += Math.abs(sequence[i] - sequence[i+1]);
    }
    return { sequence, totalSeek };
}

function runLOOK(head, queue, direction) {
    let totalSeek = 0;
    let left = [], right = [];
    for(let i=0; i<queue.length; i++) {
        if(queue[i] < head) left.push(queue[i]);
        else right.push(queue[i]);
    }
    left.sort((a,b) => b-a);
    right.sort((a,b) => a-b);
    
    let runSeq = direction === 'left' ? left.concat(right) : right.concat(left);
    let sequence = [head, ...runSeq];

    for(let i=0; i<sequence.length - 1; i++) {
        totalSeek += Math.abs(sequence[i] - sequence[i+1]);
    }
    return { sequence, totalSeek };
}

function runCLOOK(head, queue, direction) {
    let totalSeek = 0;
    let left = [], right = [];
    for(let i=0; i<queue.length; i++) {
        if(queue[i] < head) left.push(queue[i]);
        else right.push(queue[i]);
    }
    left.sort((a,b) => a-b);
    right.sort((a,b) => a-b);

    let runSeq = [];
    if(direction === 'right') {
        runSeq = [...right, ...left];
    } else {
        left.sort((a,b) => b-a);
        right.sort((a,b) => b-a);
        runSeq = [...left, ...right];
    }
    let sequence = [head, ...runSeq];

    for(let i=0; i<sequence.length - 1; i++) {
        totalSeek += Math.abs(sequence[i] - sequence[i+1]);
    }
    return { sequence, totalSeek };
}

// --- CHARTING ---
function renderChart(dataPoints) {
    const ctx = document.getElementById('diskChart').getContext('2d');
    const labels = dataPoints.map((_, i) => i);

    if(myChart) myChart.destroy();

    // Create gradient
    let gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.5)'); // Indigo
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Track Position',
                data: dataPoints,
                borderColor: '#6366f1',
                backgroundColor: gradient,
                borderWidth: 2,
                pointBackgroundColor: '#38bdf8', // Accent
                pointBorderColor: '#1e293b',
                pointBorderWidth: 2,
                pointRadius: 6,
                pointHoverRadius: 8,
                tension: 0.1, // Slight curve, or 0 for straight
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index',
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#334155', tickLength: 0 },
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Disk Track', color: '#64748b' }
                },
                x: {
                    grid: { color: 'transparent' },
                    ticks: { color: '#94a3b8' },
                    title: { display: true, text: 'Time Step', color: '#64748b' }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: '#475569',
                    borderWidth: 1
                }
            }
        }
    });
}

// Init - ensures the simulate function runs when the page loads, setting up the initial state and chart
window.onload = simulate;