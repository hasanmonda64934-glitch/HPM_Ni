/**
 * ============================================================
 * FILE 4: taktik-blending.js (FIXED - NO VARIABLE CONFLICT)
 * FUNGSI: Kalkulasi Blending, Gap Analysis Trader, Smelter & Margin
 * ============================================================
 */

let sourceIdCounter = 0;
// latestTotalTonase & latestRevenue DIHAPUS dari sini karena sudah ada di data-config.js
let smelterRadarChart = null; 

function addSource(defaultData = null) {
    sourceIdCounter++;
    const id = sourceIdCounter;
    const container = document.getElementById('dynamic-sources-container');
    const div = document.createElement('div');
    div.id = `source-card-${id}`;
    div.className = "bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative";
    
    div.innerHTML = `
        <div class="flex justify-between items-center mb-3 border-b border-slate-100 dark:border-slate-700 pb-2">
            <h4 class="font-bold text-sm text-slate-700 dark:text-slate-300">Tumpukan / Area ${id}</h4>
            ${id > 1 ? `<button onclick="removeSource(${id})" class="text-red-500 hover:text-red-700 text-[10px] font-bold px-2 py-1 bg-red-50 dark:bg-red-900/20 rounded-md transition-colors">Hapus ✕</button>` : ''}
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
            <div class="col-span-2 md:col-span-1 lg:col-span-1"><label class="text-[10px] font-bold text-slate-500">Tonase</label><input type="number" id="src-ton-${id}" placeholder="Cth: 10000" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-blue-50 dark:bg-slate-900 rounded p-1.5 text-xs font-bold outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">Ni (%)</label><input type="number" id="src-ni-${id}" placeholder="Cth: 1.50" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">Fe (%)</label><input type="number" id="src-fe-${id}" placeholder="Cth: 20.0" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">Co (%)</label><input type="number" id="src-co-${id}" placeholder="Cth: 0.05" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">MC (%)</label><input type="number" id="src-mc-${id}" placeholder="Cth: 30.0" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">SiO2 (%)</label><input type="number" id="src-sio2-${id}" placeholder="Cth: 20.0" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
            <div><label class="text-[10px] font-bold text-slate-500">MgO (%)</label><input type="number" id="src-mgo-${id}" placeholder="Cth: 15.0" step="0.01" class="source-input w-full border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 rounded p-1.5 text-xs outline-none focus:border-blue-500"></div>
        </div>
    `;
    container.appendChild(div);
    
    div.querySelectorAll('.source-input').forEach(input => {
        input.addEventListener('input', updateBlending);
    });
    updateBlending();
}

function removeSource(id) {
    document.getElementById(`source-card-${id}`).remove();
    updateBlending();
}

function updateBlending() {
    let tT = 0, sumNi = 0, sumFe = 0, sumCo = 0, sumMc = 0, sumSiO2 = 0, sumMgO = 0;
    
    const sourceDivs = document.querySelectorAll('[id^="source-card-"]');
    sourceDivs.forEach(div => {
        const id = div.id.split('-')[2];
        const ton = parseFloat(document.getElementById(`src-ton-${id}`).value) || 0;
        const ni = parseFloat(document.getElementById(`src-ni-${id}`).value) || 0;
        const fe = parseFloat(document.getElementById(`src-fe-${id}`).value) || 0;
        const co = parseFloat(document.getElementById(`src-co-${id}`).value) || 0;
        const mc = parseFloat(document.getElementById(`src-mc-${id}`).value) || 0;
        const sio2 = parseFloat(document.getElementById(`src-sio2-${id}`).value) || 0;
        const mgo = parseFloat(document.getElementById(`src-mgo-${id}`).value) || 0;
        
        tT += ton; sumNi += (ton * ni); sumFe += (ton * fe); sumCo += (ton * co);
        sumMc += (ton * mc); sumSiO2 += (ton * sio2); sumMgO += (ton * mgo);
    });

    if(tT === 0) return;
    latestTotalTonase = tT;

    const fNi = (sumNi / tT); const fFe = (sumFe / tT); const fCo = (sumCo / tT);
    const fMc = (sumMc / tT); const fSiO2 = (sumSiO2 / tT); const fMgO = (sumMgO / tT);
    const fSM = fMgO > 0 ? (fSiO2 / fMgO) : 0;

    document.getElementById('out-blend-ton').textContent = tT.toLocaleString();
    document.getElementById('out-blend-ni').textContent = fNi.toFixed(2) + '%';
    document.getElementById('out-blend-fe').textContent = fFe.toFixed(2) + '%';
    document.getElementById('out-blend-co').textContent = fCo.toFixed(2) + '%';
    document.getElementById('out-blend-mgo').textContent = fMgO.toFixed(2) + '%';
    document.getElementById('out-blend-sm').textContent = fSM.toFixed(2);

    const priceMode = document.getElementById('target-price-mode').value;
    const manualPrice = parseFloat(document.getElementById('target-price-manual').value) || 0;
    
    if (priceMode === 'manual') {
        latestRevenue = tT * manualPrice;
        document.getElementById('out-revenue').innerHTML = `$${latestRevenue.toLocaleString(undefined, {maximumFractionDigits: 2})} <span class="text-xs font-sans text-slate-500">USD (FOB Kontrak)</span>`;
    } else {
        const blendParams = { ni: fNi, fe: fFe, co: fCo, cr: 1.00, mc: fMc };
        if(typeof calculateHPM === 'function') {
            const hpmResult = calculateHPM(blendParams);
            latestRevenue = tT * hpmResult.hpm;
        } else {
            latestRevenue = 0; 
        }
        document.getElementById('out-revenue').innerHTML = `$${latestRevenue.toLocaleString(undefined, {maximumFractionDigits: 2})} <span class="text-xs font-sans text-slate-500">USD (HPM)</span>`;
    }

    const targetTon = parseFloat(document.getElementById('target-kapal-ton').value) || 0;
    const targetNi = parseFloat(document.getElementById('target-kapal-ni').value) || 0;
    const targetFe = parseFloat(document.getElementById('target-kapal-fe').value) || 0;
    const targetMgO = parseFloat(document.getElementById('target-kapal-mgo').value) || 0;
    const targetSiO2 = parseFloat(document.getElementById('target-kapal-sio2').value) || 0;
    const targetSM = parseFloat(document.getElementById('target-kapal-sm').value) || 0;
    const targetMC = parseFloat(document.getElementById('target-kapal-mc').value) || 0;

    if (smelterRadarChart) {
        smelterRadarChart.data.datasets[0].data = [targetNi || 1.8, targetFe || 20, targetMgO || 15, targetSM || 1.8]; 
        smelterRadarChart.data.datasets[1].data = [fNi, fFe, fMgO, fSM]; 
        smelterRadarChart.update();
    }

    const isSmelterActive = document.getElementById('toggle-smelter').checked;
    const targetType = document.getElementById('target-smelter').value;

    const gapContainer = document.getElementById('gap-card-container');
    const gapAccent = document.getElementById('gap-card-accent');
    const gapContent = document.getElementById('gap-content');
    
    let isTargetContractFailed = false;
    let contractErrors = [];
    
    if (targetNi > 0 && fNi < targetNi) contractErrors.push(`Ni Kontrak Kurang ${(targetNi - fNi).toFixed(2)}%`);
    if (targetFe > 0 && fFe > targetFe) contractErrors.push(`Fe Kontrak Lebih ${(fFe - targetFe).toFixed(2)}%`);
    if (targetMgO > 0 && fMgO > targetMgO) contractErrors.push(`MgO Kontrak Lebih ${(fMgO - targetMgO).toFixed(2)}%`);
    if (targetSiO2 > 0 && fSiO2 > targetSiO2) contractErrors.push(`SiO2 Kontrak Lebih ${(fSiO2 - targetSiO2).toFixed(2)}%`);
    if (targetSM > 0 && fSM < targetSM) contractErrors.push(`S/M Kontrak Kurang ${(targetSM - fSM).toFixed(2)}`);
    if (targetMC > 0 && fMc > targetMC) contractErrors.push(`MC Kontrak Lebih ${(fMc - targetMC).toFixed(2)}%`);

    let effectiveTargetNi = targetNi; 
    
    if (isSmelterActive) {
        if (targetType === 'rkef') {
            const minNi = parseFloat(document.getElementById('t-rkef-ni').value) || 0;
            const maxFe = parseFloat(document.getElementById('t-rkef-fe').value) || 0;
            const minSM = parseFloat(document.getElementById('t-rkef-sm-min').value) || 0;
            const maxSM = parseFloat(document.getElementById('t-rkef-sm-max').value) || 0;
            
            effectiveTargetNi = Math.max(effectiveTargetNi, minNi);
            
            if (minNi > 0 && fNi < minNi) contractErrors.push(`Ni Smelter Kurang ${(minNi - fNi).toFixed(2)}%`);
            if (maxFe > 0 && fFe > maxFe) contractErrors.push(`Fe Smelter Lebih ${(fFe - maxFe).toFixed(2)}%`);
            if (minSM > 0 && fSM < minSM) contractErrors.push(`S/M Smelter Kurang ${(minSM - fSM).toFixed(2)}`);
            if (maxSM > 0 && fSM > maxSM) contractErrors.push(`S/M Smelter Lebih ${(fSM - maxSM).toFixed(2)}`);
        } else {
            const minNi = parseFloat(document.getElementById('t-hpal-ni').value) || 0;
            const minFe = parseFloat(document.getElementById('t-hpal-fe-min').value) || 0;
            const minCo = parseFloat(document.getElementById('t-hpal-co').value) || 0;
            const maxMgO = parseFloat(document.getElementById('t-hpal-mgo').value) || 0;
            
            effectiveTargetNi = Math.max(effectiveTargetNi, minNi);
            
            if (minNi > 0 && fNi < minNi) contractErrors.push(`Ni Smelter Kurang ${(minNi - fNi).toFixed(2)}%`);
            if (minFe > 0 && fFe < minFe) contractErrors.push(`Fe Smelter Kurang ${(minFe - fFe).toFixed(2)}%`);
            if (minCo > 0 && fCo < minCo) contractErrors.push(`Co Smelter Kurang ${(minCo - fCo).toFixed(3)}%`);
            if (maxMgO > 0 && fMgO > maxMgO) contractErrors.push(`MgO Smelter Lebih ${(fMgO - maxMgO).toFixed(2)}%`);
        }
    }

    if (contractErrors.length > 0) isTargetContractFailed = true;

    if (targetTon > 0) {
        const pctNum = (tT / targetTon) * 100;
        const pct = pctNum.toFixed(1);
        const clampedPct = Math.min(pctNum, 100).toFixed(1);

        if (tT < targetTon) {
            const sisaTon = targetTon - tT;
            const reqNi = effectiveTargetNi > 0 ? (((effectiveTargetNi * targetTon) - sumNi) / sisaTon) : 0;
            const reqNiStr = reqNi > 0 ? reqNi.toFixed(2) + '%' : 'Aman';
            
            gapContainer.className = "bg-gradient-to-br from-amber-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-amber-200 dark:border-amber-700 shadow-md relative overflow-hidden transition-all duration-300";
            gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]";

            let metricBox = `
                <div class="flex gap-3 mb-4">
                    <div class="flex-1 bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-800/50 rounded-xl p-3 shadow-sm">
                        <p class="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Kekurangan Tonase</p>
                        <p class="text-base md:text-lg font-mono font-bold text-amber-600 dark:text-amber-400">${sisaTon.toLocaleString()} <span class="text-[10px] font-sans text-slate-400">WMT</span></p>
                    </div>
                    <div class="flex-1 bg-white dark:bg-slate-900 border border-amber-100 dark:border-amber-800/50 rounded-xl p-3 shadow-sm">
                        <p class="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Butuh Kadar Ni Sisa</p>
                        <p class="text-base md:text-lg font-mono font-bold text-amber-600 dark:text-amber-400">${reqNiStr}</p>
                    </div>
                </div>
            `;
            
            let alertMsg = `Tambahkan <b>${sisaTon.toLocaleString()} WMT</b> ore dengan kadar Ni minimal <b>${reqNiStr}</b>.`;
            if (contractErrors.length > 0) alertMsg += `<br><span class="text-red-500 font-medium">Peringatan Saat Ini: ${contractErrors.join(' | ')}</span>`;
            
            let textColor = "text-amber-700 dark:text-amber-400";

            if (reqNi > 2.5) {
                gapContainer.className = "bg-gradient-to-br from-red-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-red-200 dark:border-red-700 shadow-md relative overflow-hidden transition-all duration-300";
                gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse";
                metricBox = `
                    <div class="bg-red-100 dark:bg-red-900/40 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-4">
                        <p class="text-[10px] text-red-600 dark:text-red-400 uppercase font-bold mb-1">⚠️ Target Sisa Mustahil</p>
                        <p class="text-lg font-mono font-bold text-red-700 dark:text-red-400">Butuh Ni ${reqNi.toFixed(2)}%</p>
                    </div>
                `;
                alertMsg = `Kadar sisa terlalu tinggi! Segera buang ore kadar rendah.<br><span class="text-red-600 font-bold">Masalah: ${contractErrors.join(' | ')}</span>`;
                textColor = "text-red-700 dark:text-red-400";
            } else if (reqNi < 0) {
                 metricBox = `
                    <div class="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 mb-4 flex items-center justify-between">
                        <div>
                            <p class="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-bold mb-1">Kekurangan Tonase</p>
                            <p class="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400">${sisaTon.toLocaleString()} WMT</p>
                        </div>
                        <div class="text-2xl drop-shadow-md">🎉</div>
                    </div>
                `;
                alertMsg = `Aman! Rata-rata Ni saat ini sudah mengamankan target. Sisa muatan bisa menggunakan ore kadar rendah.`;
                if(contractErrors.length > 0) alertMsg += `<br><span class="text-red-500 font-medium">Namun perhatikan spek lain: ${contractErrors.join(' | ')}</span>`;
                textColor = "text-emerald-700 dark:text-emerald-400";
            }

            gapContent.innerHTML = `
                ${metricBox}
                <div class="mb-1.5 flex justify-between items-end"><span class="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Progress Muat</span> <span class="font-mono font-bold text-slate-800 dark:text-white text-sm">${pct}%</span></div>
                <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 overflow-hidden shadow-inner"><div class="bg-amber-500 h-full rounded-full transition-all duration-500 ease-out relative" style="width: ${clampedPct}%"><div class="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div></div></div>
                <p class="text-[11px] ${textColor} leading-relaxed bg-white/50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-white/40 dark:border-slate-700/50">${alertMsg}</p>
            `;
        } else if (tT === targetTon) {
            if (!isTargetContractFailed) {
                gapContainer.className = "bg-gradient-to-br from-emerald-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-700 shadow-md relative overflow-hidden transition-all duration-300";
                gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]";
                
                gapContent.innerHTML = `
                    <div class="flex items-center gap-4 bg-emerald-100/50 dark:bg-emerald-900/30 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/80 mb-4">
                        <div class="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center text-2xl shadow-lg shadow-emerald-500/40">✓</div>
                        <div>
                            <p class="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-bold tracking-widest">Status Kapal</p>
                            <p class="text-lg font-bold text-emerald-800 dark:text-emerald-300">Tonase & Kontrak PAS!</p>
                        </div>
                    </div>
                    <div class="mb-1.5 flex justify-between items-end"><span class="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Progress Muat</span> <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">100%</span></div>
                    <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 overflow-hidden shadow-inner"><div class="bg-emerald-500 h-full rounded-full w-full relative"><div class="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div></div></div>
                    <p class="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold bg-white/50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-800/50">Siap berangkat! Semua spek terpenuhi.</p>
                `;
            } else {
                gapContainer.className = "bg-gradient-to-br from-red-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-red-200 dark:border-red-700 shadow-md relative overflow-hidden transition-all duration-300";
                gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse";
                
                gapContent.innerHTML = `
                    <div class="flex items-center gap-4 bg-red-100/50 dark:bg-red-900/30 p-4 rounded-xl border border-red-200 dark:border-red-800/80 mb-4">
                        <div class="w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center text-2xl shadow-lg shadow-red-500/40 shrink-0">✕</div>
                        <div>
                            <p class="text-[10px] text-red-600 dark:text-red-400 uppercase font-bold tracking-widest">Peringatan Kritis</p>
                            <p class="text-lg font-bold text-red-800 dark:text-red-300 leading-tight">SPEK GAGAL!</p>
                            <p class="text-[11px] font-bold text-red-700 dark:text-red-300 mt-1 bg-red-200/60 dark:bg-red-900/60 inline-block px-2 py-0.5 rounded border border-red-300/50">Masalah: ${contractErrors.join(' | ')}</p>
                        </div>
                    </div>
                    <div class="mb-1.5 flex justify-between items-end"><span class="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Progress Muat</span> <span class="font-mono font-bold text-red-600 dark:text-red-400 text-sm">100%</span></div>
                    <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 overflow-hidden shadow-inner"><div class="bg-red-500 h-full rounded-full w-full relative"></div></div>
                `;
            }
        } else {
            const surplus = tT - targetTon;
            if (!isTargetContractFailed) {
                gapContainer.className = "bg-gradient-to-br from-blue-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-blue-200 dark:border-blue-700 shadow-md relative overflow-hidden transition-all duration-300";
                gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]";
                
                gapContent.innerHTML = `
                    <div class="flex gap-3 mb-4">
                        <div class="flex-1 bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-800/50 rounded-xl p-3 shadow-sm">
                            <p class="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Status Kapal</p>
                            <p class="text-base md:text-sm font-bold text-blue-600 dark:text-blue-400">Target Aman ✓</p>
                        </div>
                        <div class="flex-1 bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-800/50 rounded-xl p-3 shadow-sm">
                            <p class="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Surplus (Lebih)</p>
                            <p class="text-base md:text-lg font-mono font-bold text-blue-600 dark:text-blue-400">+${surplus.toLocaleString()} <span class="text-[10px] font-sans text-slate-400">WMT</span></p>
                        </div>
                    </div>
                    <div class="mb-1.5 flex justify-between items-end"><span class="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Progress Muat</span> <span class="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">${pct}%</span></div>
                    <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 overflow-hidden shadow-inner"><div class="bg-blue-500 h-full rounded-full transition-all duration-500 ease-out relative" style="width: 100%"><div class="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div></div></div>
                    <p class="text-[11px] text-blue-700 dark:text-blue-400 font-medium leading-relaxed bg-white/50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-blue-100 dark:border-blue-800/50">Tonase berlebih, namun semua spesifikasi kontrak terpenuhi dengan aman.</p>
                `;
            } else {
                gapContainer.className = "bg-gradient-to-br from-red-50 to-white dark:from-slate-800 dark:to-slate-800 p-5 rounded-2xl border border-red-200 dark:border-red-700 shadow-md relative overflow-hidden transition-all duration-300";
                gapAccent.className = "absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse";
                
                gapContent.innerHTML = `
                    <div class="flex gap-3 mb-4">
                        <div class="flex-1 bg-red-100/80 dark:bg-red-900/50 border border-red-200 dark:border-red-800 rounded-xl p-3 shadow-sm">
                            <p class="text-[9px] md:text-[10px] text-red-600 dark:text-red-400 uppercase font-bold mb-1">Status Kapal</p>
                            <p class="text-base md:text-sm font-bold text-red-800 dark:text-red-300 leading-tight">SPEK GAGAL ✕</p>
                            <p class="text-[10px] font-bold text-red-700 dark:text-red-300 mt-1.5 bg-red-200/80 dark:bg-red-900/60 inline-block px-1.5 py-0.5 rounded text-left">Masalah: ${contractErrors.join(' | ')}</p>
                        </div>
                        <div class="flex-1 bg-white dark:bg-slate-900 border border-red-100 dark:border-red-800/50 rounded-xl p-3 shadow-sm flex flex-col justify-between">
                            <p class="text-[9px] md:text-[10px] text-slate-500 uppercase font-bold mb-1">Surplus Tonase</p>
                            <p class="text-base md:text-lg font-mono font-bold text-slate-600 dark:text-slate-400">+${surplus.toLocaleString()} <span class="text-[10px] font-sans text-slate-400">WMT</span></p>
                        </div>
                    </div>
                    <div class="mb-1.5 flex justify-between items-end"><span class="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Progress Muat</span> <span class="font-mono font-bold text-red-600 dark:text-red-400 text-sm">${pct}%</span></div>
                    <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 overflow-hidden shadow-inner"><div class="bg-red-500 h-full rounded-full transition-all duration-500 ease-out relative" style="width: 100%"></div></div>
                `;
            }
        }
    }

    const statusEl = document.getElementById('out-status');
    const stickyStatus = document.getElementById('sticky-status');
    
    if (isTargetContractFailed) {
        statusEl.className = "text-xs mt-2 text-red-500 font-bold animate-pulse";
        statusEl.textContent = `⚠️ Ditolak: ${contractErrors.join(' | ')}`;
        stickyStatus.className = "text-[10px] md:text-xs font-bold text-red-400 animate-pulse";
        stickyStatus.textContent = "⚠️ Spek Gagal!";
    } else {
        statusEl.className = "text-xs mt-2 text-emerald-400 font-bold";
        statusEl.textContent = "✔️ Optimal (Aman & Lolos Spek)";
        stickyStatus.className = "text-[10px] md:text-xs font-bold text-emerald-400";
        stickyStatus.textContent = "✔️ Lolos Spek";
    }

    document.getElementById('sticky-ni').textContent = fNi.toFixed(2) + '%';
    document.getElementById('sticky-sm').textContent = fSM.toFixed(2);

    updateMarginAnalysis();
}

function updateMarginAnalysis() {
    const cMining = parseFloat(document.getElementById('cost-mining').value) || 0;
    const cBarging = parseFloat(document.getElementById('cost-barging').value) || 0;
    const pnbpRate = parseFloat(document.getElementById('cost-pnbp').value) || 0;

    const totalCashCost = latestTotalTonase * (cMining + cBarging);
    const pnbpAmount = latestRevenue * (pnbpRate / 100);
    const netProfit = latestRevenue - totalCashCost - pnbpAmount;
    const profitMargin = latestRevenue > 0 ? (netProfit / latestRevenue) * 100 : 0;

    document.getElementById('fin-revenue').textContent = `$${latestRevenue.toLocaleString(undefined, {maximumFractionDigits: 2})}`;
    document.getElementById('fin-cost').textContent = `-$${totalCashCost.toLocaleString(undefined, {maximumFractionDigits: 2})}`;
    document.getElementById('fin-pnbp').textContent = `-$${pnbpAmount.toLocaleString(undefined, {maximumFractionDigits: 2})}`;
    
    const netEl = document.getElementById('fin-net');
    netEl.textContent = `$${netProfit.toLocaleString(undefined, {maximumFractionDigits: 2})}`;
    if(netProfit < 0) {
        netEl.classList.remove('text-white');
        netEl.classList.add('text-red-400');
    } else {
        netEl.classList.add('text-white');
        netEl.classList.remove('text-red-400');
    }

    document.getElementById('fin-margin').textContent = `${profitMargin.toFixed(2)}%`;
}

function initRadarChart() {
    const canvas = document.getElementById('smelterRadarChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';

    smelterRadarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Ni (%)', 'Fe (%)', 'MgO (%)', 'S/M Ratio'],
            datasets: [
                { label: 'Batas Target', data: [0, 0, 0, 0], backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981', borderWidth: 2, pointBackgroundColor: '#10b981' },
                { label: 'Aktual Blending', data: [0, 0, 0, 0], backgroundColor: 'rgba(59, 130, 246, 0.4)', borderColor: '#3b82f6', borderWidth: 2, pointBackgroundColor: '#3b82f6' }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: { r: { angleLines: { color: gridColor }, grid: { color: gridColor }, pointLabels: { color: textColor, font: { size: 10, weight: 'bold' } }, ticks: { display: false } } },
            plugins: { legend: { position: 'right', labels: { color: textColor, font: { size: 10 } } } }
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
        initRadarChart();
    }, 500);
});