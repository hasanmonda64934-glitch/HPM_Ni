/**
 * ============================================================
 * FILE 8: map-gcp.js (REMASTERED & BUG FIXED)
 * FUNGSI: Mini Web-GIS (Digitasi, KML Attributes, Layer Manager)
 * ============================================================
 */

const MiniGIS = (function() {
    let map = null;
    let basemaps = {};
    let activeBasemap = null;
    
    let layersData = []; 
    let layerCounter = 1;
    
    let drawMode = null; 
    let drawPoints = [];
    let tempLayer = null;
    
    let isLayerManagerOpen = true;

    function initMap() {
        const container = document.getElementById('map-container');
        if (!container || map) return;

        map = L.map('map-container', { zoomControl: false }).setView([-2.5, 118.0], 5);
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

        basemaps = {
            'sat': L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 }),
            'topo': L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17 })
        };
        activeBasemap = basemaps['sat'];
        activeBasemap.addTo(map);

        setupEvents();
    }

    function setupEvents() {
        const coordHud = document.getElementById('coord-hud');
        if(coordHud) {
            map.on('mousemove', function(e) {
                coordHud.innerHTML = `Lon: ${e.latlng.lng.toFixed(5)}, Lat: ${e.latlng.lat.toFixed(5)}`;
            });
        }

        document.getElementById('basemap-selector')?.addEventListener('change', (e) => {
            map.removeLayer(activeBasemap);
            activeBasemap = basemaps[e.target.value];
            activeBasemap.addTo(map);
        });

        document.getElementById('upload-map-kml')?.addEventListener('change', handleKMLUpload);

        const btnLocation = document.getElementById('btn-my-location');
        btnLocation?.addEventListener('click', () => map.locate({setView: true, maxZoom: 16}));
        map.on('locationfound', (e) => {
            L.marker(e.latlng).addTo(map).bindPopup("Lokasi Anda").openPopup();
        });

        map.on('click', handleMapClick);
        document.getElementById('btn-export-gis')?.addEventListener('click', exportToKML);
    }

    function startDrawing(mode) {
        drawMode = mode;
        drawPoints = [];
        if (tempLayer) map.removeLayer(tempLayer);
        tempLayer = null;
        
        const hud = document.getElementById('draw-hud');
        if(hud) {
            hud.classList.remove('hidden');
            hud.classList.add('flex'); 
            document.getElementById('draw-hud-text').innerText = mode === 'marker' ? "Klik titik lokasi" : "Klik jalur, tekan Selesai";
        }
        map.doubleClickZoom.disable();
    }

    function cancelDrawing() {
        drawMode = null;
        drawPoints = [];
        if (tempLayer) map.removeLayer(tempLayer);
        tempLayer = null;
        
        const hud = document.getElementById('draw-hud');
        if(hud) {
            hud.classList.add('hidden');
            hud.classList.remove('flex');
        }
        map.doubleClickZoom.enable();
    }

    function handleMapClick(e) {
        if (!drawMode) return;

        if (drawMode === 'marker') {
            createFinalDrawing('Point', [e.latlng]);
            cancelDrawing();
            return;
        }

        drawPoints.push(e.latlng);
        if (tempLayer) map.removeLayer(tempLayer);

        if (drawMode === 'polyline') {
            tempLayer = L.polyline(drawPoints, { color: '#3b82f6', weight: 4, dashArray: '5, 5' }).addTo(map);
        } else if (drawMode === 'polygon') {
            tempLayer = L.polygon(drawPoints, { color: '#10b981', weight: 3, fillColor: '#10b981', fillOpacity: 0.2 }).addTo(map);
        }
    }

    function finishDrawing() {
        if (!drawMode || drawMode === 'marker') return;
        if (drawPoints.length < 2) {
            alert("Garis/Area minimal butuh 2 titik!");
            return;
        }
        
        const type = drawMode === 'polyline' ? 'Line' : 'Polygon';
        createFinalDrawing(type, [...drawPoints]);
        cancelDrawing();
    }

    function createFinalDrawing(type, latlngs) {
        const name = prompt(`Masukkan Nama ${type}:`, `${type} ${layerCounter}`);
        if (!name) return; 
        const desc = prompt("Masukkan Deskripsi singkat:");

        let finalLayer, infoText = "";

        if (type === 'Point') {
            finalLayer = L.marker(latlngs[0]);
            infoText = "Titik Koordinat";
        } else if (type === 'Line') {
            finalLayer = L.polyline(latlngs, { color: '#eab308', weight: 4 });
            let totalMeters = 0;
            for(let i=0; i<latlngs.length-1; i++) totalMeters += latlngs[i].distanceTo(latlngs[i+1]);
            infoText = `Panjang: ${totalMeters > 1000 ? (totalMeters/1000).toFixed(2) + ' Km' : totalMeters.toFixed(0) + ' M'}`;
        } else if (type === 'Polygon') {
            finalLayer = L.polygon(latlngs, { color: '#ec4899', weight: 3, fillColor: '#ec4899', fillOpacity: 0.3 });
            let bounds = L.latLngBounds(latlngs);
            let width = bounds.getNorthWest().distanceTo(bounds.getNorthEast());
            let height = bounds.getNorthWest().distanceTo(bounds.getSouthWest());
            let areaHa = (width * height) / 10000; 
            infoText = `Est. Luas: ~${areaHa.toFixed(2)} Ha`;
        }

        const popupHtml = `
            <div class="kml-popup-container">
                <div class="kml-popup-header bg-amber-100 text-amber-800 border-amber-200">
                    ✏️ ${name.toUpperCase()}
                </div>
                <div class="kml-popup-body">
                    <table class="kml-popup-table">
                        <tr><td class="attr-name">Tipe</td><td class="attr-val">${type}</td></tr>
                        <tr><td class="attr-name">Deskripsi</td><td class="attr-val">${desc || '-'}</td></tr>
                        <tr><td class="attr-name">Ukuran</td><td class="attr-val">${infoText}</td></tr>
                    </table>
                </div>
            </div>`;
        
        finalLayer.bindPopup(popupHtml, { className: 'kml-popup' });
        finalLayer.addTo(map);
        
        addLayerToManager({
            id: `draw_${layerCounter++}`,
            name: name,
            type: type,
            layerObj: finalLayer,
            info: infoText
        });
    }

    function handleKMLUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            parseKMLText(event.target.result, file.name);
        };
        reader.readAsText(file);
    }

    function parseKMLText(kmlText, fileName) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(kmlText, "text/xml");
        let bounds = L.latLngBounds();
        let kmlGroup = L.featureGroup();

        const placemarks = xmlDoc.getElementsByTagName("Placemark");
        for (let i = 0; i < placemarks.length; i++) {
            const pm = placemarks[i];
            const nameNode = pm.getElementsByTagName("name")[0];
            const pmName = nameNode ? nameNode.textContent : `Area ${i+1}`;

            let tableRows = "";
            const extData = pm.getElementsByTagName("ExtendedData")[0];
            if (extData) {
                const simpleDatas = extData.getElementsByTagName("SimpleData");
                for(let j=0; j<simpleDatas.length; j++) {
                    let attrName = simpleDatas[j].getAttribute("name");
                    let attrVal = simpleDatas[j].textContent;
                    tableRows += `<tr><td class="attr-name">${attrName}</td><td class="attr-val">${attrVal}</td></tr>`;
                }
                const datas = extData.getElementsByTagName("Data");
                for(let j=0; j<datas.length; j++) {
                    let attrName = datas[j].getAttribute("name");
                    let valNode = datas[j].getElementsByTagName("value")[0];
                    if(valNode) tableRows += `<tr><td class="attr-name">${attrName}</td><td class="attr-val">${valNode.textContent}</td></tr>`;
                }
            } else {
                const descNode = pm.getElementsByTagName("description")[0];
                if(descNode) {
                    tableRows = `<tr><td colspan="2" class="text-xs text-slate-600">${descNode.textContent}</td></tr>`;
                }
            }

            const popupHtml = `
                <div class="kml-popup-container">
                    <div class="kml-popup-header">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                        ATRIBUT AREA KML
                    </div>
                    <div class="kml-popup-body">
                        <p class="text-[10px] font-black text-blue-600 mb-2 uppercase">${pmName}</p>
                        <table class="kml-popup-table">${tableRows || '<tr><td colspan="2" class="text-center italic text-slate-400">Tidak ada atribut data</td></tr>'}</table>
                    </div>
                </div>`;

            const polyCoords = pm.getElementsByTagName("Polygon")[0]?.getElementsByTagName("coordinates")[0];
            if (polyCoords) {
                const latlngs = parseCoords(polyCoords.textContent);
                let polygon = L.polygon(latlngs, { color: '#3b82f6', weight: 2, fillOpacity: 0.2 }).bindPopup(popupHtml, {className: 'kml-popup'});
                kmlGroup.addLayer(polygon);
                bounds.extend(polygon.getBounds());
            }

            const ptCoords = pm.getElementsByTagName("Point")[0]?.getElementsByTagName("coordinates")[0];
            if (ptCoords) {
                const pts = ptCoords.textContent.trim().split(',');
                let pt = L.marker([parseFloat(pts[1]), parseFloat(pts[0])]).bindPopup(popupHtml, {className: 'kml-popup'});
                kmlGroup.addLayer(pt);
                bounds.extend([parseFloat(pts[1]), parseFloat(pts[0])]);
            }
            
            const lineCoords = pm.getElementsByTagName("LineString")[0]?.getElementsByTagName("coordinates")[0];
            if (lineCoords) {
                const latlngs = parseCoords(lineCoords.textContent);
                let line = L.polyline(latlngs, { color: '#eab308', weight: 3 }).bindPopup(popupHtml, {className: 'kml-popup'});
                kmlGroup.addLayer(line);
                bounds.extend(line.getBounds());
            }
        }

        if (kmlGroup.getLayers().length > 0) {
            kmlGroup.addTo(map);
            map.fitBounds(bounds);
            
            addLayerToManager({
                id: `kml_${layerCounter++}`,
                name: fileName.substring(0, 15) + (fileName.length>15?'...':''),
                type: 'KML',
                layerObj: kmlGroup,
                info: `${kmlGroup.getLayers().length} Objek`
            });
        }
    }

    function parseCoords(coordString) {
        return coordString.trim().split(/\s+/).map(c => {
            const pts = c.split(',');
            return L.latLng(parseFloat(pts[1]), parseFloat(pts[0]));
        });
    }

    function toggleLayerManager() {
        isLayerManagerOpen = !isLayerManagerOpen;
        const container = document.getElementById('layer-list-container');
        const icon = document.getElementById('layer-toggle-icon');
        
        if (isLayerManagerOpen) {
            container.style.maxHeight = '50vh';
            icon.style.transform = 'rotate(0deg)';
        } else {
            container.style.maxHeight = '0px';
            icon.style.transform = 'rotate(-90deg)';
        }
    }

    function addLayerToManager(layerData) {
        layersData.push(layerData);
        renderLayerList();
    }

    function renderLayerList() {
        const listDiv = document.getElementById('layer-list');
        if (!listDiv) return;
        
        if (layersData.length === 0) {
            listDiv.innerHTML = '<p class="text-[10px] text-slate-400 text-center italic py-4">Belum ada data layer.</p>';
            return;
        }

        let html = '';
        layersData.forEach((ld, idx) => {
            let icon = ld.type === 'KML' ? '📁' : ld.type === 'Point' ? '📍' : ld.type === 'Line' ? '📏' : '🛑';
            let isVisible = map.hasLayer(ld.layerObj);
            let eyeIcon = isVisible ? '👁️' : '🕶️';
            let eyeClass = isVisible ? 'opacity-100' : 'opacity-50 grayscale';

            // KESALAHAN KEDUA DIPERBAIKI DI SINI: Memanggil MiniGIS, bukan MapGCPTool
            html += `
                <div class="flex items-center justify-between bg-white dark:bg-slate-700 p-2 rounded border border-slate-100 dark:border-slate-600 shadow-sm">
                    <div class="flex items-center gap-2 overflow-hidden">
                        <span class="text-sm">${icon}</span>
                        <div class="flex flex-col">
                            <span class="text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate w-24">${ld.name}</span>
                            <span class="text-[8px] text-slate-400">${ld.info}</span>
                        </div>
                    </div>
                    <div class="flex gap-1 shrink-0">
                        <button onclick="MiniGIS.toggleLayer(${idx})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-600 rounded transition ${eyeClass}" title="Tampil/Sembunyi">${eyeIcon}</button>
                        <button onclick="MiniGIS.deleteLayer(${idx})" class="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-red-500 transition" title="Hapus">🗑️</button>
                    </div>
                </div>`;
        });
        listDiv.innerHTML = html;
    }

    function toggleLayer(idx) {
        const ld = layersData[idx];
        if (map.hasLayer(ld.layerObj)) map.removeLayer(ld.layerObj);
        else map.addLayer(ld.layerObj);
        renderLayerList();
    }

    function deleteLayer(idx) {
        const ld = layersData[idx];
        if (map.hasLayer(ld.layerObj)) map.removeLayer(ld.layerObj);
        layersData.splice(idx, 1);
        renderLayerList();
    }

    function exportToKML() {
        const userLayers = layersData.filter(ld => ld.id.startsWith('draw_'));
        if (userLayers.length === 0) {
            alert("Belum ada data digitasi (Titik/Garis/Area) yang Anda buat. Tidak ada yang bisa diekspor.");
            return;
        }

        let kml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
        kml += `<kml xmlns="http://www.opengis.net/kml/2.2">\n<Document>\n`;
        kml += `<name>Export_NickelHub_Survey</name>\n`;

        userLayers.forEach(ld => {
            kml += `<Placemark>\n  <name>${ld.name}</name>\n  <description>${ld.info}</description>\n`;
            if (ld.type === 'Point') {
                const ll = ld.layerObj.getLatLng();
                kml += `  <Point><coordinates>${ll.lng},${ll.lat},0</coordinates></Point>\n`;
            } else if (ld.type === 'Line') {
                const lls = ld.layerObj.getLatLngs();
                const coords = lls.map(ll => `${ll.lng},${ll.lat},0`).join(' ');
                kml += `  <LineString><coordinates>${coords}</coordinates></LineString>\n`;
            } else if (ld.type === 'Polygon') {
                const lls = ld.layerObj.getLatLngs()[0]; 
                let coords = lls.map(ll => `${ll.lng},${ll.lat},0`);
                coords.push(`${lls[0].lng},${lls[0].lat},0`); 
                kml += `  <Polygon>\n    <outerBoundaryIs>\n      <LinearRing>\n        <coordinates>${coords.join(' ')}</coordinates>\n      </LinearRing>\n    </outerBoundaryIs>\n  </Polygon>\n`;
            }
            kml += `</Placemark>\n`;
        });

        kml += `</Document>\n</kml>`;

        const blob = new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Data_Lapangan_${new Date().getTime()}.kml`; 
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    function fixMapSize() {
        if (map) setTimeout(() => map.invalidateSize(), 300);
    }

    return { 
        init: initMap, 
        refresh: fixMapSize,
        startDrawing: startDrawing,
        cancelDrawing: cancelDrawing,
        finishDrawing: finishDrawing,
        toggleLayerManager: toggleLayerManager,
        toggleLayer: toggleLayer,
        deleteLayer: deleteLayer,
        exportToKML: exportToKML
    };
})();

// KESALAHAN UTAMA DIPERBAIKI DI SINI: Mendaftarkan MiniGIS dengan benar agar tidak memicu ReferenceError
window.MiniGIS = MiniGIS;

document.addEventListener("DOMContentLoaded", () => {
    MiniGIS.init();
    document.querySelectorAll('[data-target="view-maps"]').forEach(tab => {
        tab.addEventListener('click', () => MiniGIS.refresh());
    });
});