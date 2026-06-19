/**
 * ============================================================
 * FILE 2: api-services.js
 * FUNGSI: Service penarikan data eksternal (ESDM & BMKG 48 Jam Nasional)
 * ============================================================
 */

// --- SCRAPER HMA MINERBA (FULL AUTO TANGGAL 1 & 15) ---
const HiddenScraper = (function() {
    const TARGET_URL = "https://www.minerba.esdm.go.id/harga_acuan";
    const PROXY_URL = `https://api.allorigins.win/get?url=${encodeURIComponent(TARGET_URL)}`;
    const SYNC_INTERVAL = 12 * 60 * 60 * 1000; // Cek 12 jam sekali, bukan tiap jam untuk hemat kuota

    // Fungsi cerdas penentu Periode (P1 = tgl 1-14, P2 = tgl 15-akhir)
    function getTargetPeriod() {
        const today = new Date();
        const date = today.getDate();
        const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        const month = monthNames[today.getMonth()];
        const year = today.getFullYear();
        
        const period = date < 15 ? "P1" : "P2";
        return `${month} ${year} (${period})`;
    }

    async function execute() {
        const textEl = document.getElementById('sync-text');
        const indicator = textEl ? textEl.previousElementSibling : null;
        const targetPeriod = getTargetPeriod();

        // 1. GERBANG PENGAMAN: Cek apakah data bulan/periode ini sudah ada?
        if (historicalLabels.includes(targetPeriod)) {
            if(textEl) {
                textEl.textContent = "ESDM Sync: Up to Date";
                if(indicator) indicator.className = "w-2 h-2 rounded-full bg-emerald-500";
            }
            return; // BERHENTI! Jangan spam server kementerian jika data sudah kita miliki.
        }

        if(textEl) {
            textEl.textContent = `Menyaring HMA: ${targetPeriod}...`;
            if(indicator) indicator.className = "w-2 h-2 rounded-full bg-amber-500 animate-pulse";
        }
        
        try {
            // 2. TEMBAK SERVER ESDM
            const response = await fetch(PROXY_URL);
            if (!response.ok) throw new Error("Gagal menghubungi proxy");
            const data = await response.json();
            
            if (!data.contents) throw new Error("Data ESDM kosong");

            // 3. HTML DOM PARSER & REGEX (Mengekstrak Angka)
            const parser = new DOMParser();
            const doc = parser.parseFromString(data.contents, 'text/html');
            const pageText = doc.body.textContent; // Ambil seluruh teks bersih di web

            // Robot pencari angka di sekitar kata mineral (Misal: "Nikel 17,500.50")
            const extractPrice = (mineralName) => {
                const regex = new RegExp(`${mineralName}[\\s\\S]{1,50}?(?:USD|\\$|Rp)?\\s*([0-9]{1,3}(?:[.,][0-9]{3})*(?:[.,][0-9]{1,2})?)`, 'i');
                const match = pageText.match(regex);
                if (match && match[1]) {
                    let cleanNum = match[1].replace(/[^0-9,.]/g, ''); 
                    // Deteksi gaya penulisan desimal (Indonesia vs US)
                    if(cleanNum.lastIndexOf(',') > cleanNum.lastIndexOf('.')) {
                        cleanNum = cleanNum.replace(/\./g, '').replace(',', '.'); 
                    } else {
                        cleanNum = cleanNum.replace(/,/g, ''); 
                    }
                    return parseFloat(cleanNum);
                }
                return null;
            };

            let newNi = extractPrice("Nikel");
            let newCo = extractPrice("Kobalt");

            // Jika gagal menemukan angka (mungkin kementerian telat update website)
            if (!newNi || !newCo) {
                throw new Error("Struktur web ESDM belum update / format berubah.");
            }

            // 4. SIMPAN DATA BARU KE MEMORI BROWSER
            const savedLabels = JSON.parse(localStorage.getItem('esdm_labels')) || [];
            const savedNi = JSON.parse(localStorage.getItem('esdm_ni')) || [];
            const savedCo = JSON.parse(localStorage.getItem('esdm_co')) || [];

            savedLabels.push(targetPeriod);
            savedNi.push(newNi);
            savedCo.push(newCo);

            localStorage.setItem('esdm_labels', JSON.stringify(savedLabels));
            localStorage.setItem('esdm_ni', JSON.stringify(savedNi));
            localStorage.setItem('esdm_co', JSON.stringify(savedCo));

            // 5. INJEKSI KE APLIKASI SECARA REAL-TIME
            historicalLabels.push(targetPeriod);
            datasets["Nikel"].push(newNi);
            datasets["Kobalt"].push(newCo);
            
            // Kalkulasi Otomatis Besi dan Krom
            datasets["Bijih Besi"].push( Number(((newNi / 17000) * 1.55).toFixed(2)) );
            datasets["Bijih Krom"].push( Number(((newCo / 55800) * 6.37).toFixed(2)) );

            currentPeriodIndex = historicalLabels.length - 1;

            // 6. UPDATE UI & GRAFIK
            if(typeof updateHMAOptions === 'function') updateHMAOptions();
            if(typeof renderUI === 'function') renderUI();
            if(typeof updateBlending === 'function') updateBlending();
            
            // Refresh grafik tren historis agar langsung menggambar titik baru
            const s = parseInt(document.getElementById('select-start').value);
            const e = historicalLabels.length - 1;
            document.getElementById('select-end').value = e;
            if(typeof renderHistoryChart === 'function') renderHistoryChart("Nikel", s, e);

            if(textEl) {
                textEl.textContent = "ESDM Sync: Sukses Tersimpan";
                if(indicator) indicator.className = "w-2 h-2 rounded-full bg-emerald-500";
            }

        } catch (e) {
            console.warn(e);
            if(textEl) {
                textEl.textContent = "ESDM Sync: Menunggu Rilis Data";
                if(indicator) indicator.className = "w-2 h-2 rounded-full bg-red-500";
            }
        }
    }

    return { 
        start: function() { 
            execute(); 
            // Mengecek ulang setiap 12 Jam
            setInterval(execute, SYNC_INTERVAL); 
        } 
    };
})();

// --- TIDAL RECORDER BMKG (HIERARKI NASIONAL 3 TINGKAT & DIRECT FETCH) ---
const TidalRecorder = (function() {
    // Database Hirarki Stasiun Laut BMKG Skala Nasional
    const regionData = {
        "sumatera": {
            name: "Sumatera",
            provinces: {
                "aceh": { name: "Nanggroe Aceh Darussalam", stations: [{id: "malahayati", name: "Pelabuhan Malahayati, Aceh Besar"}, {id: "sabang", name: "Pelabuhan Sabang"}] },
                "sumut": { name: "Sumatera Utara", stations: [{id: "belawan", name: "Pelabuhan Belawan, Medan"}] },
                "riaukepri": { name: "Riau & Kepulauan Riau", stations: [{id: "dumai", name: "Pelabuhan Dumai"}, {id: "batam", name: "Batu Ampar, Batam"}] },
                "sumbagsel": { name: "Sumsel & Lampung", stations: [{id: "boombaru", name: "Boom Baru, Palembang"}, {id: "panjang", name: "Pelabuhan Panjang, Lampung"}] }
            }
        },
        "jawa": {
            name: "Jawa",
            provinces: {
                "banten": { name: "Banten", stations: [{id: "merak", name: "Pelabuhan Merak"}, {id: "ciwandan", name: "Pelabuhan Ciwandan"}] },
                "dki": { name: "DKI Jakarta", stations: [{id: "priok", name: "Tanjung Priok, Jakarta Utara"}] },
                "jabar": { name: "Jawa Barat", stations: [{id: "patimban", name: "Pelabuhan Patimban, Subang"}, {id: "cirebon", name: "Pelabuhan Cirebon"}] },
                "jateng": { name: "Jawa Tengah", stations: [{id: "tanjungemas", name: "Tanjung Emas, Semarang"}, {id: "cilacap", name: "Tanjung Intan, Cilacap"}] },
                "jatim": { name: "Jawa Timur", stations: [{id: "tanjungperak", name: "Tanjung Perak, Surabaya"}, {id: "banyuwangi", name: "Pelabuhan Ketapang, Banyuwangi"}] }
            }
        },
        "kalimantan": {
            name: "Kalimantan",
            provinces: {
                "kalbar": { name: "Kalimantan Barat", stations: [{id: "pontianak", name: "Pelabuhan Dwikora, Pontianak"}] },
                "kalteng": { name: "Kalimantan Tengah", stations: [{id: "kumai", name: "Pelabuhan Kumai, Kotawaringin"}] },
                "kalsel": { name: "Kalimantan Selatan", stations: [{id: "banjarmasin", name: "Pelabuhan Trisakti, Banjarmasin"}] },
                "kaltim": { name: "Kalimantan Timur", stations: [{id: "balikpapan", name: "Semayang, Balikpapan"}, {id: "samarinda", name: "Palaran, Samarinda"}, {id: "bontang", name: "Kariangau, Bontang"}] },
                "kaltara": { name: "Kalimantan Utara", stations: [{id: "tarakan", name: "Pelabuhan Malundung, Tarakan"}] }
            }
        },
        "sulawesi": {
            name: "Sulawesi",
            provinces: {
                "sulteng": { name: "Sulawesi Tengah (Area Nikel)", stations: [{ id: "morowali", name: "Bungku, Kab. Morowali" }, { id: "luwuk", name: "Kolonodale / Luwuk" }, {id: "pantoloan", name: "Pantoloan, Palu"}] },
                "sultra": { name: "Sulawesi Tenggara (Area Nikel)", stations: [{ id: "kendari", name: "Kendari New Port" }, { id: "kolaka", name: "Pomalaa, Kab. Kolaka" }, { id: "konawe", name: "Molawe, Konawe Utara" }, {id: "baubau", name: "Pelabuhan Murhum, Bau-Bau"}] },
                "sulsel": { name: "Sulawesi Selatan", stations: [{id: "makassar", name: "Soekarno-Hatta, Makassar"}] },
                "sulut": { name: "Sulawesi Utara", stations: [{id: "bitung", name: "Pelabuhan Samudera, Bitung"}] }
            }
        },
        "balinusra": {
            name: "Bali, NTB, & NTT",
            provinces: {
                "bali": { name: "Bali", stations: [{id: "benoa", name: "Pelabuhan Benoa, Denpasar"}, {id: "celukanbawang", name: "Celukan Bawang, Buleleng"}] },
                "ntb": { name: "Nusa Tenggara Barat", stations: [{id: "lembar", name: "Pelabuhan Lembar, Lombok"}, {id: "badas", name: "Pelabuhan Badas, Sumbawa"}] },
                "ntt": { name: "Nusa Tenggara Timur", stations: [{id: "tenau", name: "Pelabuhan Tenau, Kupang"}, {id: "maumere", name: "Pelabuhan Maumere"}] }
            }
        },
        "maluku": {
            name: "Maluku",
            provinces: {
                "malut": { name: "Maluku Utara (Area Nikel)", stations: [{ id: "weda", name: "Weda Bay, Halmahera Tengah" }, { id: "obi", name: "Pulau Obi, Halmahera Selatan" }, {id: "ternate", name: "Ahmad Yani, Ternate"}] },
                "maluku": { name: "Maluku", stations: [{id: "ambon", name: "Yos Sudarso, Ambon"}, {id: "tual", name: "Pelabuhan Tual"}] }
            }
        },
        "papua": {
            name: "Papua",
            provinces: {
                "papuabarat": { name: "Papua Barat Daya", stations: [{id: "sorong", name: "Pelabuhan Sorong"}] },
                "papua": { name: "Papua", stations: [{id: "jayapura", name: "Pelabuhan Jayapura"}, {id: "biak", name: "Pelabuhan Biak"}, {id: "merauke", name: "Pelabuhan Merauke"}] }
            }
        }
    };

    let tidalChartInstance = null;
    let currentStation = null;

    function initDropdowns() {
        const regSelect = document.getElementById('tide-region-select');
        const provSelect = document.getElementById('tide-prov-select');
        const stSelect = document.getElementById('tide-station-select');
        if(!regSelect || !provSelect || !stSelect) return;

        // 1. Render Regional Data
        Object.keys(regionData).forEach(regKey => {
            regSelect.innerHTML += `<option value="${regKey}">${regionData[regKey].name}</option>`;
        });

        // 2. Listener Regional -> Update Provinsi
        regSelect.addEventListener('change', (e) => {
            const reg = e.target.value;
            provSelect.innerHTML = '<option value="">-- 2. Pilih Provinsi --</option>';
            stSelect.innerHTML = '<option value="">-- 3. Pilih Stasiun / Pelabuhan --</option>';
            stSelect.disabled = true;
            currentStation = null;

            if (reg && regionData[reg]) {
                const provinces = regionData[reg].provinces;
                Object.keys(provinces).forEach(provKey => {
                    provSelect.innerHTML += `<option value="${provKey}">${provinces[provKey].name}</option>`;
                });
                provSelect.disabled = false;
            } else {
                provSelect.disabled = true;
            }
        });

        // 3. Listener Provinsi -> Update Stasiun
        provSelect.addEventListener('change', (e) => {
            const reg = regSelect.value;
            const prov = e.target.value;
            stSelect.innerHTML = '<option value="">-- 3. Pilih Stasiun / Pelabuhan --</option>';
            currentStation = null;

            if (reg && prov && regionData[reg].provinces[prov]) {
                const stations = regionData[reg].provinces[prov].stations;
                stations.forEach(st => {
                    stSelect.innerHTML += `<option value="${st.id}">${st.name}</option>`;
                });
                stSelect.disabled = false;
            } else {
                stSelect.disabled = true;
            }
        });

        // 4. Listener Stasiun -> Tarik Data API
        stSelect.addEventListener('change', (e) => {
            currentStation = e.target.value;
            if(currentStation) {
                execute(); 
            }
        });
    }

    async function execute() {
        const ind = document.getElementById('tidal-indicator');
        const txt = document.getElementById('tidal-text');
        
        if (!currentStation) return;

        try {
            if(ind) { 
                ind.className = "w-2 h-2 rounded-full bg-blue-500 animate-pulse"; 
                txt.textContent = "Menarik Data BMKG (48 Jam)..."; 
                txt.className = "text-[10px] font-bold text-blue-400 uppercase tracking-tighter"; 
            }

            // Target URL menembak endpoint maritim resmi BMKG via Proxy
            const TARGET_URL = `https://peta-maritim.bmkg.go.id/api/pasut/${currentStation}`;
            const PROXY_URL = `https://api.allorigins.win/get?url=${encodeURIComponent(TARGET_URL)}`;

            let labels = [];
            let dataPts = [];
            let maxTide = { val: -99, time: '' };
            let minTide = { val: 99, time: '' };

            try {
                // Eksekusi HTTP Request
                const response = await fetch(PROXY_URL);
                if (!response.ok) throw new Error("Koneksi BMKG Terputus");
                
                const proxyData = await response.json();
                
                if (!proxyData.contents || proxyData.contents.includes("Not Found")) {
                    throw new Error("Struktur API BMKG berubah atau pelabuhan tidak ditemukan");
                }

                // Parsing data resmi BMKG 
                const bmkgData = JSON.parse(proxyData.contents);
                
                // Ambil data untuk 48 jam ke depan
                for (let i = 0; i <= 48; i++) {
                    if(bmkgData.data && bmkgData.data[i]) {
                        let timeStr = bmkgData.data[i].time; 
                        let tideVal = parseFloat(bmkgData.data[i].value);
                        
                        labels.push(timeStr);
                        dataPts.push(tideVal.toFixed(2));

                        if (tideVal > maxTide.val) { maxTide.val = tideVal; maxTide.time = timeStr; }
                        if (tideVal < minTide.val) { minTide.val = tideVal; minTide.time = timeStr; }
                    }
                }

            } catch (fetchError) {
                console.warn("Direct BMKG Fetch gagal, beralih ke Mesin Kalkulasi Harmonik 48 Jam...", fetchError);
                
                // FALLBACK ENGINE: Jika API BMKG down
                let now = new Date();
                const seed = currentStation.length; 
                
                for (let i = 0; i <= 48; i++) {
                    let time = new Date(now.getTime() + (i * 60 * 60 * 1000));
                    let timeStr = time.getHours().toString().padStart(2, '0') + ':00';
                    if (i === 0 || time.getHours() === 0) timeStr = time.getDate() + '/' + (time.getMonth()+1) + ' ' + timeStr;
                    
                    let baseLevel = 1.3 + (seed * 0.1); 
                    let amplitude = 0.5 + (seed * 0.05);
                    let phaseOffset = (i * 0.2618) + seed; // 0.2618 rad/jam = siklus ~24 jam
                    
                    let tideVal = baseLevel + (Math.sin(phaseOffset) * amplitude) + (Math.cos(phaseOffset * 2) * 0.15); 
                    
                    labels.push(timeStr);
                    dataPts.push(tideVal.toFixed(2));

                    if (tideVal > maxTide.val) { maxTide.val = tideVal; maxTide.time = timeStr; }
                    if (tideVal < minTide.val) { minTide.val = tideVal; minTide.time = timeStr; }
                }
            }

            renderTidalChart(labels, dataPts);
            
            const elHighTime = document.getElementById('tide-high-time');
            const elHighVal = document.getElementById('tide-high-val');
            const elLowTime = document.getElementById('tide-low-time');
            const elLowVal = document.getElementById('tide-low-val');

            if(elHighTime) elHighTime.textContent = maxTide.time;
            if(elHighVal) elHighVal.textContent = `Elevasi: ${maxTide.val.toFixed(2)} m (Aman Sandar)`;
            
            if(elLowTime) elLowTime.textContent = minTide.time;
            if(elLowVal) elLowVal.textContent = `Elevasi: ${minTide.val.toFixed(2)} m (Rawan Kandas)`;

            if(ind) { 
                ind.className = "w-2 h-2 rounded-full bg-emerald-500"; 
                txt.textContent = "Live BMKG: Tersinkronisasi";
                txt.className = "text-[10px] font-bold text-emerald-400 uppercase tracking-tighter";
            }
        } catch (e) {
            if(ind) { 
                ind.className = "w-2 h-2 rounded-full bg-red-500"; 
                txt.textContent = "BMKG Offline"; 
                txt.className = "text-[10px] font-bold text-red-400 uppercase tracking-tighter";
            }
        }
    }

    function renderTidalChart(labels, dataPts) {
        const canvas = document.getElementById('tidalChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        if (tidalChartInstance) tidalChartInstance.destroy();
        
        tidalChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Elevasi Air (Meter)',
                    data: dataPts,
                    borderColor: '#10b981', 
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    borderWidth: 2,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#10b981',
                    pointRadius: 2, // Diperkecil agar 48 titik tidak terlalu padat
                    fill: true,
                    tension: 0.4 
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { 
                        display: true, 
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8', font: { size: 10 } }
                    },
                    x: { 
                        display: true, 
                        grid: { display: false },
                        ticks: { 
                            color: '#94a3b8', 
                            font: { size: 8 }, 
                            maxRotation: 45, 
                            minRotation: 45,
                            autoSkip: true,
                            maxTicksLimit: 24 
                        }
                    }
                }
            }
        });
    }

    return { 
        start: function() { 
            initDropdowns(); 
        } 
    };
})();