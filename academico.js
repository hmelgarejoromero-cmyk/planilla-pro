/**
 * academico.js
 * Seguimiento Académico / Horario Universitario
 * Gestión de horarios de estudio y estado en tiempo real.
 */

window.Academico = (function() {
    let horarios = []; // Estructura: { workerId: 1, schedule: { "Lunes": [{start: "08:00", end: "10:00"}], ... } }
    const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

    function init() {
        const db = localStorage.getItem('sys_horarios_academicos');
        if (db) horarios = JSON.parse(db);
        renderTable();
        // Actualizar estados cada minuto para tiempo real
        setInterval(renderTable, 60000);
    }

    function guardarDB() {
        localStorage.setItem('sys_horarios_academicos', JSON.stringify(horarios));
    }

    // ================================================================
    // MODAL — OPEN / CLOSE / RENDER
    // ================================================================
    function addTimeRow(day, start = "", end = "", desc = "") {
        const container = document.getElementById(`aca-day-${day}`);
        if (!container) return;
        
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.gap = '0.5rem';
        row.style.alignItems = 'center';
        row.innerHTML = `
            <input type="time" class="form-control aca-start" style="width: 100px;" value="${start}">
            <span style="color: var(--text-muted); font-size: 0.75rem;">a</span>
            <input type="time" class="form-control aca-end" style="width: 100px;" value="${end}">
            <input type="text" class="form-control aca-desc" placeholder="Curso/Descripción" style="flex: 1; font-size: 0.85rem;" value="${desc}">
            <button class="btn btn-outline" style="padding: 0.25rem 0.5rem; color: var(--danger); border-color: var(--border);" onclick="this.parentElement.remove()">
                <i data-lucide="trash-2" style="width: 13px;"></i>
            </button>
        `;
        container.appendChild(row);
        if (window.lucide) lucide.createIcons();
    }

    function openModal(workerId = null) {
        const modal = document.getElementById('academico-modal');
        const selWorker = document.getElementById('aca-trabajador');
        const grid = document.getElementById('aca-horario-grid');
        
        // Cargar trabajadores activos
        if (window.Trabajadores) {
            const trs = window.Trabajadores.getTrabajadores().filter(t => t.estado === 'Activo');
            selWorker.innerHTML = '<option value="">-- Seleccione Trabajador --</option>';
            trs.forEach(t => {
                selWorker.innerHTML += `<option value="${t.id}">${t.nombre} ${t.apellidos}</option>`;
            });
        }

        // Limpiar/Cargar grid de horario
        grid.innerHTML = '';
        DIAS.forEach(dia => {
            grid.innerHTML += `
                <div style="display: grid; grid-template-columns: 85px 1fr; gap: 1rem; align-items: flex-start; padding: 0.75rem 0.5rem; border-bottom: 1px solid var(--border);">
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <span style="font-weight: 700; font-size: 0.8rem; color: var(--primary);">${dia}</span>
                        <button class="btn btn-outline" style="padding: 0.2rem 0.4rem; font-size: 0.65rem; width: fit-content;" onclick="window.Academico.addTimeRow('${dia}')">
                            <i data-lucide="plus" style="width: 10px;"></i> Bloque
                        </button>
                    </div>
                    <div id="aca-day-${dia}" style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <!-- Filas de tiempo aquí -->
                    </div>
                </div>
            `;
        });

        if (workerId) {
            selWorker.value = workerId;
            selWorker.disabled = true;
            // Cargar datos existentes si los hay
            const h = horarios.find(x => x.workerId == workerId);
            if (h) {
                DIAS.forEach(dia => {
                    const ranges = h.schedule[dia] || [];
                    ranges.forEach(r => addTimeRow(dia, r.start, r.end, r.desc));
                });
            } else {
                // Si no hay datos, añadir una fila vacía a cada día por conveniencia
                DIAS.forEach(dia => addTimeRow(dia));
            }
        } else {
            selWorker.disabled = false;
            selWorker.value = "";
            DIAS.forEach(dia => addTimeRow(dia));
        }

        modal.style.display = 'flex';
        if (window.lucide) lucide.createIcons();
    }

    function closeModal() {
        document.getElementById('academico-modal').style.display = 'none';
    }

    function saveSchedule() {
        const workerId = document.getElementById('aca-trabajador').value;
        if (!workerId) return Validaciones.mostrarError("Seleccione un trabajador.");

        const schedule = {};
        DIAS.forEach(dia => {
            const container = document.getElementById(`aca-day-${dia}`);
            const ranges = [];
            const rows = container.querySelectorAll('div[style*="flex"]'); // Asegurar que capturamos solo las filas de datos
            rows.forEach(row => {
                const start = row.querySelector('.aca-start')?.value;
                const end = row.querySelector('.aca-end')?.value;
                const desc = row.querySelector('.aca-desc')?.value.trim();
                if (start && end) ranges.push({ start, end, desc: desc || "Estudios" });
            });
            if (ranges.length > 0) schedule[dia] = ranges;
        });

        const idx = horarios.findIndex(h => h.workerId == workerId);
        if (idx !== -1) {
            horarios[idx].schedule = schedule;
        } else {
            horarios.push({ workerId: parseInt(workerId), schedule });
        }

        guardarDB();
        renderTable();
        closeModal();
        Validaciones.mostrarExito("Horario académico guardado.");
    }

    // ================================================================
    // CÁLCULO DE ESTADO EN TIEMPO REAL
    // ================================================================
    function getStatus(workerId) {
        const h = horarios.find(x => x.workerId == workerId);
        if (!h || Object.keys(h.schedule).length === 0) return { label: "Sin horario registrado", color: "badge-gray" };

        const now = new Date();
        const diasSemana = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
        const hoy = diasSemana[now.getDay()];
        const horaActual = now.getHours().toString().padStart(2, '0') + ":" + now.getMinutes().toString().padStart(2, '0');

        const scheduleHoy = h.schedule[hoy] || [];
        
        // 1. ¿Está en clase ahora?
        const enClase = scheduleHoy.find(r => horaActual >= r.start && horaActual <= r.end);
        if (enClase) return { label: `En clases: ${enClase.desc || 'Estudios'}`, color: "badge-red" };

        // 2. ¿Próxima clase hoy?
        const proxima = scheduleHoy.find(r => r.start > horaActual);
        if (proxima) return { label: `Próxima clase: ${proxima.start} (${proxima.desc || 'Estudios'})`, color: "badge-purple" };

        // 3. ¿Disponible?
        return { label: "Disponible", color: "badge-green" };
    }

    // ================================================================
    // RENDERING
    // ================================================================
    function renderTable() {
        const container = document.getElementById('academico-table-container');
        if (!container) return;

        const workers = window.Trabajadores ? window.Trabajadores.getTrabajadores() : [];
        const searchTerm = document.getElementById('search-academico')?.value.toLowerCase() || "";
        const regFilter = document.getElementById('filter-academico-status')?.value || "todos";

        let html = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Trabajador</th>
                        <th>Estado Real-Time</th>
                        <th>Horario Semanal (Vista Horizontal)</th>
                        <th style="text-align:right">Acciones</th>
                    </tr>
                </thead>
                <tbody>
        `;

        workers.filter(t => t.estado === 'Activo').forEach(t => {
            // Filtro por búsqueda
            if (searchTerm && !(`${t.nombre} ${t.apellidos}`).toLowerCase().includes(searchTerm)) return;

            const h = horarios.find(x => x.workerId == t.id);
            const hasSchedule = h && Object.keys(h.schedule).length > 0;

            // Filtro por estado de registro
            if (regFilter === 'con' && !hasSchedule) return;
            if (regFilter === 'sin' && hasSchedule) return;

            const status = getStatus(t.id);
            
            let scheduleSummary = '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">';
            if (h && Object.keys(h.schedule).length > 0) {
                DIAS.forEach(dia => {
                    const ranges = h.schedule[dia] || [];
                    if (ranges.length > 0) {
                        const rangeText = ranges.map(r => `<span title="${r.desc}">${r.start}-${r.end}</span>`).join("<br>");
                        scheduleSummary += `
                            <div style="background: var(--bg-side); border: 1px solid var(--border); border-radius: 4px; padding: 0.4rem; min-width: 80px;">
                                <div style="font-size: 0.65rem; font-weight: 800; color: var(--accent); border-bottom: 1px solid var(--border); margin-bottom: 0.25rem; text-transform: uppercase;">${dia.substring(0,3)}</div>
                                <div style="font-size: 0.7rem; line-height: 1.2;">${rangeText}</div>
                            </div>
                        `;
                    }
                });
            } else {
                scheduleSummary = '<span style="color:var(--text-muted); font-size:0.75rem;">No registrado</span>';
            }
            scheduleSummary += '</div>';

            html += `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.75rem;">
                            <div style="width:32px; height:32px; border-radius:50%; background:var(--accent); color:white; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.75rem;">
                                ${t.nombre[0]}${t.apellidos[0]}
                            </div>
                            <div>
                                <div style="font-weight:600;">${t.nombre} ${t.apellidos}</div>
                                <div style="font-size:0.72rem; color:var(--text-muted);">${t.puesto || '—'}</div>
                            </div>
                        </div>
                    </td>
                    <td style="width: 200px;">
                        <span class="badge ${status.color}" style="display: block; text-align: center; white-space: normal;">${status.label}</span>
                        <div style="font-size:0.65rem; color:var(--text-muted); margin-top:0.4rem; text-align:center;">
                            <i data-lucide="clock" style="width:10px; vertical-align:middle;"></i> ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                    </td>
                    <td>${scheduleSummary}</td>
                    <td style="text-align:right">
                        <button class="btn btn-outline" style="padding:0.4rem;" onclick="window.Academico.openModal(${t.id})" title="Configurar Horario">
                            <i data-lucide="settings" style="width:15px;"></i>
                        </button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    function getScheduleForWorker(id) {
        return horarios.find(h => h.workerId == id);
    }

    return {
        init,
        openModal,
        closeModal,
        addTimeRow,
        saveSchedule,
        renderTable,
        getScheduleForWorker,
        getStatus
    };

})();
