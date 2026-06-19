/**
 * ============================================================
 * FILE 7: main.js
 * FUNGSI: Eksekusi Utama (Init), Tab Navigation, Theme & Seluruh Event Listeners
 * ============================================================
 */

function init() {
    const selK = document.getElementById('select-komoditas');
    const selS = document.getElementById('select-start');
    const selE = document.getElementById('select-end');
    
    if (!selK || !selS || !selE) return;

    Object.keys(datasets).forEach(k => selK.innerHTML += `<option value="${k}">${k}</option>`);
    historicalLabels.forEach((l, i) => { 
        selS.innerHTML += `<option value="${i}">${l}</option>`; 
        selE.innerHTML += `<option value="${i}">${l}</option>`; 
    });
    selE.value = historicalLabels.length - 1;

    if(typeof updateHMAOptions === 'function') updateHMAOptions();
    if(typeof buildInputs === 'function') buildInputs(); 
    if(typeof renderUI === 'function') renderUI(); 
    if(typeof updateSimulation === 'function') updateSimulation(); 
    
    if(typeof addSource === 'function') addSource();
    
    if(typeof updateBlending === 'function') updateBlending(); 
    if(typeof renderHistoryChart === 'function') renderHistoryChart("Nikel", 0, historicalLabels.length - 1);
    
    if(typeof HiddenScraper !== 'undefined') HiddenScraper.start();
    if(typeof TidalRecorder !== 'undefined') TidalRecorder.start();
}

// =====================================================================
// EVENT LISTENERS GLOBAL (SENSOR UI)
// =====================================================================

// 1. SYNCED TABS (DESKTOP & MOBILE)
const allTabs = document.querySelectorAll('.nav-tab, .nav-tab-mobile');
allTabs.forEach(tab => tab.addEventListener('click', (e) => {
    const targetId = e.currentTarget.dataset.target;
    
    allTabs.forEach(t => {
        t.classList.remove('active', 'text-blue-600', 'dark:text-blue-400');
        if(t.classList.contains('nav-tab-mobile')) t.classList.add('text-slate-400');
    });
    
    document.querySelectorAll(`[data-target="${targetId}"]`).forEach(t => {
        t.classList.add('active');
        if(t.classList.contains('nav-tab-mobile')) {
            t.classList.remove('text-slate-400');
            t.classList.add('text-blue-600', 'dark:text-blue-400');
        }
    });
    
    document.querySelectorAll('.tab-content').forEach(c => { c.classList.remove('block'); c.classList.add('hidden'); });
    document.getElementById(targetId).classList.replace('hidden', 'block');
    
    const sticky = document.getElementById('sticky-summary');
    if(targetId === 'view-taktik') {
        sticky.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-10');
        sticky.classList.add('opacity-100', 'translate-y-0');
    } else {
        sticky.classList.add('opacity-0', 'pointer-events-none', 'translate-y-10');
        sticky.classList.remove('opacity-100', 'translate-y-0');
    }
}));

// 2. ORE TYPE TABS (Saprolite / Limonite)
document.querySelectorAll('.ore-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
        document.querySelectorAll('.ore-tab').forEach(t => {
            t.classList.remove('bg-blue-600', 'text-white', 'shadow-sm', 'active');
            t.classList.add('text-slate-500', 'dark:text-slate-400');
        });
        e.currentTarget.classList.remove('text-slate-500', 'dark:text-slate-400');
        e.currentTarget.classList.add('bg-blue-600', 'text-white', 'shadow-sm', 'active');
        activeTab = e.currentTarget.dataset.tab;
        buildInputs(); renderUI(); updateSimulation();
    });
});

// 3. KALKULATOR HPM & GRAFIK (INI YANG HILANG SEBELUMNYA!)
document.getElementById('periode-select')?.addEventListener('change', (e) => {
    currentPeriodIndex = parseInt(e.target.value);
    renderUI(); updateSimulation(); updateBlending();
});

document.getElementById('sim-slider')?.addEventListener('input', updateSimulation);

document.getElementById('btn-generate-grafik')?.addEventListener('click', () => {
    const s = parseInt(document.getElementById('select-start').value);
    const e = parseInt(document.getElementById('select-end').value);
    if (s > e) {
        document.getElementById('error-msg').classList.remove('hidden');
    } else { 
        document.getElementById('error-msg').classList.add('hidden'); 
        renderHistoryChart(document.getElementById('select-komoditas').value, s, e); 
    }
});

// 4. TAKTIK BLENDING & SMELTER
document.getElementById('toggle-smelter')?.addEventListener('change', (e) => {
    const isActive = e.target.checked;
    const wrapper = document.getElementById('wrapper-smelter-inputs');
    const txtStatus = document.getElementById('txt-smelter-status');
    const container = document.getElementById('container-smelter');
    
    if (isActive) {
        wrapper.classList.remove('opacity-50', 'pointer-events-none');
        txtStatus.textContent = "Aktif: Blending harus lolos kriteria ini";
        txtStatus.classList.remove('text-amber-500');
        txtStatus.classList.add('text-slate-500');
        container.classList.remove('border-dashed', 'border-amber-300');
    } else {
        wrapper.classList.add('opacity-50', 'pointer-events-none');
        txtStatus.textContent = "Non-Aktif: Kalkulator mengabaikan spek smelter";
        txtStatus.classList.remove('text-slate-500');
        txtStatus.classList.add('text-amber-500', 'font-bold');
        container.classList.add('border-dashed', 'border-amber-300');
    }
    updateBlending();
});

document.getElementById('target-smelter')?.addEventListener('change', (e) => {
    const isRkef = e.target.value === 'rkef';
    document.getElementById('config-rkef').className = isRkef ? "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 block" : "hidden";
    document.getElementById('config-hpal').className = !isRkef ? "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 block" : "hidden";
    updateBlending();
});

document.getElementById('target-price-mode')?.addEventListener('change', (e) => {
    const boxManual = document.getElementById('box-price-manual');
    if (e.target.value === 'manual') {
        boxManual.classList.remove('hidden');
    } else {
        boxManual.classList.add('hidden');
    }
    updateBlending();
});

document.getElementById('target-price-manual')?.addEventListener('input', updateBlending);

const staticTargetInputs = [
    'target-kapal-ton', 'target-kapal-ni', 'target-kapal-fe', 'target-kapal-mgo', 'target-kapal-sio2', 'target-kapal-sm', 'target-kapal-mc',
    't-rkef-ni', 't-rkef-fe', 't-rkef-sm-min', 't-rkef-sm-max',
    't-hpal-ni', 't-hpal-fe-min', 't-hpal-co', 't-hpal-mgo'
];
staticTargetInputs.forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateBlending);
});

const costInputs = ['cost-mining', 'cost-barging', 'cost-pnbp'];
costInputs.forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateMarginAnalysis);
});

// 5. CONTROL TOWER
const inputIds = ['ct-target-ton', 'ct-target-ni', 'cog-lg-max', 'cog-mg-min', 'cog-mg-max', 'cog-hg-min'];
const manualInvIds = ['inv-lg-ni', 'inv-lg-ton', 'inv-mg-ni', 'inv-mg-ton', 'inv-hg-ni', 'inv-hg-ton'];

manualInvIds.forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
        if(typeof updateInventoryFromManual === 'function') updateInventoryFromManual();
    });
});

inputIds.forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
        if(typeof syncInventory === 'function') syncInventory(); 
        if(typeof calculateBargeResults === 'function') calculateBargeResults(); 
    });
});

document.getElementById('toggle-sync-taktik')?.addEventListener('change', () => {
    if(typeof syncInventory === 'function') syncInventory();
});

// 6. THEME TOGGLE
const toggleTheme = () => { document.documentElement.classList.toggle('dark'); renderUI(); };
document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
document.getElementById('theme-toggle-desk')?.addEventListener('click', toggleTheme);

// =====================================================================
// STARTUP KICKSTART
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
    if(typeof renderDraftCards === 'function') renderDraftCards(); 
    document.getElementById('ds-mode')?.addEventListener('change', () => {
        if(typeof renderDraftCards === 'function') renderDraftCards();
        if(typeof updateDraftSurvey === 'function') updateDraftSurvey();
    });
});

// =====================================================================
// MANUAL HMA ENTRY LOGIC
// =====================================================================

function openHmaModal() {
    document.getElementById('modal-manual-hma').classList.remove('hidden');
    // Auto-fill form dengan bulan dan tahun berjalan
    const today = new Date();
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    document.getElementById('man-month').value = monthNames[today.getMonth()];
    document.getElementById('man-year').value = today.getFullYear();
    document.getElementById('man-period').value = today.getDate() < 15 ? "P1" : "P2";
}

function closeHmaModal() {
    document.getElementById('modal-manual-hma').classList.add('hidden');
}

function saveManualHMA() {
    const month = document.getElementById('man-month').value;
    const year = document.getElementById('man-year').value;
    const period = document.getElementById('man-period').value;
    const niPrice = parseFloat(document.getElementById('man-ni').value);
    const coPrice = parseFloat(document.getElementById('man-co').value);

    // Validasi pencegah data kosong
    if (isNaN(niPrice) || isNaN(coPrice) || !year) {
        alert("Please fill in valid Nickel and Cobalt prices!");
        return;
    }

    const newLabel = `${month} ${year} (${period})`;

    // Ekstrak data yang ada di browser
    const savedLabels = JSON.parse(localStorage.getItem('esdm_labels')) || [];
    const savedNi = JSON.parse(localStorage.getItem('esdm_ni')) || [];
    const savedCo = JSON.parse(localStorage.getItem('esdm_co')) || [];

    const existingIndex = historicalLabels.indexOf(newLabel);
    
    if (existingIndex !== -1) {
        // Jika data bulan tersebut sudah ada, lakukan UPDATE
        datasets["Nikel"][existingIndex] = niPrice;
        datasets["Kobalt"][existingIndex] = coPrice;
        datasets["Bijih Besi"][existingIndex] = Number(((niPrice / 17000) * 1.55).toFixed(2));
        datasets["Bijih Krom"][existingIndex] = Number(((coPrice / 55800) * 6.37).toFixed(2));
        
        const lsIndex = savedLabels.indexOf(newLabel);
        if (lsIndex !== -1) {
            savedNi[lsIndex] = niPrice;
            savedCo[lsIndex] = coPrice;
        }
        alert(`Data for ${newLabel} has been successfully updated!`);
    } else {
        // Jika belum ada, tambahkan sebagai data BARU (INSERT)
        savedLabels.push(newLabel);
        savedNi.push(niPrice);
        savedCo.push(coPrice);

        historicalLabels.push(newLabel);
        datasets["Nikel"].push(niPrice);
        datasets["Kobalt"].push(coPrice);
        datasets["Bijih Besi"].push(Number(((niPrice / 17000) * 1.55).toFixed(2)));
        datasets["Bijih Krom"].push(Number(((coPrice / 55800) * 6.37).toFixed(2)));
        
        alert(`New data for ${newLabel} has been successfully added!`);
    }

    // Amankan data ke dalam browser Local Storage agar tidak hilang saat di-refresh
    localStorage.setItem('esdm_labels', JSON.stringify(savedLabels));
    localStorage.setItem('esdm_ni', JSON.stringify(savedNi));
    localStorage.setItem('esdm_co', JSON.stringify(savedCo));

    // Force sinkronisasi ke seluruh komponen UI & Kalkulator
    currentPeriodIndex = historicalLabels.length - 1;
    if(typeof updateHMAOptions === 'function') updateHMAOptions();
    if(typeof renderUI === 'function') renderUI();
    if(typeof updateBlending === 'function') updateBlending();
    
    // Perbarui panjang grafik di Dasbor Historis
    const s = parseInt(document.getElementById('select-start').value);
    const e = historicalLabels.length - 1;
    document.getElementById('select-end').value = e;
    if(typeof renderHistoryChart === 'function') renderHistoryChart("Nikel", s, e);

    closeHmaModal();
}

document.addEventListener("DOMContentLoaded", () => {
    init();
    if(typeof initInteractiveBarge === 'function') initInteractiveBarge();
    setTimeout(() => {
        if(typeof syncInventory === 'function') syncInventory();
        if(typeof calculateBargeResults === 'function') calculateBargeResults();
    }, 800); 
});