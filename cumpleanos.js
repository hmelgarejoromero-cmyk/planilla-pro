
window.Cumpleanos = {
    init: function() {
        console.log('Módulo de Cumpleaños inicializado');
        this.injectUI();
        this.render();
    },

    injectUI: function() {
        const container = document.getElementById('cumpleanos-container');
        if (!container) return;

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#fef2f2; color:#dc2626"><i data-lucide="cake"></i></div>
                    <div class="kpi-info"><h4>Cumpleaños Hoy</h4><span id="kpi-cumple-hoy">0</span></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#eff6ff; color:#2563eb"><i data-lucide="calendar"></i></div>
                    <div class="kpi-info"><h4>Esta Semana</h4><span id="kpi-cumple-semana">0</span></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#fffbeb; color:#d97706"><i data-lucide="calendar-days"></i></div>
                    <div class="kpi-info"><h4>Este Mes</h4><span id="kpi-cumple-mes">0</span></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#f8fafc; color:#64748b"><i data-lucide="users"></i></div>
                    <div class="kpi-info"><h4>Total Listado</h4><span id="kpi-total-cumple">0</span></div>
                </div>
            </div>

            <div class="card" style="margin-top:1.5rem; padding:0;">
                <div style="padding:1.25rem 1.5rem; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                    <div style="display:flex; gap:0.75rem; flex:1; min-width:300px;">
                        <input type="text" id="search-cumpleanos" class="form-control" placeholder="Buscar por nombre o DNI..." onkeyup="window.Cumpleanos.filterTable()">
                        <select id="filter-categoria-cumple" class="form-control" style="width:140px;" onchange="window.Cumpleanos.filterTable()">
                            <option value="todos">Todas las cat.</option>
                            <option value="4ta">4ta Categoría</option>
                            <option value="5ta">5ta Categoría</option>
                        </select>
                        <select id="filter-mes-cumple" class="form-control" style="width:140px;" onchange="window.Cumpleanos.filterTable()">
                            <option value="todos">Todos los meses</option>
                            <option value="0">Enero</option><option value="1">Febrero</option><option value="2">Marzo</option>
                            <option value="3">Abril</option><option value="4">Mayo</option><option value="5">Junio</option>
                            <option value="6">Julio</option><option value="7">Agosto</option><option value="8">Septiembre</option>
                            <option value="9">Octubre</option><option value="10">Noviembre</option><option value="11">Diciembre</option>
                        </select>
                    </div>
                    <button class="btn btn-outline" onclick="window.Cumpleanos.exportToExcel()">
                        <i data-lucide="download"></i> Exportar Lista
                    </button>
                </div>
                <div style="overflow-x:auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Documento</th>
                                <th>Nombre Completo</th>
                                <th>Ubicación</th>
                                <th>Categoría</th>
                                <th>Área / Puesto</th>
                                <th>Fecha Nac.</th>
                                <th>Día Cumple</th>
                                <th>Faltan</th>
                                <th>Edad</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody id="tabla-cumpleanos"></tbody>
                    </table>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    render: function() {
        const trabajadores = JSON.parse(localStorage.getItem('sys_trabajadores')) || [];
        
        // Filtro base: Activos y con fecha de nacimiento
        // Nota: En este sistema, el 'regimen' determina la categoría.
        const activos = trabajadores.filter(p => {
            if (p.estado !== 'Activo' || !p.fechaNacimiento) return false;
            let reg = '';
            if (window.Catalogo && p.regimenId) {
                 const regimenItem = window.Catalogo.getById('regimenes', p.regimenId);
                 if (regimenItem) reg = (regimenItem.nombre || '').toLowerCase();
            } else {
                 reg = (p.regimen || '').toLowerCase();
            }
            return reg.includes('4ta') || reg.includes('5ta') || reg.includes('locación') || reg.includes('planilla');
        });

        const tbody = document.getElementById('tabla-cumpleanos');
        if (!tbody) return;

        const hoy = new Date();
        const lista = activos.map(p => {
            const data = this.getCumpleanosData(p, hoy);
            
            // Determinar categoría basada en el régimen
            let reg = '';
            if (window.Catalogo && p.regimenId) {
                 const regimenItem = window.Catalogo.getById('regimenes', p.regimenId);
                 if (regimenItem) reg = (regimenItem.nombre || '').toLowerCase();
            } else {
                 reg = (p.regimen || '').toLowerCase();
            }
            const es4ta = reg.includes('4ta') || reg.includes('locación');
            const categoria = es4ta ? '4ta' : '5ta';
            const areaName = (window.Catalogo && p.areaId) ? (window.Catalogo.getById('areas', p.areaId)?.nombre || p.area || '-') : (p.area || '-');

            return {
                ...p,
                categoria: categoria,
                areaName: areaName,
                edad: data.edad,
                dia: data.dia,
                mes: data.mes,
                cumple: `${data.dia.toString().padStart(2, '0')}/${(data.mes + 1).toString().padStart(2, '0')}`,
                esHoy: data.esHoy,
                fechaCumple: data.fechaCumple,
                diasFaltantes: data.diasFaltantes,
                proximoCumple: data.proximoCumpleStr
            };
        });

        // Ordenar por días faltantes
        lista.sort((a, b) => a.diasFaltantes - b.diasFaltantes);

        tbody.innerHTML = lista.map(p => {
            let rowClass = '';
            let daysLabel = `${p.diasFaltantes} días`;
            let badgeClass = 'badge-gray';

            if (p.diasFaltantes === 0) {
                rowClass = 'row-highlight-today';
                daysLabel = '¡Hoy! 🎂';
                badgeClass = 'badge-red';
            } else if (p.diasFaltantes <= 3) {
                rowClass = 'row-highlight-soon';
                badgeClass = 'badge-yellow';
            } else if (p.diasFaltantes <= 7) {
                rowClass = 'row-highlight-week';
                badgeClass = 'badge-blue';
            }

            return `
                <tr class="${rowClass}">
                    <td><span class="badge-dni">${p.documento}</span></td>
                    <td><div style="font-weight:600;">${p.nombre} ${p.apellidos}</div></td>
                    <td>
                        <div style="font-size:0.85rem;font-weight:500;" title="Dpto / Prov / Dist">
                            ${[p.departamento, p.provincia, p.distrito].filter(Boolean).join(' / ') || '—'}
                        </div>
                        <div style="font-size:0.75rem;color:var(--text-muted);" title="País">
                            ${p.lugarOrigen ? `País: ${p.lugarOrigen}` : '—'}
                        </div>
                    </td>
                    <td><span class="badge-category ${p.categoria}">${p.categoria}</span></td>
                    <td>${p.areaName}</td>
                    <td>${p.fechaNacimiento}</td>
                    <td style="font-weight:700; color:var(--primary);">${p.cumple}</td>
                    <td><span class="badge ${badgeClass}">${daysLabel}</span></td>
                    <td>${p.edad} años</td>
                    <td><span class="status-pill active">Activo</span></td>
                </tr>
            `;
        }).join('');

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:2rem; color:var(--text-muted);">No se encontraron registros activos con fecha de nacimiento.</td></tr>';
        }

        this.calcularKPIs(lista, hoy);
        if (window.lucide) lucide.createIcons();

        // Aplicamos el filtro visual para actualizar el contador inmediatamente al cargar
        setTimeout(() => this.filterTable(), 0);
    },

    getCumpleanosData: function(persona, hoy) {
        // Usar fechaNacimiento (campo real de trabajadores.js)
        const nacimiento = new Date(persona.fechaNacimiento + 'T00:00:00');
        const dia = nacimiento.getDate();
        const mes = nacimiento.getMonth();

        const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
        
        let cumpleEsteAño = new Date(hoy.getFullYear(), mes, dia);
        
        let proximoCumple = new Date(cumpleEsteAño);
        if (cumpleEsteAño < hoySinHora) {
            proximoCumple.setFullYear(hoy.getFullYear() + 1);
        }

        const diffTime = proximoCumple - hoySinHora;
        const diasFaltantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let edad = hoy.getFullYear() - nacimiento.getFullYear();
        if (hoySinHora < cumpleEsteAño) {
            // edad--; // El requerimiento dice Año actual - Año nacimiento, pero si quieres edad real actual, descomenta esto.
        }

        return {
            dia,
            mes,
            edad,
            esHoy: diasFaltantes === 0,
            fechaCumple: cumpleEsteAño,
            diasFaltantes: diasFaltantes,
            proximoCumpleStr: `${proximoCumple.getDate().toString().padStart(2, '0')}/${(proximoCumple.getMonth() + 1).toString().padStart(2, '0')}/${proximoCumple.getFullYear()}`
        };
    },

    calcularKPIs: function(lista, hoy) {
        let hoyCount = 0;
        let semanaCount = 0;
        let mesCount = 0;

        lista.forEach(p => {
            if (p.diasFaltantes === 0) hoyCount++;
            if (p.diasFaltantes <= 7) semanaCount++;
            if (p.mes === hoy.getMonth()) mesCount++;
        });

        const hoyEl = document.getElementById('kpi-cumple-hoy');
        const semEl = document.getElementById('kpi-cumple-semana');
        const mesEl = document.getElementById('kpi-cumple-mes');

        if (hoyEl) hoyEl.innerText = hoyCount;
        if (semEl) semEl.innerText = semanaCount;
        if (mesEl) mesEl.innerText = mesCount;
    },

    getNotificaciones: function(trabajadores) {
        const activos = (trabajadores || []).filter(p => p.estado === 'Activo' && p.fechaNacimiento);
        const hoy = new Date();
        const proximos = activos.map(p => {
            const data = this.getCumpleanosData(p, hoy);
            return {
                nombre: `${p.nombre} ${p.apellidos}`,
                dias: data.diasFaltantes
            };
        }).filter(p => p.dias <= 7).sort((a, b) => a.dias - b.dias);

        return proximos.map(p => {
            if (p.dias === 0) return { mensaje: `🎂 HOY ES CUMPLEAÑOS DE: ${p.nombre}` };
            if (p.dias === 1) return { mensaje: `Mañana es cumpleaño de: ${p.nombre}` };
            return { mensaje: `En ${p.dias} días es cumpleaños de: ${p.nombre}` };
        });
    },

    filterTable: function() {
        const searchTerm = document.getElementById('search-cumpleanos').value.toLowerCase();
        const categoria = document.getElementById('filter-categoria-cumple').value;
        const mes = document.getElementById('filter-mes-cumple').value;

        const rows = document.querySelectorAll('#tabla-cumpleanos tr');
        
        let countVisible = 0;

        rows.forEach(row => {
            if (row.cells.length < 2) return;

            const text = row.innerText.toLowerCase();
            const rowCat = row.cells[2].innerText;
            const rowCumple = row.cells[5].innerText; // DD/MM
            const rowMes = parseInt(rowCumple.split('/')[1]) - 1;

            const matchesSearch = text.includes(searchTerm);
            const matchesCat = categoria === 'todos' || rowCat === categoria;
            const matchesMes = mes === 'todos' || rowMes === parseInt(mes);

            if (matchesSearch && matchesCat && matchesMes) {
                row.style.display = '';
                countVisible++;
            } else {
                row.style.display = 'none';
            }
        });
        
        const totalEl = document.getElementById('kpi-total-cumple');
        if (totalEl) totalEl.innerText = `${countVisible} Personas`;
    },

    exportToExcel: function() {
        const rows = Array.from(document.querySelectorAll('#tabla-cumpleanos tr'))
            .filter(row => row.style.display !== 'none' && row.cells.length > 1);

        if (rows.length === 0) {
            alert("No hay datos para exportar.");
            return;
        }

        const headers = ["DNI / Documento", "Nombre completo", "Categoría", "Área", "Fecha de nacimiento", "Día de cumpleaños", "Días faltantes", "Edad", "Estado"];
        const data = rows.map(row => Array.from(row.cells).map(cell => cell.innerText.replace('🎂', '').trim()));

        let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; 
        csvContent += headers.join(",") + "\n";
        
        data.forEach(row => {
            csvContent += row.map(cell => `"${cell}"`).join(",") + "\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Reporte_Cumpleanos_Personal_${dateStr}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
