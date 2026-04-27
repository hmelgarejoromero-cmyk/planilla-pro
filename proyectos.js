/**
 * proyectos.js
 * Gestión de Proyectos — Asignación dinámica + métricas automáticas.
 */

window.Proyectos = (function() {
    let proyectos = [];

    const defaultProyectos = [
        {
            id: 1,
            codigo: "PRJ-001",
            nombre: "Migración a la Nube",
            tipo: "Interno",
            fechaInicio: "2025-01-15",
            fechaFinEstimada: "2025-09-30",
            fechaFinReal: "",
            equipo: []
        },
        {
            id: 2,
            codigo: "PRJ-002",
            nombre: "App Móvil de Entregas",
            tipo: "Externo",
            fechaInicio: "2025-06-01",
            fechaFinEstimada: "2026-06-01",
            fechaFinReal: "",
            equipo: []
        }
    ];

    function init() {
        const db = localStorage.getItem('sys_proyectos');
        if (db) proyectos = JSON.parse(db);
        else {
            proyectos = defaultProyectos;
            guardarDB();
        }
        injectModalTemplate();
        renderGrid();
    }

    function guardarDB() {
        localStorage.setItem('sys_proyectos', JSON.stringify(proyectos));
        if (window.updateDashboard) window.updateDashboard();
    }

    function getProyectos() { return proyectos; }

    // ─────────────────────────────────────────────────────────
    //  CÁLCULOS AUTOMÁTICOS
    // ─────────────────────────────────────────────────────────

    /**
     * Calcula el % avance basado en puestos cubiertos vs puestos con asignados.
     * Si hay equipo → (nroBloquesConPersonas / nroBloques) * 100
     * Si no hay puestos → 0
     */
    function _calcularAvance(equipo) {
        if (!equipo || equipo.length === 0) return 0;
        // Puestos únicos con al menos 1 persona
        const puestosConPersonas = new Set(equipo.map(e => e.puestoNombre)).size;
        // Si no hay puestos activos en catálogo, usamos los del equipo
        let totalPuestosActivos = puestosConPersonas;
        if (window.Catalogo) {
            const cat = window.Catalogo.getPuestos(null, true).length;
            if (cat > 0) totalPuestosActivos = cat;
        }
        const avance = Math.round((puestosConPersonas / totalPuestosActivos) * 100);
        return Math.min(avance, 100);
    }

    /**
     * Calcula estado según % avance y fechas.
     */
    function _calcularEstado(avance, fechaFinEstimada) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const fin = fechaFinEstimada ? new Date(fechaFinEstimada + 'T00:00:00') : null;
        const estaRetrasado = fin && hoy > fin && avance < 100;

        if (avance === 100) return 'Finalizado';
        if (estaRetrasado) return 'Retrasado';
        if (avance >= 81) return 'Por finalizar';
        if (avance >= 21) return 'En desarrollo';
        return 'Inicio';
    }

    /**
     * Calcula riesgo según avance esperado vs real y sobrecarga de trabajadores.
     */
    function _calcularRiesgo(avance, fechaInicio, fechaFinEstimada, equipo) {
        const hoy = new Date();
        let factorRetraso = 0;

        if (fechaInicio && fechaFinEstimada) {
            const inicio = new Date(fechaInicio + 'T00:00:00');
            const fin = new Date(fechaFinEstimada + 'T00:00:00');
            const totalMs = fin - inicio;
            const transcurridoMs = hoy - inicio;

            if (totalMs > 0 && transcurridoMs > 0) {
                const avanceEsperado = Math.min(Math.round((transcurridoMs / totalMs) * 100), 100);
                factorRetraso = avanceEsperado - avance;
            }
        }

        // Sobrecarga: trabajadores asignados a más de un proyecto activo
        let sobrecargados = 0;
        if (window.Trabajadores && equipo.length > 0) {
            const idsEquipo = equipo.map(e => e.idTrabajador);
            const proyectosActivos = proyectos.filter(p => !['Cerrado', 'Finalizado'].includes(p.estado || ''));
            idsEquipo.forEach(id => {
                const enOtros = proyectosActivos.filter(p => p.equipo.some(e => e.idTrabajador === id)).length;
                if (enOtros > 1) sobrecargados++;
            });
        }

        const pctSobrecarga = equipo.length > 0 ? (sobrecargados / equipo.length) * 100 : 0;

        if (factorRetraso > 20 || pctSobrecarga > 50) return 'Alto';
        if (factorRetraso > 10 || pctSobrecarga > 25) return 'Medio';
        return 'Bajo';
    }

    /**
     * Devuelve indicador de retraso: { label, color, icon, clase }
     */
    function _calcularIndicadorRetraso(avance, fechaFinEstimada) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        if (avance === 100) return { label: 'Completado', icon: 'check-circle', color: '#059669', bg: '#ecfdf5', border: '#6ee7b7' };

        if (!fechaFinEstimada) return { label: 'Sin fecha', icon: 'clock', color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0' };

        const fin = new Date(fechaFinEstimada + 'T00:00:00');
        const diffDias = Math.ceil((fin - hoy) / (1000 * 60 * 60 * 24));

        if (hoy > fin) return { label: `Retrasado ${Math.abs(diffDias)}d`, icon: 'alert-circle', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5' };
        if (diffDias <= 14) return { label: `Vence en ${diffDias}d`, icon: 'alert-triangle', color: '#d97706', bg: '#fffbeb', border: '#fde68a' };
        return { label: 'En tiempo', icon: 'clock', color: '#059669', bg: '#ecfdf5', border: '#6ee7b7' };
    }

    // ─────────────────────────────────────────────────────────
    //  ACTUALIZAR PANEL DE MÉTRICAS EN TIEMPO REAL (MODAL)
    // ─────────────────────────────────────────────────────────
    function recalcularEnModal() {
        // Recolectar equipo actual del DOM
        const equipoTemp = [];
        document.querySelectorAll('.puesto-bloque').forEach(bloque => {
            const puestoNombre = bloque.dataset.puesto;
            bloque.querySelectorAll('.asignado-row').forEach(row => {
                equipoTemp.push({ idTrabajador: parseInt(row.dataset.id), puestoNombre });
            });
        });

        const fechaInicio = document.getElementById('p-fecha-inicio')?.value || '';
        const fechaFin = document.getElementById('p-fecha-fin')?.value || '';

        const avance = _calcularAvance(equipoTemp);
        const estado = _calcularEstado(avance, fechaFin);
        const riesgo = _calcularRiesgo(avance, fechaInicio, fechaFin, equipoTemp);
        const indicador = _calcularIndicadorRetraso(avance, fechaFin);

        // Actualizar barra de avance
        const barFill = document.getElementById('p-avance-bar-fill');
        const barLabel = document.getElementById('p-avance-label');
        if (barFill) { barFill.style.width = avance + '%'; barFill.style.background = avance === 100 ? 'var(--success)' : (avance > 40 ? 'var(--accent)' : 'var(--warning)'); }
        if (barLabel) barLabel.innerText = avance + '%';

        // Actualizar estado
        const estadoEl = document.getElementById('p-estado-auto');
        if (estadoEl) {
            const colores = { 'Finalizado': '#059669', 'Por finalizar': '#0ea5e9', 'En desarrollo': '#2563eb', 'Inicio': '#94a3b8', 'Retrasado': '#dc2626' };
            estadoEl.innerText = estado;
            estadoEl.style.color = colores[estado] || '#64748b';
        }

        // Actualizar riesgo
        const riesgoEl = document.getElementById('p-riesgo-auto');
        if (riesgoEl) {
            const riesgoCls = { 'Bajo': 'badge-green', 'Medio': 'badge-yellow', 'Alto': 'badge-red' };
            riesgoEl.className = `badge ${riesgoCls[riesgo] || 'badge-gray'}`;
            riesgoEl.innerText = riesgo;
        }

        // Actualizar indicador de retraso
        const indEl = document.getElementById('p-indicador-retraso');
        if (indEl) {
            indEl.innerHTML = `<i data-lucide="${indicador.icon}" style="width:13px;"></i> ${indicador.label}`;
            indEl.style.cssText = `color:${indicador.color}; background:${indicador.bg}; border:1px solid ${indicador.border}; border-radius:99px; padding:0.2rem 0.65rem; font-size:0.75rem; font-weight:700; display:inline-flex; align-items:center; gap:0.35rem;`;
            if (window.lucide) lucide.createIcons();
        }

        // KPIs del equipo
        const totalTrabajadores = equipoTemp.length;
        const puestosCubiertos = new Set(equipoTemp.map(e => e.puestoNombre)).size;

        const idsEnProyecto = equipoTemp.map(e => e.idTrabajador);
        const currentId = document.getElementById('p-id')?.value;
        const proyActivos = proyectos.filter(p => p.id.toString() !== currentId && !['Cerrado', 'Finalizado'].includes(p.estado || ''));
        let enMultiples = 0, sobrecargados = 0;
        idsEnProyecto.forEach(id => {
            const pCount = proyActivos.filter(p => p.equipo.some(e => e.idTrabajador === id)).length;
            if (pCount >= 1) enMultiples++;
            if (pCount >= 2) sobrecargados++;
        });

        const setKpi = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
        setKpi('kpi-total-trabajadores', totalTrabajadores);
        setKpi('kpi-puestos-cubiertos', puestosCubiertos);
        setKpi('kpi-en-multiples', enMultiples);
        setKpi('kpi-sobrecargados', sobrecargados);
    }

    // ─────────────────────────────────────────────────────────
    //  MODAL TEMPLATE
    // ─────────────────────────────────────────────────────────
    function injectModalTemplate() {
        const html = `
            <div id="proyecto-modal" class="modal-overlay">
                <div class="modal-content" style="max-width: 780px;">
                    <div class="modal-header">
                        <h2 id="proyecto-modal-title">Ficha del Proyecto</h2>
                        <button class="close-btn" onclick="window.Proyectos.closeModal()"><i data-lucide="x"></i></button>
                    </div>

                    <div class="modal-body">
                        <input type="hidden" id="p-id">

                        <!-- ── SECCIÓN 1: Datos Generales ── -->
                        <div style="margin-bottom:1.5rem;">
                            <div class="form-grid" style="grid-template-columns: 1fr 1fr;">
                                <div class="form-group" style="grid-column: span 2">
                                    <label>Nombre del Proyecto *</label>
                                    <input type="text" id="p-nombre" class="form-control" placeholder="Ej: Sistema de Facturación" oninput="window.Proyectos.recalcularEnModal()">
                                </div>
                                <div class="form-group">
                                    <label>Tipo</label>
                                    <select id="p-tipo" class="form-control">
                                        <option>Interno</option>
                                        <option>Externo</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label>Fecha de Inicio *</label>
                                    <input type="date" id="p-fecha-inicio" class="form-control" onchange="window.Proyectos.recalcularEnModal()">
                                </div>
                                <div class="form-group">
                                    <label>Fecha Fin Estimada *</label>
                                    <input type="date" id="p-fecha-fin" class="form-control" onchange="window.Proyectos.recalcularEnModal()">
                                </div>
                                <div class="form-group">
                                    <label>Fecha Fin Real</label>
                                    <input type="date" id="p-fecha-fin-real" class="form-control">
                                </div>
                            </div>
                        </div>

                        <!-- ── SECCIÓN 2: Indicadores automáticos ── -->
                        <div style="background:#f8fafc; border:1px solid var(--border); border-radius:12px; padding:1.25rem; margin-bottom:1.5rem;">
                            <p style="font-size:0.7rem; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:1rem; letter-spacing:0.05em;">Indicadores Automáticos</p>
                            
                            <!-- % Avance -->
                            <div style="margin-bottom:1rem;">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                                    <span style="font-size:0.8rem; font-weight:600; color:var(--primary);">% Avance del Proyecto</span>
                                    <span id="p-avance-label" style="font-size:0.95rem; font-weight:800; color:var(--accent);">0%</span>
                                </div>
                                <div style="width:100%; background:var(--border); height:8px; border-radius:99px; overflow:hidden;">
                                    <div id="p-avance-bar-fill" style="height:100%; width:0%; background:var(--accent); transition:width 0.4s;"></div>
                                </div>
                                <p style="font-size:0.72rem; color:var(--text-muted); margin-top:0.3rem;">Calculado según puestos cubiertos vs puestos activos en catálogo</p>
                            </div>

                            <!-- Estado + Riesgo + Retraso en fila -->
                            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem;">
                                <div>
                                    <p style="font-size:0.72rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.35rem;">Estado</p>
                                    <span id="p-estado-auto" style="font-weight:700; font-size:0.9rem; color:#2563eb;">Inicio</span>
                                </div>
                                <div>
                                    <p style="font-size:0.72rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.35rem;">Nivel de Riesgo</p>
                                    <span id="p-riesgo-auto" class="badge badge-green">Bajo</span>
                                </div>
                                <div>
                                    <p style="font-size:0.72rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.35rem;">Plazo</p>
                                    <span id="p-indicador-retraso">—</span>
                                </div>
                            </div>

                            <!-- Alerta de fecha vencida -->
                            <div id="p-alerta-fecha" style="display:none; margin-top:1rem; background:#fef2f2; border:1px solid #fca5a5; border-radius:8px; padding:0.6rem 1rem; font-size:0.8rem; color:#dc2626; display:flex; align-items:center; gap:0.5rem;">
                                <i data-lucide="alert-circle" style="width:14px;"></i>
                                <span id="p-alerta-fecha-msg">La fecha fin estimada ha sido superada.</span>
                            </div>
                        </div>

                        <!-- ── SECCIÓN 3: KPIs del Equipo ── -->
                        <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:1.25rem; margin-bottom:1.5rem;">
                            <p style="font-size:0.7rem; font-weight:700; text-transform:uppercase; color:#1e40af; margin-bottom:0.75rem; letter-spacing:0.05em;">KPIs del Equipo</p>
                            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:0.75rem; text-align:center;">
                                <div style="background:white; border-radius:10px; padding:0.75rem; border:1px solid #bfdbfe;">
                                    <div id="kpi-total-trabajadores" style="font-size:1.5rem; font-weight:800; color:#1e40af;">0</div>
                                    <div style="font-size:0.7rem; color:#64748b; margin-top:0.2rem;">Trabajadores</div>
                                </div>
                                <div style="background:white; border-radius:10px; padding:0.75rem; border:1px solid #bfdbfe;">
                                    <div id="kpi-puestos-cubiertos" style="font-size:1.5rem; font-weight:800; color:#0ea5e9;">0</div>
                                    <div style="font-size:0.7rem; color:#64748b; margin-top:0.2rem;">Puestos Cubiertos</div>
                                </div>
                                <div style="background:white; border-radius:10px; padding:0.75rem; border:1px solid #bfdbfe;">
                                    <div id="kpi-en-multiples" style="font-size:1.5rem; font-weight:800; color:#d97706;">0</div>
                                    <div style="font-size:0.7rem; color:#64748b; margin-top:0.2rem;">En + proyectos</div>
                                </div>
                                <div style="background:white; border-radius:10px; padding:0.75rem; border:1px solid #fca5a5;">
                                    <div id="kpi-sobrecargados" style="font-size:1.5rem; font-weight:800; color:#dc2626;">0</div>
                                    <div style="font-size:0.7rem; color:#64748b; margin-top:0.2rem;">Sobrecargados</div>
                                </div>
                            </div>
                        </div>

                        <!-- ── SECCIÓN 4: Equipo del Proyecto ── -->
                        <div style="border-top: 1px solid var(--border); padding-top: 1.5rem;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                                <div>
                                    <h3 style="font-size:1rem; margin-bottom:0.15rem;">Equipo del Proyecto</h3>
                                    <p style="font-size:0.8rem; color:var(--text-muted);">Agrega puestos y asigna trabajadores activos</p>
                                </div>
                                <button class="btn btn-outline" style="font-size:0.85rem; padding:0.5rem 1rem;" onclick="window.Proyectos.mostrarSelectorPuesto()">
                                    <i data-lucide="plus"></i> Agregar Puesto
                                </button>
                            </div>

                            <!-- Picker emergente -->
                            <div id="puesto-picker" style="display:none; background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:1rem; margin-bottom:1rem;">
                                <label style="font-size:0.75rem; font-weight:700; color:var(--primary); text-transform:uppercase;">Selecciona un puesto</label>
                                <div style="display:flex; gap:0.75rem; margin-top:0.5rem;">
                                    <select id="puesto-select-picker" class="form-control" style="flex:1;"></select>
                                    <button class="btn btn-primary" style="padding:0.5rem 1rem;" onclick="window.Proyectos.agregarBloquePuesto()">Agregar</button>
                                    <button class="btn btn-outline" style="padding:0.5rem;" onclick="window.Proyectos.ocultarSelectorPuesto()"><i data-lucide="x"></i></button>
                                </div>
                            </div>

                            <!-- Bloques dinámicos -->
                            <div id="p-puestos-container" style="display:flex; flex-direction:column; gap:1rem;">
                                <div id="equipo-empty-msg" style="text-align:center; padding:1.5rem; border:2px dashed var(--border); border-radius:10px; color:var(--text-muted); font-size:0.85rem;">
                                    <i data-lucide="users" style="width:24px; display:block; margin:0 auto 0.5rem;"></i>
                                    Haz clic en "+ Agregar Puesto" para comenzar a armar el equipo
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="modal-footer">
                        <button class="btn btn-outline" onclick="window.Proyectos.closeModal()">Cancelar</button>
                        <button class="btn btn-primary" onclick="window.Proyectos.saveProyecto()">
                            <i data-lucide="save"></i> Guardar Proyecto
                        </button>
                    </div>
                </div>
            </div>`;
        document.getElementById('project-modal-container').innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    // ─────────────────────────────────────────────────────────
    //  ABRIR / CERRAR MODAL
    // ─────────────────────────────────────────────────────────
    function openModal(id = null) {
        // Reset
        ['p-nombre', 'p-fecha-inicio', 'p-fecha-fin', 'p-fecha-fin-real'].forEach(fId => {
            const el = document.getElementById(fId); if (el) el.value = '';
        });
        document.getElementById('p-id').value = '';
        document.getElementById('p-tipo').value = 'Interno';
        document.getElementById('puesto-picker').style.display = 'none';

        const container = document.getElementById('p-puestos-container');
        container.innerHTML = `
            <div id="equipo-empty-msg" style="text-align:center; padding:1.5rem; border:2px dashed var(--border); border-radius:10px; color:var(--text-muted); font-size:0.85rem;">
                <i data-lucide="users" style="width:24px; display:block; margin:0 auto 0.5rem;"></i>
                Haz clic en "+ Agregar Puesto" para comenzar a armar el equipo
            </div>
        `;

        _refrescarSelectorPuestos();

        if (id) {
            const prj = proyectos.find(p => p.id === id);
            if (!prj) return;
            document.getElementById('proyecto-modal-title').innerText = 'Editar Proyecto';
            document.getElementById('p-id').value = prj.id;
            document.getElementById('p-nombre').value = prj.nombre;
            document.getElementById('p-tipo').value = prj.tipo || 'Interno';
            document.getElementById('p-fecha-inicio').value = prj.fechaInicio || '';
            document.getElementById('p-fecha-fin').value = prj.fechaFinEstimada || '';
            document.getElementById('p-fecha-fin-real').value = prj.fechaFinReal || '';

            // Reconstruir equipo
            const grupos = {};
            prj.equipo.forEach(entry => {
                const key = entry.puestoNombre || 'Sin Puesto';
                if (!grupos[key]) grupos[key] = [];
                grupos[key].push(entry.idTrabajador);
            });
            Object.keys(grupos).forEach(pN => _crearBloquePuesto(pN, grupos[pN]));
        } else {
            document.getElementById('proyecto-modal-title').innerText = 'Nuevo Proyecto';
        }

        document.getElementById('proyecto-modal').style.display = 'flex';
        if (window.lucide) lucide.createIcons();

        // Recalcular al abrir
        setTimeout(() => recalcularEnModal(), 80);
    }

    function closeModal() {
        document.getElementById('proyecto-modal').style.display = 'none';
    }

    // ─────────────────────────────────────────────────────────
    //  SELECTOR DE PUESTOS
    // ─────────────────────────────────────────────────────────
    function _refrescarSelectorPuestos() {
        const sel = document.getElementById('puesto-select-picker');
        if (!sel) return;
        sel.innerHTML = '<option value="">-- Selecciona un puesto --</option>';
        if (window.Catalogo) {
            window.Catalogo.getPuestos(null, true).forEach(p => {
                sel.innerHTML += `<option value="${p.nombre}">${p.nombre}</option>`;
            });
        }
    }

    function mostrarSelectorPuesto() {
        _refrescarSelectorPuestos();
        document.getElementById('puesto-picker').style.display = 'block';
        if (window.lucide) lucide.createIcons();
    }

    function ocultarSelectorPuesto() {
        document.getElementById('puesto-picker').style.display = 'none';
    }

    function agregarBloquePuesto() {
        const sel = document.getElementById('puesto-select-picker');
        const puestoNombre = sel.value;
        if (!puestoNombre) return window.Validaciones.mostrarError('Selecciona un puesto primero.');

        const exists = document.querySelector(`.puesto-bloque[data-puesto="${CSS.escape(puestoNombre)}"]`);
        if (exists) { window.Validaciones.mostrarError(`El puesto "${puestoNombre}" ya fue agregado.`); return; }

        _crearBloquePuesto(puestoNombre, []);
        ocultarSelectorPuesto();
        recalcularEnModal();
    }

    // ─────────────────────────────────────────────────────────
    //  BLOQUES DINÁMICOS POR PUESTO
    // ─────────────────────────────────────────────────────────
    function _crearBloquePuesto(puestoNombre, selectedIds = []) {
        const emptyMsg = document.getElementById('equipo-empty-msg');
        if (emptyMsg) emptyMsg.remove();

        const container = document.getElementById('p-puestos-container');
        const bloqueId = `bloque-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        let trabajadoresActivos = [];
        if (window.Trabajadores) {
            trabajadoresActivos = window.Trabajadores.getTrabajadores().filter(w => w.estado === 'Activo');
        }

        let opcionesHtml = '<option value="">-- Selecciona trabajador --</option>';
        trabajadoresActivos.forEach(w => {
            opcionesHtml += `<option value="${w.id}">${w.nombre} ${w.apellidos} · ${w.puesto} · ${w.area || ''}</option>`;
        });

        let asignadosHtml = '';
        selectedIds.forEach(wId => {
            const w = trabajadoresActivos.find(x => x.id === wId);
            if (w) asignadosHtml += _renderAsignado(wId, w, puestoNombre, bloqueId);
        });

        const bloque = document.createElement('div');
        bloque.className = 'puesto-bloque';
        bloque.dataset.puesto = puestoNombre;
        bloque.id = bloqueId;
        bloque.innerHTML = `
            <div style="border:1px solid var(--border); border-radius:10px; overflow:hidden;">
                <div style="background:#f1f5f9; padding:0.75rem 1rem; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border);">
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                        <i data-lucide="briefcase" style="width:16px; color:var(--accent);"></i>
                        <span style="font-weight:700; font-size:0.9rem;">${puestoNombre}</span>
                        <span class="badge badge-gray asignados-badge" id="badge-${bloqueId}">0 asignados</span>
                    </div>
                    <button class="btn btn-outline" style="padding:0.25rem 0.5rem; border-color:#fca5a5; color:var(--danger); font-size:0.75rem;" onclick="window.Proyectos.eliminarBloquePuesto('${bloqueId}')">
                        <i data-lucide="trash-2" style="width:14px;"></i>
                    </button>
                </div>
                <div style="padding:1rem; background:white;">
                    <div style="display:flex; gap:0.5rem; margin-bottom:0.75rem;">
                        <select class="form-control trabajador-picker" id="picker-${bloqueId}" style="flex:1; font-size:0.85rem;">${opcionesHtml}</select>
                        <button class="btn btn-outline" style="padding:0.5rem 0.75rem; font-size:0.8rem; white-space:nowrap;" onclick="window.Proyectos.agregarTrabajador('${bloqueId}', '${puestoNombre}')">
                            <i data-lucide="user-plus" style="width:14px;"></i> Agregar
                        </button>
                    </div>
                    <div class="lista-asignados" id="lista-${bloqueId}" style="display:flex; flex-direction:column; gap:0.4rem;">${asignadosHtml}</div>
                    <div class="alertas-conflicto" id="alertas-${bloqueId}" style="margin-top:0.5rem;"></div>
                </div>
            </div>
        `;

        container.appendChild(bloque);
        if (window.lucide) lucide.createIcons();
        _updateBadge(bloqueId, selectedIds.length);

        // Verificar conflictos si viene con datos
        if (selectedIds.length > 0) _verificarConflictosBloque(bloqueId);
    }

    function _renderAsignado(wId, w, puestoNombre, bloqueId) {
        return `
            <div class="asignado-row" data-id="${wId}" data-puesto="${puestoNombre}" style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; padding:0.5rem 0.75rem; border-radius:8px; border:1px solid var(--border);">
                <div style="display:flex; align-items:center; gap:0.6rem;">
                    <div style="width:30px; height:30px; border-radius:50%; background:var(--accent); color:white; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.8rem; flex-shrink:0;">
                        ${(w.nombre || '?')[0]}
                    </div>
                    <div>
                        <div style="font-weight:600; font-size:0.85rem;">${w.nombre} ${w.apellidos}</div>
                        <div style="font-size:0.72rem; color:var(--text-muted);">${w.puesto} · ${w.area || ''}</div>
                    </div>
                </div>
                <button onclick="window.Proyectos.quitarTrabajador(this, '${bloqueId}')" style="background:none; border:none; cursor:pointer; color:#94a3b8; padding:0.2rem;" title="Quitar">
                    <i data-lucide="x" style="width:14px;"></i>
                </button>
            </div>
        `;
    }

    function _updateBadge(bloqueId, count) {
        const badge = document.getElementById(`badge-${bloqueId}`);
        if (!badge) return;
        badge.innerText = `${count} asignado${count !== 1 ? 's' : ''}`;
        badge.className = count > 0 ? 'badge badge-blue asignados-badge' : 'badge badge-gray asignados-badge';
    }

    // ─────────────────────────────────────────────────────────
    //  AGREGAR / QUITAR TRABAJADOR
    // ─────────────────────────────────────────────────────────
    function agregarTrabajador(bloqueId, puestoNombre) {
        const picker = document.getElementById(`picker-${bloqueId}`);
        const wId = parseInt(picker.value);
        if (!wId) return window.Validaciones.mostrarError('Selecciona un trabajador.');

        const lista = document.getElementById(`lista-${bloqueId}`);
        if (lista.querySelector(`.asignado-row[data-id="${wId}"]`)) {
            return window.Validaciones.mostrarError('Este trabajador ya está en este puesto.');
        }

        const todos = window.Trabajadores ? window.Trabajadores.getTrabajadores() : [];
        const w = todos.find(x => x.id === wId);
        if (!w) return;

        lista.insertAdjacentHTML('beforeend', _renderAsignado(wId, w, puestoNombre, bloqueId));
        if (window.lucide) lucide.createIcons();

        const count = lista.querySelectorAll('.asignado-row').length;
        _updateBadge(bloqueId, count);
        picker.value = '';

        _verificarConflictosBloque(bloqueId);
        recalcularEnModal();
    }

    function quitarTrabajador(btn, bloqueId) {
        btn.closest('.asignado-row').remove();
        const lista = document.getElementById(`lista-${bloqueId}`);
        const count = lista ? lista.querySelectorAll('.asignado-row').length : 0;
        _updateBadge(bloqueId, count);
        _verificarConflictosBloque(bloqueId);
        recalcularEnModal();
    }

    function eliminarBloquePuesto(bloqueId) {
        const el = document.getElementById(bloqueId);
        if (el) el.remove();
        const container = document.getElementById('p-puestos-container');
        if (container && container.querySelectorAll('.puesto-bloque').length === 0) {
            container.innerHTML = `
                <div id="equipo-empty-msg" style="text-align:center; padding:1.5rem; border:2px dashed var(--border); border-radius:10px; color:var(--text-muted); font-size:0.85rem;">
                    <i data-lucide="users" style="width:24px; display:block; margin:0 auto 0.5rem;"></i>
                    Haz clic en "+ Agregar Puesto" para comenzar a armar el equipo
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        }
        recalcularEnModal();
    }

    // ─────────────────────────────────────────────────────────
    //  CONFLICTOS CON OTROS PROYECTOS
    // ─────────────────────────────────────────────────────────
    function _verificarConflictosBloque(bloqueId) {
        const lista = document.getElementById(`lista-${bloqueId}`);
        const alertasContainer = document.getElementById(`alertas-${bloqueId}`);
        if (!lista || !alertasContainer) return;

        const currentPrjId = document.getElementById('p-id').value;
        const proyActivos = proyectos.filter(p =>
            p.id.toString() !== currentPrjId &&
            !['Cerrado', 'Finalizado', 'Pausado'].includes(p.estado || _calcularEstado(_calcularAvance(p.equipo), p.fechaFinEstimada))
        );

        let alertasHtml = '';
        lista.querySelectorAll('.asignado-row').forEach(row => {
            const wId = parseInt(row.dataset.id);
            proyActivos.forEach(p => {
                if (p.equipo.some(e => e.idTrabajador === wId)) {
                    const wNombre = row.querySelector('[style*="font-weight:600"]')?.innerText || `ID ${wId}`;
                    alertasHtml += `
                        <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:8px; padding:0.5rem 0.75rem; font-size:0.8rem; color:#c2410c; display:flex; align-items:center; gap:0.5rem; margin-bottom:0.35rem;">
                            <i data-lucide="alert-triangle" style="width:14px; flex-shrink:0;"></i>
                            <span><b>${wNombre}</b> ya está asignado en <b>"${p.nombre}"</b></span>
                        </div>
                    `;
                }
            });
        });

        alertasContainer.innerHTML = alertasHtml;
        if (window.lucide) lucide.createIcons();
    }

    // ─────────────────────────────────────────────────────────
    //  GUARDAR PROYECTO
    // ─────────────────────────────────────────────────────────
    function saveProyecto() {
        const idVal = document.getElementById('p-id').value;
        const nombre = document.getElementById('p-nombre').value.trim();
        const fechaInicio = document.getElementById('p-fecha-inicio').value;
        const fechaFin = document.getElementById('p-fecha-fin').value;

        if (!nombre) return window.Validaciones.mostrarError('El nombre del proyecto es obligatorio.');
        if (!fechaInicio) return window.Validaciones.mostrarError('La fecha de inicio es obligatoria.');
        if (!fechaFin) return window.Validaciones.mostrarError('La fecha fin estimada es obligatoria.');
        if (fechaFin <= fechaInicio) return window.Validaciones.mostrarError('La fecha fin debe ser posterior a la fecha de inicio.');

        // Recolectar equipo
        let eqArray = [];
        document.querySelectorAll('.puesto-bloque').forEach(bloque => {
            const puestoNombre = bloque.dataset.puesto;
            bloque.querySelectorAll('.asignado-row').forEach(row => {
                eqArray.push({ idTrabajador: parseInt(row.dataset.id), puestoNombre, rol: 'Asignado' });
            });
        });

        if (eqArray.length === 0) return window.Validaciones.mostrarError('El proyecto debe tener al menos un trabajador asignado.');

        // Calcular automáticamente
        const avance = _calcularAvance(eqArray);
        const estado = _calcularEstado(avance, fechaFin);
        const riesgo = _calcularRiesgo(avance, fechaInicio, fechaFin, eqArray);

        const payload = {
            id: idVal ? parseInt(idVal) : (proyectos.length ? Math.max(...proyectos.map(p => p.id)) + 1 : 1),
            codigo: idVal
                ? proyectos.find(p => p.id === parseInt(idVal))?.codigo
                : `PRJ-${String(proyectos.length + 1).padStart(3, '0')}`,
            nombre,
            tipo: document.getElementById('p-tipo').value,
            fechaInicio,
            fechaFinEstimada: fechaFin,
            fechaFinReal: document.getElementById('p-fecha-fin-real').value,
            estado,
            riesgo,
            avance,
            equipo: eqArray
        };

        if (idVal) {
            const idx = proyectos.findIndex(p => p.id === parseInt(idVal));
            proyectos[idx] = payload;
        } else {
            proyectos.push(payload);
        }

        guardarDB();
        renderGrid();
        closeModal();
        Validaciones.mostrarExito(idVal ? 'Proyecto actualizado.' : 'Proyecto creado exitosamente.');
    }

    // ─────────────────────────────────────────────────────────
    //  ELIMINAR PROYECTO
    // ─────────────────────────────────────────────────────────
    function deleteProyecto(id) {
        if (confirm('¿Eliminar este proyecto? Esta acción no se puede deshacer.')) {
            proyectos = proyectos.filter(p => p.id !== id);
            guardarDB();
            renderGrid();
        }
    }

    // ─────────────────────────────────────────────────────────
    //  GRID DE PROYECTOS
    // ─────────────────────────────────────────────────────────
    function renderGrid() {
        const container = document.getElementById('grid-proyectos');
        if (!container) return;

        let html = '';
        proyectos.forEach(p => {
            // Si el proyecto no tiene estado calculado aún, calcularlo en caliente
            const avance = p.avance !== undefined ? p.avance : _calcularAvance(p.equipo);
            const estado = p.estado || _calcularEstado(avance, p.fechaFinEstimada);
            const riesgo = p.riesgo || _calcularRiesgo(avance, p.fechaInicio, p.fechaFinEstimada, p.equipo);
            const indicador = _calcularIndicadorRetraso(avance, p.fechaFinEstimada);

            const colorAvance = avance === 100 ? 'var(--success)' : (avance > 40 ? 'var(--accent)' : 'var(--warning)');
            const estadoMap = {
                'Finalizado': 'badge-green', 'Por finalizar': 'badge-blue',
                'En desarrollo': 'badge-blue', 'Inicio': 'badge-gray',
                'Retrasado': 'badge-red', 'Pausado': 'badge-yellow', 'Cerrado': 'badge-gray'
            };
            const estadoBadge = estadoMap[estado] || 'badge-gray';

            const riesgoMap = { 'Bajo': 'badge-green', 'Medio': 'badge-yellow', 'Alto': 'badge-red' };
            const riesgoBadge = riesgoMap[riesgo] || 'badge-gray';

            // Puestos cubiertos
            const puestosResumen = {};
            p.equipo.forEach(e => {
                const key = e.puestoNombre || 'Sin puesto';
                puestosResumen[key] = (puestosResumen[key] || 0) + 1;
            });
            const puestosHtml = Object.keys(puestosResumen).map(key =>
                `<span style="font-size:0.7rem; background:#eff6ff; color:#1e40af; padding:0.2rem 0.5rem; border-radius:99px; border:1px solid #bfdbfe;">${key} <b>(${puestosResumen[key]})</b></span>`
            ).join('');

            const fechaFinStr = p.fechaFinEstimada ? `Fin: ${p.fechaFinEstimada}` : '';

            html += `
                <div class="card" style="display:flex; flex-direction:column; gap:0.85rem;">
                    <!-- Header -->
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <span class="badge badge-gray" style="font-family:monospace; font-size:0.7rem;">${p.codigo}</span>
                            <h3 style="margin-top:0.35rem; font-size:1rem; line-height:1.3;">${p.nombre}</h3>
                        </div>
                        <div style="display:flex; gap:0.4rem; flex-shrink:0;">
                            <button class="btn btn-outline" style="padding:0.3rem;" onclick="window.Proyectos.openModal(${p.id})"><i data-lucide="edit-2" style="width:14px;"></i></button>
                            <button class="btn btn-outline" style="padding:0.3rem; border-color:var(--danger); color:var(--danger);" onclick="window.Proyectos.deleteProyecto(${p.id})"><i data-lucide="trash" style="width:14px;"></i></button>
                        </div>
                    </div>

                    <!-- Badges de estado -->
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap; align-items:center;">
                        <span class="badge ${estadoBadge}">${estado}</span>
                        <span class="badge ${riesgoBadge}">Riesgo: ${riesgo}</span>
                        <span class="badge badge-gray">${p.tipo || 'Interno'}</span>
                        <span style="color:${indicador.color}; background:${indicador.bg}; border:1px solid ${indicador.border}; border-radius:99px; padding:0.15rem 0.55rem; font-size:0.68rem; font-weight:700; display:inline-flex; align-items:center; gap:0.3rem;">
                            <i data-lucide="${indicador.icon}" style="width:11px;"></i>${indicador.label}
                        </span>
                    </div>

                    <!-- Fechas -->
                    ${fechaFinStr ? `<div style="font-size:0.75rem; color:var(--text-muted);">${fechaFinStr}</div>` : ''}

                    <!-- Puestos cubiertos -->
                    ${puestosHtml ? `<div style="display:flex; flex-wrap:wrap; gap:0.3rem;">${puestosHtml}</div>` : ''}

                    <!-- Equipo y avance -->
                    <div style="display:flex; justify-content:space-between; font-size:0.8rem; align-items:center;">
                        <span style="color:var(--text-muted);">Equipo: <strong>${p.equipo.length}</strong></span>
                        <span style="font-weight:800; font-size:0.95rem; color:${colorAvance};">${avance}%</span>
                    </div>
                    <div style="width:100%; background:var(--border); height:7px; border-radius:99px; overflow:hidden;">
                        <div style="height:100%; width:${avance}%; background:${colorAvance}; transition:width 0.5s;"></div>
                    </div>
                </div>
            `;
        });

        if (proyectos.length === 0) {
            html = `<div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--text-muted);">
                <i data-lucide="folder-open" style="width:40px; margin-bottom:1rem; display:block; margin-left:auto; margin-right:auto;"></i>
                No hay proyectos registrados aún.
            </div>`;
        }

        container.innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    return {
        init,
        getProyectos,
        openModal,
        closeModal,
        saveProyecto,
        deleteProyecto,
        mostrarSelectorPuesto,
        ocultarSelectorPuesto,
        agregarBloquePuesto,
        agregarTrabajador,
        quitarTrabajador,
        eliminarBloquePuesto,
        recalcularEnModal
    };
})();
