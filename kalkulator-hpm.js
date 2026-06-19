/**
 * ============================================================
 * FILE 3: kalkulator-hpm.js
 * FUNGSI: Logic Kalkulasi HPM, Simulasi Fluktuasi, dan Grafik Tren
 * ============================================================
 */

function calculateHPM(params, simPercent = 0) {
    const hma = getActiveHMA();
    const cf_ni = cfNiNew(params.ni);
    const feOk = params.fe <= 35;
    const coOk = params.co >= 0.05;
    const simHmaNi = hma.nikel * (1 + (simPercent/100));
    
    const niVal = (params.ni / 100) * (cf_ni / 100) * simHmaNi;
    const feVal = feOk ? (params.fe / 100) * (CF_FE / 100) * hma.bijih_besi * 100 : 0;
    const coVal = coOk ? (params.co / 100) * (CF_CO / 100) * hma.kobalt : 0;
    const crVal = (params.cr / 100) * (CF_CR / 100) * hma.bijih_krom * 100;
    
    const subtotal = niVal + feVal + coVal + crVal;
    return { niVal, feVal, coVal, crVal, subtotal, hpm: subtotal * (1 - params.mc / 100) };
}

function renderUI() {
    const o = appData[activeTab];
    const res = calculateHPM(o);
    const hma = getActiveHMA();
    const old = (o.ni / 100) * (cfNiOld(o.ni) / 100) * hma.nikel * (1 - o.mc / 100);
    
    currentHpmValue = res.hpm;
    document.getElementById("hero-hpm").textContent = res.hpm.toFixed(2);
    document.getElementById("hero-old").textContent = old.toFixed(2);
    
    const deltaPct = ((res.hpm - old) / old) * 100;
    document.getElementById("hero-delta").textContent = `+${deltaPct.toFixed(1)}%`;
    
    document.getElementById("hma-list").innerHTML = Object.entries(hma).map(([k, v]) => `
        <div class="flex justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
            <span class="text-slate-500 capitalize">${k.replace('_', ' ')}</span>
            <span class="font-mono font-bold text-slate-800 dark:text-slate-200">${v.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
        </div>`).join('');
        
    const ctx = document.getElementById('komposisiChart').getContext('2d');
    const txtColor = document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#475569';
    
    if (komposisiChart) {
        komposisiChart.data.datasets[0].data = [res.niVal, res.feVal, res.coVal, res.crVal];
        komposisiChart.options.plugins.legend.labels.color = txtColor;
        komposisiChart.update();
    } else {
        komposisiChart = new Chart(ctx, {
            type: 'doughnut', 
            data: { 
                labels: ['Ni', 'Fe', 'Co', 'Cr'], 
                datasets: [{ data: [res.niVal, res.feVal, res.coVal, res.crVal], backgroundColor: ['#2563eb', '#94a3b8', '#10b981', '#f59e0b'], borderWidth: 0 }] 
            },
            options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { position: 'right', labels: { color: txtColor, font: { size: 10 } } } } }
        });
    }
}

function buildInputs() {
    const container = document.getElementById("grade-inputs");
    container.innerHTML = "";
    const fields = [{ k: "ni", l: "Ni" }, { k: "fe", l: "Fe" }, { k: "co", l: "Co" }, { k: "cr", l: "Cr" }, { k: "mc", l: "MC" }];
    
    fields.forEach(fi => {
        container.innerHTML += `<div class="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
            <span class="text-xs font-bold text-slate-500 w-12">${fi.l}</span>
            <div class="flex items-center gap-2"><input type="number" step="0.01" id="inp-${fi.k}" value="${appData[activeTab][fi.k].toFixed(2)}" class="w-16 md:w-20 text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs md:text-sm font-mono font-bold rounded py-1 px-2 outline-none focus:border-blue-500 transition-colors">
            <span class="text-xs text-slate-400 font-bold">%</span></div></div>`;
    });
    
    fields.forEach(fi => {
        document.getElementById(`inp-${fi.k}`).addEventListener("input", (e) => {
            appData[activeTab][fi.k] = parseFloat(e.target.value) || 0; 
            renderUI(); 
            updateSimulation(); 
            updateBlending();
        });
    });
}

function applyQuickFilter(months) {
    const totalData = historicalLabels.length;
    const endIdx = totalData - 1;
    
    let startIdx = 0;
    if (months !== 999) {
        const pointsToSubtract = months * 2;
        startIdx = Math.max(0, totalData - pointsToSubtract);
    }

    document.getElementById('select-start').value = startIdx;
    document.getElementById('select-end').value = endIdx;

    const comm = document.getElementById('select-komoditas').value;
    renderHistoryChart(comm, startIdx, endIdx);
}

function renderHistoryChart(comm, s, e) {
    const ctx = document.getElementById('historicalChart').getContext('2d');
    const labs = historicalLabels.slice(s, e + 1);
    const dataPts = datasets[comm].slice(s, e + 1);
    const isDark = document.documentElement.classList.contains('dark');
    
    if (historyChartInstance) historyChartInstance.destroy();
    
    historyChartInstance = new Chart(ctx, {
        type: 'line', 
        data: { labels: labs, datasets: [{ label: comm, data: dataPts, borderColor: '#2563eb', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderWidth: 2, pointRadius: 2, fill: true, tension: 0.3 }] },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { ticks: { color: isDark ? '#94a3b8' : '#64748b' } }, x: { ticks: { color: isDark ? '#94a3b8' : '#64748b' } } } }
    });
    document.getElementById('grafik-title').textContent = `Grafik Harga Acuan: ${comm}`;
}

function updateSimulation() {
    const pct = parseInt(document.getElementById("sim-slider").value);
    document.getElementById("sim-pct").textContent = `${pct > 0 ? '+' : ''}${pct}%`;
    const res = calculateHPM(appData[activeTab], pct);
    document.getElementById("sim-result").innerHTML = `${res.hpm.toFixed(2)} <span class="text-xs font-sans text-slate-400">USD</span>`;
}

function updateHMAOptions() {
    const selPeriodeHMA = document.getElementById('periode-select');
    if (!selPeriodeHMA) return;
    
    selPeriodeHMA.innerHTML = "";
    const totalData = historicalLabels.length;
    const startIndex = Math.max(0, totalData - 2);

    for (let i = totalData - 1; i >= startIndex; i--) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = historicalLabels[i];
        selPeriodeHMA.appendChild(option);
    }
    selPeriodeHMA.value = currentPeriodIndex;
}