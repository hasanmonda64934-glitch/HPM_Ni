/**
 * ============================================================
 * FILE 5: marine-draft.js
 * FUNGSI: Logika Draft Survey, Quarter Mean & Interpolasi
 * ============================================================
 */

function renderDraftCards() {
    const stages = [
        { id: 'i', label: '1. Initial (Kosong)', color: 'bg-slate-400', border: '' },
        { id: 'm', label: '2. Intermediate', color: 'bg-amber-500', border: '' },
        { id: 'f', label: '3. Final (Selesai)', color: 'bg-blue-500', border: 'border-l-4 border-l-blue-500' }
    ];

    stages.forEach(s => {
        const container = document.getElementById(`card-stage-${s.id}`);
        if (!container) return; 
        
        container.className = `bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col ${s.border}`;
        
        container.innerHTML = `
            <h4 class="font-bold text-slate-800 dark:text-white mb-3 text-sm border-b border-slate-100 dark:border-slate-700 pb-2 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full ${s.color}"></span> ${s.label}
            </h4>
            
            <div id="ds-grid-${s.id}"></div>
            
            <div class="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 mb-4 shadow-inner">
                <div class="grid grid-cols-3 gap-1 text-center border-b border-slate-200 dark:border-slate-700 pb-1.5 mb-1.5">
                    <div><p class="text-[8px] font-bold text-slate-500">MAMF (FWD)</p><p id="ds-out-${s.id}-mf" class="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">0.000</p></div>
                    <div><p class="text-[8px] font-bold text-slate-500">MEAN MID</p><p id="ds-out-${s.id}-mm" class="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">0.000</p></div>
                    <div><p class="text-[8px] font-bold text-slate-500">MOM (AFT)</p><p id="ds-out-${s.id}-ma" class="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">0.000</p></div>
                </div>
                <div class="flex justify-between items-center px-1">
                    <span class="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-tighter">Quarter Mean</span>
                    <span id="ds-out-${s.id}-qm" class="text-sm font-mono font-black text-blue-700 dark:text-blue-300">0.000</span>
                </div>
            </div>

            <div class="space-y-3 mt-auto pt-2 border-t border-slate-100 dark:border-slate-700">
                <div class="grid grid-cols-2 gap-2">
                    <div><label class="text-[8px] font-bold text-slate-400 uppercase">Tabel Bawah (Draft/Disp)</label>
                        <div class="flex gap-1"><input type="number" id="ds-${s.id}-d1" placeholder="D1" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"><input type="number" id="ds-${s.id}-v1" placeholder="V1" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"></div>
                    </div>
                    <div><label class="text-[8px] font-bold text-slate-400 uppercase">Tabel Atas (Draft/Disp)</label>
                        <div class="flex gap-1"><input type="number" id="ds-${s.id}-d2" placeholder="D2" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"><input type="number" id="ds-${s.id}-v2" placeholder="V2" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"></div>
                    </div>
                </div>
                <div class="grid grid-cols-3 gap-2">
                    <div><label class="text-[8px] font-bold text-slate-400 uppercase">1st Trim</label><input type="number" id="ds-${s.id}-t1" placeholder="0.00" step="0.01" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"></div>
                    <div><label class="text-[8px] font-bold text-slate-400 uppercase">2nd Trim</label><input type="number" id="ds-${s.id}-t2" placeholder="0.00" step="0.01" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"></div>
                    <div><label class="text-[8px] font-bold text-slate-400 uppercase">Density</label><input type="number" id="ds-${s.id}-den" placeholder="1.018" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono outline-none focus:border-blue-500"></div>
                </div>
            </div>
        `;
        
        renderDraftInputs(s.id);
    });
    
    document.querySelectorAll('.ds-input').forEach(inp => {
        inp.removeEventListener('input', updateDraftSurvey); 
        inp.addEventListener('input', updateDraftSurvey);
    });
}

function renderDraftInputs(stageId) {
    const mode = document.getElementById('ds-mode')?.value || "6";
    const container = document.getElementById(`ds-grid-${stageId}`);
    if (!container) return;

    let html = `
        <div><label class="text-[9px] font-bold text-slate-500 block text-center">FWD (P/S)</label>
            <div class="flex gap-1"><input type="number" id="ds-${stageId}-fp" placeholder="P" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"><input type="number" id="ds-${stageId}-fs" placeholder="S" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"></div>
        </div>
    `;

    if (mode === "6") {
        html += `
            <div><label class="text-[9px] font-bold text-slate-500 block text-center">MID (P/S)</label>
                <div class="flex gap-1"><input type="number" id="ds-${stageId}-mp" placeholder="P" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"><input type="number" id="ds-${stageId}-ms" placeholder="S" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"></div>
            </div>
        `;
    }

    html += `
        <div><label class="text-[9px] font-bold text-slate-500 block text-center">AFT (P/S)</label>
            <div class="flex gap-1"><input type="number" id="ds-${stageId}-ap" placeholder="P" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"><input type="number" id="ds-${stageId}-as" placeholder="S" step="0.001" class="ds-input w-full border border-slate-200 dark:border-slate-600 rounded p-1 text-[10px] font-mono text-center outline-none focus:border-blue-500"></div>
        </div>
    `;

    container.className = mode === "6" ? "grid grid-cols-3 gap-2 mb-3" : "grid grid-cols-2 gap-2 mb-3";
    container.innerHTML = html;
}

function calculateNetDisp(prefix) {
    const mode = document.getElementById('ds-mode')?.value || "6";
    const fp = parseFloat(document.getElementById(`ds-${prefix}-fp`)?.value) || 0;
    const fs = parseFloat(document.getElementById(`ds-${prefix}-fs`)?.value) || 0;
    const ap = parseFloat(document.getElementById(`ds-${prefix}-ap`)?.value) || 0;
    const as = parseFloat(document.getElementById(`ds-${prefix}-as`)?.value) || 0;
    
    const mamf = (fp > 0 || fs > 0) ? (fp + fs) / 2 : 0;
    const mom = (ap > 0 || as > 0) ? (ap + as) / 2 : 0;
    let qm = 0;
    let meanMid = 0;

    if (mode === "6") {
        const mp = parseFloat(document.getElementById(`ds-${prefix}-mp`)?.value) || 0;
        const ms = parseFloat(document.getElementById(`ds-${prefix}-ms`)?.value) || 0;
        meanMid = (mp > 0 || ms > 0) ? (mp + ms) / 2 : 0;
        qm = (mamf > 0 || mom > 0 || meanMid > 0) ? (mamf + mom + (6 * meanMid)) / 8 : 0;
    } else {
        qm = (mamf > 0 || mom > 0) ? (mamf + mom) / 2 : 0;
    }

    const elMf = document.getElementById(`ds-out-${prefix}-mf`);
    const elMm = document.getElementById(`ds-out-${prefix}-mm`);
    const elMa = document.getElementById(`ds-out-${prefix}-ma`);
    const elQm = document.getElementById(`ds-out-${prefix}-qm`);

    if(elMf) elMf.textContent = mamf > 0 ? mamf.toFixed(3) : "0.000";
    if(elMm) elMm.textContent = mode === "6" ? (meanMid > 0 ? meanMid.toFixed(3) : "0.000") : "-";
    if(elMa) elMa.textContent = mom > 0 ? mom.toFixed(3) : "0.000";
    if(elQm) elQm.textContent = qm > 0 ? qm.toFixed(3) : "0.000";

    const d1 = parseFloat(document.getElementById(`ds-${prefix}-d1`)?.value) || 0;
    const v1 = parseFloat(document.getElementById(`ds-${prefix}-v1`)?.value) || 0;
    const d2 = parseFloat(document.getElementById(`ds-${prefix}-d2`)?.value) || 0;
    const v2 = parseFloat(document.getElementById(`ds-${prefix}-v2`)?.value) || 0;

    let interpolatedDisp = 0;
    if (d1 > 0 && d2 > 0 && v1 > 0 && v2 > 0 && qm > 0 && d2 !== d1) {
        interpolatedDisp = v1 + ((qm - d1) / (d2 - d1)) * (v2 - v1);
    } else if (v1 > 0) {
        interpolatedDisp = v1; 
    }

    const t1 = parseFloat(document.getElementById(`ds-${prefix}-t1`)?.value) || 0;
    const t2 = parseFloat(document.getElementById(`ds-${prefix}-t2`)?.value) || 0;
    const den = parseFloat(document.getElementById(`ds-${prefix}-den`)?.value) || 1.025;

    const netDisp = (interpolatedDisp + t1 + t2) * (den / 1.025);

    return { netDisp, qm, active: (v1 > 0 || interpolatedDisp > 0) };
}

function updateDraftSurvey() {
    const target = parseFloat(document.getElementById('ds-target')?.value) || 0;
    const dwt = parseFloat(document.getElementById('ds-dwt')?.value) || 0;

    const initial = calculateNetDisp('i');
    const inter = calculateNetDisp('m');
    const final = calculateNetDisp('f');

    let netCargo = 0;
    let activeQM = 0;

    if (final.active) {
        netCargo = final.netDisp - initial.netDisp;
        activeQM = final.qm;
    } else if (inter.active) {
        netCargo = inter.netDisp - initial.netDisp;
        activeQM = inter.qm;
    }

    if (netCargo < 0) netCargo = 0;

    const elCargo = document.getElementById('ds-out-cargo');
    const elQmFinal = document.getElementById('ds-out-qm');
    if(elCargo) elCargo.textContent = netCargo.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    if(elQmFinal) elQmFinal.textContent = activeQM.toFixed(3) + " M";

    const hud = document.getElementById('ds-hud-card');
    const labelGap = document.getElementById('ds-label-gap');
    const outGap = document.getElementById('ds-out-gap');
    const bar = document.getElementById('ds-bar');
    const pctEl = document.getElementById('ds-out-pct');
    const alertEl = document.getElementById('ds-alert');

    if(!hud) return;

    const pct = target > 0 ? (netCargo / target) * 100 : 0;
    if(pctEl) pctEl.textContent = Math.round(pct) + "%";
    if(bar) bar.style.width = Math.min(pct, 100) + "%";

    if (netCargo === 0) {
        hud.className = "bg-slate-900 p-6 rounded-2xl shadow-xl border border-slate-800 relative overflow-hidden mb-12";
        labelGap.textContent = "Menunggu Pemuatan...";
        outGap.textContent = target.toLocaleString() + " WMT";
        outGap.className = "font-mono text-2xl font-bold text-white";
        alertEl.textContent = "Masukkan data Initial dan Tabel untuk memulai.";
        alertEl.className = "text-[11px] font-bold text-slate-500";
    } else if (dwt > 0 && netCargo > dwt) {
        hud.className = "bg-red-900 p-6 rounded-2xl shadow-xl border border-red-500 relative overflow-hidden mb-12 animate-pulse";
        labelGap.textContent = "OVERLOAD (Bahaya!)";
        outGap.textContent = "+" + (netCargo - dwt).toLocaleString('en-US', {maximumFractionDigits: 2}) + " WMT";
        outGap.className = "font-mono text-2xl font-bold text-white";
        alertEl.textContent = "Muatan melebihi kapasitas DWT tongkang. Segera instruksikan bongkar!";
        alertEl.className = "text-[11px] font-bold text-red-200";
    } else if (netCargo < target) {
        hud.className = "bg-slate-900 p-6 rounded-2xl shadow-xl border border-slate-800 relative overflow-hidden mb-12";
        labelGap.textContent = "Kekurangan Muatan (Sisa)";
        outGap.textContent = (target - netCargo).toLocaleString('en-US', {maximumFractionDigits: 2}) + " WMT";
        outGap.className = "font-mono text-2xl font-bold text-amber-400";
        alertEl.textContent = `Pemuatan berjalan. Butuh sekitar ${(target - netCargo).toLocaleString('en-US', {maximumFractionDigits: 0})} WMT lagi.`;
        alertEl.className = "text-[11px] font-bold text-slate-400";
    } else {
        hud.className = "bg-emerald-900 p-6 rounded-2xl shadow-xl border border-emerald-500 relative overflow-hidden mb-12";
        labelGap.textContent = "Surplus (Lebih)";
        outGap.textContent = "+" + (netCargo - target).toLocaleString('en-US', {maximumFractionDigits: 2}) + " WMT";
        outGap.className = "font-mono text-2xl font-bold text-emerald-300";
        alertEl.textContent = "Target tercapai! Pastikan trim kapal rata sebelum berangkat.";
        alertEl.className = "text-[11px] font-bold text-emerald-100";
    }
}