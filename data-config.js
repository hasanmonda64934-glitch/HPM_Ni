/**
 * ============================================================
 * FILE 1: data-config.js
 * FUNGSI: Variabel global, Database Historis, dan Status State
 * ============================================================
 */
const appData = {
    saprolite: { ni: 1.80, fe: 20.00, co: 0.05, cr: 1.00, mc: 30 },
    limonite:  { ni: 1.10, fe: 45.00, co: 0.10, cr: 2.00, mc: 40 },
};

const historicalLabels = ["Januari 2020","Februari 2020","Maret 2020","April 2020","Mei 2020","Juni 2020","Juli 2020","Agustus 2020","September 2020","Oktober 2020","November 2020","Desember 2020","Januari 2021","Februari 2021","Maret 2021","April 2021","Mei 2021","Juni 2021","Juli 2021","Agustus 2021","September 2021","Oktober 2021","November 2021","Desember 2021","Januari 2022","Februari 2022","Maret 2022","April 2022","Mei 2022","Juni 2022","Juli 2022","Agustus 2022","September 2022","Oktober 2022","November 2022","Desember 2022","Januari 2023","Februari 2023","Maret 2023","April 2023","Mei 2023","Juni 2023","Juli 2023","Agustus 2023","September 2023","Oktober 2023","November 2023","Desember 2023","Januari 2024","Februari 2024","Maret 2024","April 2024","Mei 2024","Juni 2024","Juli 2024","Agustus 2024","September 2024","Oktober 2024","November 2024","Desember 2024","Januari 2025","Februari 2025","Maret 2025 (P1)","Maret 2025 (P2)","April 2025 (P1)","April 2025 (P2)","Mei 2025 (P1)","Mei 2025 (P2)","Juni 2025 (P1)","Juni 2025 (P2)","Juli 2025 (P1)","Juli 2025 (P2)","Agustus 2025 (P1)","Agustus 2025 (P2)","September 2025 (P1)","September 2025 (P2)","Oktober 2025 (P1)","Oktober 2025 (P2)","November 2025 (P1)","November 2025 (P2)","Desember 2025 (P1)","Desember 2025 (P2)","Januari 2026 (P1)","Januari 2026 (P2)","Februari 2026 (P1)","Februari 2026 (P2)","Maret 2026 (P1)","Maret 2026 (P2)","April 2026 (P1)","April 2026 (P2)"];
const datasets = {
    "Nikel": [13875.68,14029.72,12994.57,12301.19,11347.68,12085.1,12595.68,13004.6,13921.87,15059.57,14732.1,15646.7,16541.57,17434.05,18210.39,17251.6,16301.95,17322.48,17650.95,18356.86,19239.26,19499.7,18951.82,19829.35,20189.75,21113.75,23537.05,35995.3,33415.75,30048.81,27414.47,22504.77,22059.13,22081.25,22374.77,23907.73,27482.62,28444.5,27860,24227,23278.57,23317,21376.75,20663.86,20827.73,20190,18563.64,17653.33,16368.86,16151,16021.67,17424.52,17472.38,18962.11,18823.86,16812.73,15908.1,16175.23,17072.14,15822.95,15660,15276.11,15276.33,15534.62,16126.33,15539.69,15049.23,15415,15405,15221,14942.67,14926,15028.33,15012.67,14899.64,15000.33,15101.67,15142,15075.33,14998.67,14666.67,14599.33,14630,16426.54,17774,17670.31,17103.67,17329.23,17092.67,16933.57],
    "Kobalt": [34772.73,32361.11,33326.09,31928.57,29500,29500,29372.73,28552.5,31008.04,33150.24,33636.67,32583.26,31886.19,34765.53,43658.91,52486.75,50770.53,46020.71,43199.52,49102.14,52317.83,50793.25,53622.73,57995.22,66505.5,70178.5,70856.82,77743.75,81947,80382.86,73362.89,64670.45,49133.91,51264,51510.68,51510.45,51494.76,49931.5,42613.81,33981.75,34228.24,34493,29965,31475,32980.45,32980.71,32980.91,32997.38,31920,28696.25,28493.81,28220,28215.95,27718.68,26980.91,26628.41,26031.9,24105,24184.52,24275.45,24300,24300,21426,22890,31390,33710.63,33274.62,33260.77,33256.79,33235.33,32944,32896,32894.33,32893.33,32894.29,32897.67,33307.67,35151,42283.33,47571,48139,49112.67,52145.71,53440,55537,55838.13,55859,55857.69,55848,55852.86]
};
datasets["Bijih Besi"] = datasets["Nikel"].map(v => Number(((v / 17000) * 1.55).toFixed(2)));
datasets["Bijih Krom"] = datasets["Kobalt"].map(v => Number(((v / 55800) * 6.37).toFixed(2)));

let currentPeriodIndex = historicalLabels.length - 1; 
let activeTab = "saprolite";
let currentHpmValue = 0;
let komposisiChart = null;
let historyChartInstance = null;
let latestTotalTonase = 0;
let latestRevenue = 0;

const CF_FE = 30, CF_CO = 30, CF_CR = 10;
const cfNiNew = (ni) => 30 + ((ni - 1.6) / 0.1);
const cfNiOld = (ni) => 20 + ((ni - 1.9) / 0.1);

const getActiveHMA = () => {
    return {
        nikel: datasets["Nikel"][currentPeriodIndex],
        bijih_besi: datasets["Bijih Besi"][currentPeriodIndex],
        kobalt: datasets["Kobalt"][currentPeriodIndex],
        bijih_krom: datasets["Bijih Krom"][currentPeriodIndex]
    };
};

// =====================================================================
// PENYIMPANAN MEMORI AUTO-SCRAPE ESDM
// =====================================================================

// 1. Mengambil data baru hasil scrape dari memory browser lokal
const savedLabels = JSON.parse(localStorage.getItem('esdm_labels')) || [];
const savedNi = JSON.parse(localStorage.getItem('esdm_ni')) || [];
const savedCo = JSON.parse(localStorage.getItem('esdm_co')) || [];

// 2. Menggabungkan data historis asli (2020-2026) dengan data baru masa depan
if (savedLabels.length > 0) {
    historicalLabels.push(...savedLabels);
    datasets["Nikel"].push(...savedNi);
    datasets["Kobalt"].push(...savedCo);
    
    // Kalkulasi ulang Besi dan Krom khusus untuk data yang baru masuk
    datasets["Bijih Besi"] = datasets["Nikel"].map(v => Number(((v / 17000) * 1.55).toFixed(2)));
    datasets["Bijih Krom"] = datasets["Kobalt"].map(v => Number(((v / 55800) * 6.37).toFixed(2)));
}

// 3. Update indeks agar grafik selalu mengarah ke bulan paling mutakhir
currentPeriodIndex = historicalLabels.length - 1;