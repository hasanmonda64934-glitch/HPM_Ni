/**
 * ============================================================
 * FILE 6: control-tower.js
 * FUNGSI: Logika Terpadu Control Tower (Barge Visualizer)
 * ============================================================
 */

let currentBargeTool = 'LG';
let inventoryData = {
    lg: { ni: 0, ton: 0 },
    mg: { ni: 0, ton: 0 },
    hg: { ni: 0, ton: 0 }
};

const invInputs = ['inv-lg-ni', 'inv-lg-ton', 'inv-mg-ni', 'inv-mg-ton', 'inv-hg-ni', 'inv-hg-ton'];

function syncInventory() {
    const isSync = document.getElementById('toggle-sync-taktik')?.checked;
    const statusText = document.getElementById('sync-status-text');

    if (!isSync) {
        if(statusText) {
            statusText.textContent = "OFF (Manual)";
            statusText.className = "text-[9px] font-bold text-slate-500 leading-none mt-1";
        }
        invInputs.forEach(id => {
            const el = document.getElementById(id);
            if(el) { el.readOnly = false; el.classList.remove('opacity-50', 'cursor-not-allowed'); }
        });
        updateInventoryFromManual();
        return; 
    }

    if(statusText) {
        statusText.textContent = "ON (Terhubung)";
        statusText.className = "text-[9px] font-bold text-blue-500 leading-none mt-1";
    }

    invInputs.forEach(id => {
        const el = document.getElementById(id);
        if(el) { el.readOnly = true; el.classList.add('opacity-50', 'cursor-not-allowed'); }
    });

    const lgMax = parseFloat(document.getElementById('cog-lg-max')?.value) || 0;
    const mgMin = parseFloat(document.getElementById('cog-mg-min')?.value) || 0;
    const mgMax = parseFloat(document.getElementById('cog-mg-max')?.value) || 0;
    const hgMin = parseFloat(document.getElementById('cog-hg-min')?.value) || 0;

    let buckets = { lg: {t:0, n:0}, mg: {t:0, n:0}, hg: {t:0, n:0} };
    const sourceDivs = document.querySelectorAll('[id^="source-card-"]');
    
    sourceDivs.forEach(div => {
        const id = div.id.split('-')[2];
        const ton = parseFloat(document.getElementById(`src-ton-${id}`)?.value) || 0;
        const ni = parseFloat(document.getElementById(`src-ni-${id}`)?.value) || 0;

        if (ton > 0 && ni > 0) {
            if (ni <= lgMax) { buckets.lg.t += ton; buckets.lg.n += (ton * ni); }
            else if (ni >= mgMin && ni <= mgMax) { buckets.mg.t += ton; buckets.mg.n += (ton * ni); }
            else if (ni >= hgMin) { buckets.hg.t += ton; buckets.hg.n += (ton * ni); }
        }
    });

    const avgLg = buckets.lg.t > 0 ? (buckets.lg.n / buckets.lg.t).toFixed(2) : "";
    const avgMg = buckets.mg.t > 0 ? (buckets.mg.n / buckets.mg.t).toFixed(2) : "";
    const avgHg = buckets.hg.t > 0 ? (buckets.hg.n / buckets.hg.t).toFixed(2) : "";

    document.getElementById('inv-lg-ni').value = avgLg;
    document.getElementById('inv-lg-ton').value = buckets.lg.t || "";
    document.getElementById('inv-mg-ni').value = avgMg;
    document.getElementById('inv-mg-ton').value = buckets.mg.t || "";
    document.getElementById('inv-hg-ni').value = avgHg;
    document.getElementById('inv-hg-ton').value = buckets.hg.t || "";

    updateInventoryFromManual();
}

function updateInventoryFromManual() {
    inventoryData.lg.ni = parseFloat(document.getElementById('inv-lg-ni')?.value) || 0;
    inventoryData.lg.ton = parseFloat(document.getElementById('inv-lg-ton')?.value) || 0;
    inventoryData.mg.ni = parseFloat(document.getElementById('inv-mg-ni')?.value) || 0;
    inventoryData.mg.ton = parseFloat(document.getElementById('inv-mg-ton')?.value) || 0;
    inventoryData.hg.ni = parseFloat(document.getElementById('inv-hg-ni')?.value) || 0;
    inventoryData.hg.ton = parseFloat(document.getElementById('inv-hg-ton')?.value) || 0;

    calculateBargeResults();
}

window.setBargeTool = function(type) {
    currentBargeTool = type;
    ['LG', 'MG', 'HG', 'KOSONG'].forEach(t => {
        const btn = document.getElementById('btn-tool-' + t);
        if(btn) {
            btn.classList.toggle('scale-110', t === type);
            if(t !== 'KOSONG') {
                btn.classList.toggle('border-white', t === type);
                btn.classList.toggle('border-transparent', t !== type);
            }
        }
    });
};

const gridCellsArray = [
    'grid-r1-c1','grid-r1-c2','grid-r1-c3',
    'grid-r2-c1','grid-r2-c2','grid-r2-c3',
    'grid-r3-c1','grid-r3-c2','grid-r3-c3',
    'grid-r4-c1','grid-r4-c2','grid-r4-c3'
];

function initInteractiveBarge() {
    if (!document.getElementById('hide-arrow-style')) {
        const style = document.createElement('style');
        style.id = 'hide-arrow-style';
        style.innerHTML = `
            .hide-arrows::-webkit-outer-spin-button,
            .hide-arrows::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
            .hide-arrows { -moz-appearance: textfield; }
        `;
        document.head.appendChild(style);
    }

    gridCellsArray.forEach(id => {
        const el = document.getElementById(id);
        if(!el) return;
        
        el.classList.add('relative');
        el.dataset.type = 'KOSONG'; 

        el.innerHTML = `
            <div class="cell-clicker absolute inset-0 z-0 rounded-[inherit]"></div>
            <div class="relative z-10 flex flex-col items-center w-full pointer-events-none mt-1">
                <span class="cell-label text-[10px] font-black text-slate-400 drop-shadow-md transition-colors">KOSONG</span>
            </div>
            <div class="cell-input-wrapper relative z-20 flex items-center justify-center w-full px-1 mt-0.5 hidden">
                <input type="number" class="cell-ton hide-arrows w-full max-w-[45px] bg-black/20 text-center text-[10px] font-bold text-white rounded outline-none focus:bg-black/40 focus:ring-1 focus:ring-white transition-all" value="0">
                <span class="text-[7px] text-white/90 font-bold ml-1">MT</span>
            </div>
        `;

        const clicker = el.querySelector('.cell-clicker');
        clicker.addEventListener('click', () => {
            el.dataset.type = currentBargeTool;
            updateCellVisual(el);
            calculateBargeResults();
        });

        const inputTon = el.querySelector('.cell-ton');
        inputTon.addEventListener('input', () => {
            calculateBargeResults();
        });
    });
}

function updateCellVisual(el) {
    const type = el.dataset.type;
    const label = el.querySelector('.cell-label');
    const inputWrap = el.querySelector('.cell-input-wrapper');
    const inputTon = el.querySelector('.cell-ton');

    const targetTon = parseFloat(document.getElementById('ct-target-ton')?.value) || 0;
    const baseline = Math.round(targetTon / 12);

    el.className = el.className.replace(/bg-blue-500|bg-emerald-500|bg-amber-500|bg-slate-200|dark:bg-slate-800/g, '').trim();

    if (type === 'KOSONG') {
        el.classList.add('bg-slate-200', 'dark:bg-slate-800');
        label.textContent = 'KOSONG';
        label.className = "cell-label text-[10px] font-black text-slate-400 drop-shadow-md transition-colors";
        inputWrap.classList.add('hidden');
        inputTon.value = 0;
    } else {
        const color = type === 'LG' ? 'bg-blue-500' : (type === 'MG' ? 'bg-emerald-500' : 'bg-amber-500');
        el.classList.add(color);
        label.textContent = type;
        label.className = "cell-label text-[11px] font-black text-white drop-shadow-md transition-colors";
        inputWrap.classList.remove('hidden');

        if (parseFloat(inputTon.value) === 0 || inputTon.value === "") {
            inputTon.value = baseline;
        }
    }
}

function calculateBargeResults() {
    const targetTon = parseFloat(document.getElementById('ct-target-ton')?.value) || 0;
    const targetNi = parseFloat(document.getElementById('ct-target-ni')?.value) || 0;

    let used = { lg: 0, mg: 0, hg: 0, totalCount: 0 };
    let actualLgTon = 0, actualMgTon = 0, actualHgTon = 0;
    
    gridCellsArray.forEach(id => {
        const el = document.getElementById(id);
        if(!el) return;
        const type = el.dataset.type;
        const ton = parseFloat(el.querySelector('.cell-ton')?.value) || 0;
        
        if(type !== 'KOSONG') {
            used[type.toLowerCase()]++;
            used.totalCount++;
            
            if (type === 'LG') actualLgTon += ton;
            if (type === 'MG') actualMgTon += ton;
            if (type === 'HG') actualHgTon += ton;
        }
    });

    const actualTotalTon = actualLgTon + actualMgTon + actualHgTon;
    const actualNi = actualTotalTon > 0 ? 
        ((actualLgTon * inventoryData.lg.ni) + (actualMgTon * inventoryData.mg.ni) + (actualHgTon * inventoryData.hg.ni)) / actualTotalTon : 0;

    const elActualNi = document.getElementById('ct-actual-ni');
    if(elActualNi) {
        elActualNi.textContent = actualNi.toFixed(2) + "%";
        elActualNi.className = actualNi >= targetNi ? "font-mono text-3xl font-bold text-emerald-400" : "font-mono text-3xl font-bold text-red-400";
    }
    
    const elSumLg = document.getElementById('sum-lg-mt'); if(elSumLg) elSumLg.textContent = Math.round(actualLgTon) + " MT";
    const elSumMg = document.getElementById('sum-mg-mt'); if(elSumMg) elSumMg.textContent = Math.round(actualMgTon) + " MT";
    const elSumHg = document.getElementById('sum-hg-mt'); if(elSumHg) elSumHg.textContent = Math.round(actualHgTon) + " MT";

    const badge = document.getElementById('ct-status-badge');
    const advisor = document.getElementById('advisor-text');
    let status = "MENGHITUNG...";
    let advice = "Formasi pemuatan terlihat stabil.";

    if (used.totalCount < 12) {
        status = "LOADING...";
        if(badge) badge.className = "inline-block px-3 py-1 rounded bg-slate-800 text-[10px] font-black uppercase text-slate-400";
        advice = `Lanjutkan pemuatan. Masih tersisa ${12 - used.totalCount} kotak yang kosong. Anda bisa mengubah tonase di setiap kotaknya.`;
    } 
    else if (actualLgTon > inventoryData.lg.ton || actualMgTon > inventoryData.mg.ton || actualHgTon > inventoryData.hg.ton) {
        status = "STOK OVERLIMIT";
        if(badge) badge.className = "inline-block px-3 py-1 rounded bg-red-900/30 text-[10px] font-black uppercase text-red-400 animate-pulse";
        advice = "❌ STOK KURANG: Anda mengatur tonase terlalu besar melebihi stok fisik di Inventory ETO!";
    }
    else if (actualTotalTon > 0 && actualTotalTon < targetTon * 0.95) {
        status = "MUATAN KURANG";
        if(badge) badge.className = "inline-block px-3 py-1 rounded bg-amber-900/30 text-[10px] font-black uppercase text-amber-400";
        advice = `⚠️ PERINGATAN: Formasi penuh, tapi Total Tonase (${Math.round(actualTotalTon)} MT) jauh di bawah Target Kontrak (${targetTon} MT). Silakan besarkan angka di beberapa kotak.`;
    }
    else {
        if (actualNi >= targetNi) {
            status = "LOLOS KADAR";
            if(badge) badge.className = "inline-block px-3 py-1 rounded bg-emerald-900/30 text-[10px] font-black uppercase text-emerald-400";
            advice = "✔️ PERFECT: Target Tonase & Kadar tercapai! Formasi ini siap dieksekusi oleh Loading Master.";
        } else {
            status = "REJECT / PENALTY";
            if(badge) badge.className = "inline-block px-3 py-1 rounded bg-red-900/30 text-[10px] font-black uppercase text-red-400 animate-pulse";
            
            if (used.lg > 0 && inventoryData.hg.ton >= actualHgTon + (actualTotalTon/12)) {
                advice = "⚠️ REJECT: Kadar terlalu rendah. Coba ubah warna 1 kotak LG (Biru) menjadi HG (Merah) atau perbesar volume kotak HG.";
            } else if (used.lg > 0 && inventoryData.mg.ton >= actualMgTon + (actualTotalTon/12)) {
                advice = "⚠️ REJECT: Kadar kurang. Coba ubah warna 1 kotak LG (Biru) menjadi MG (Hijau) atau perbesar volume kotak MG.";
            } else {
                advice = "⚠️ REJECT FATAL: Kadar tidak tercapai, dan stok ore kadar tinggi di ETO sudah habis. Penjualan berisiko penalty!";
            }
        }
    }
    
    if(badge) badge.textContent = status;
    if(advisor) advisor.textContent = advice;
}