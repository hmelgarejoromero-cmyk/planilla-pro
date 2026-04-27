/**
 * operativa.js
 * Módulo: Gestión Operativa (Reestructurado a Plantillas e Instancias)
 */

window.Operativa = (function () {
    // ============================================================
    // ESTADO INTERNO Y DATOS
    // ============================================================
    const STORE_PLANS = 'sys_oper_plantillas';
    const STORE_INSTS = 'sys_oper_instancias';
    const LEGACY_STORE = 'sys_operativa_tareas';
    
    let tabActiva = 'resumen'; // resumen | instancias | plantillas | calendario | tablero
    
    const estadosOperativos = ['Pendiente', 'En proceso', 'Por revisar', 'Presentado', 'Observado', 'Subsanado', 'Finalizado', 'Vencido'];
    
    let filtros = {
        periodo: new Date().toISOString().substring(0,7),
        busqueda: '',
        estado: '',
        responsable: ''
    };

    function getPlantillas() { return JSON.parse(localStorage.getItem(STORE_PLANS)) || []; }
    function savePlantillas(L) { localStorage.setItem(STORE_PLANS, JSON.stringify(L)); }
    
    function getInstancias() { return JSON.parse(localStorage.getItem(STORE_INSTS)) || []; }
    function saveInstancias(L) { localStorage.setItem(STORE_INSTS, JSON.stringify(L)); }

    function getTrabajadoresList() {
        if (window.Trabajadores && window.Trabajadores.getTrabajadores) {
            return window.Trabajadores.getTrabajadores().filter(w => w.estado === 'Activo').map(w => w.nombre + ' ' + w.apellidos);
        }
        return [];
    }

    // ============================================================
    // MIGRACIÓN Y GENERACIÓN AUTOMÁTICA
    // ============================================================
    function init() {
        console.log("Módulo de Gestión Operativa (Recurrentes) Inicializado");
        
        // 1. Migración Legacy
        const old = localStorage.getItem(LEGACY_STORE);
        if (old) {
            const tareas = JSON.parse(old);
            let plans = getPlantillas();
            let insts = getInstancias();
            tareas.forEach(t => {
                const pId = 'pln_' + Date.now() + Math.random().toString(36).substr(2, 5);
                plans.push({
                    id: pId,
                    titulo: t.titulo,
                    descripcion: t.descripcion,
                    responsable: t.responsable,
                    prioridad: t.prioridad,
                    frecuencia: 'unica',
                    estado: 'Activa'
                });
                
                let legacyStatus = t.estado;
                if (legacyStatus === 'En Ejecución') legacyStatus = 'En proceso';
                if (!estadosOperativos.includes(legacyStatus)) legacyStatus = 'Pendiente';

                insts.push({
                    id: t.id, // conservamos ID antiguo
                    idPlantilla: pId,
                    periodo: t.fechaVencimiento ? t.fechaVencimiento.substring(0,7) : new Date().toISOString().substring(0,7),
                    titulo: t.titulo,
                    descripcion: t.descripcion,
                    responsable: t.responsable,
                    prioridad: t.prioridad,
                    fechaVencimiento: t.fechaVencimiento,
                    estado: legacyStatus,
                    notas: ''
                });
            });
            savePlantillas(plans);
            saveInstancias(insts);
            localStorage.removeItem(LEGACY_STORE);
        }

        // 2. Generación automática del mes
        generarInstanciasDelPeriodo(filtros.periodo);

        renderActiveTab();
    }

    function generarInstanciasDelPeriodo(periodoStr) {
        const plans = getPlantillas().filter(p => p.estado === 'Activa' && p.frecuencia !== 'unica');
        const insts = getInstancias();
        
        let generated = 0;
        plans.forEach(p => {
            // Verificar si para este periodo ya existe una instancia
            const exists = insts.some(i => i.idPlantilla === p.id && i.periodo === periodoStr);
            if (!exists) {
                const parts = periodoStr.split('-');
                const eom = new Date(parts[0], parts[1], 0).toISOString().split('T')[0];
                
                insts.push({
                    id: 'inst_' + Date.now() + Math.random().toString(36).substr(2,5),
                    idPlantilla: p.id,
                    periodo: periodoStr,
                    titulo: p.titulo,
                    descripcion: p.descripcion,
                    responsable: p.responsable,
                    prioridad: p.prioridad,
                    fechaVencimiento: eom, // Por defecto fin de mes
                    estado: 'Pendiente',
                    notas: ''
                });
                generated++;
            }
        });
        
        if (generated > 0) saveInstancias(insts);
    }

    // ============================================================
    // ORQUESTADOR DE VISTAS
    // ============================================================
    function switchTab(tab) {
        tabActiva = tab;
        if (tab === 'resumen') renderResumen();
        if (tab === 'instancias') renderInstancias();
        if (tab === 'plantillas') renderPlantillas();
        if (tab === 'calendario') renderCalendario();
        if (tab === 'tablero') renderTablero();
    }

    function renderActiveTab() {
        switchTab(tabActiva);
    }

    // Filtros unificados
    function buildFilterBar(incluirPeriodo = true) {
        const respList = getTrabajadoresList();
        const customResp = [...new Set(getInstancias().map(i => i.responsable).filter(r => r && !respList.includes(r)))];
        const allResp = [...respList, ...customResp];

        return `
            <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem; flex-wrap:wrap; gap:1rem;">
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
                    ${incluirPeriodo ? `
                    <div style="display:flex; align-items:center; gap:0.5rem;">
                        <label style="font-weight:600; font-size:0.85rem;">Período:</label>
                        <input type="month" class="form-control" value="${filtros.periodo}" onchange="window.Operativa.setPeriodo(this.value)">
                    </div>
                    ` : ''}
                    <input type="text" class="form-control" placeholder="Buscar..." value="${filtros.busqueda}" style="width:200px;" onkeyup="window.Operativa.setFiltro('busqueda', this.value)">
                    <select class="form-control" onchange="window.Operativa.setFiltro('estado', this.value)">
                        <option value="">Todos los estados</option>
                        ${estadosOperativos.map(e => `<option value="${e}" ${filtros.estado === e ? 'selected':''}>${e}</option>`).join('')}
                    </select>
                    <select class="form-control" onchange="window.Operativa.setFiltro('responsable', this.value)">
                        <option value="">Cualquier Responsable</option>
                        ${allResp.map(r => `<option value="${r}" ${filtros.responsable === r ? 'selected':''}>${r}</option>`).join('')}
                    </select>
                    <button class="btn btn-outline" onclick="window.Operativa.limpiarFiltros()" title="Limpiar Filtros"><i data-lucide="x"></i></button>
                </div>
            </div>
        `;
    }

    function setPeriodo(val) {
        if(val) {
            filtros.periodo = val;
            generarInstanciasDelPeriodo(val);
            renderActiveTab();
        }
    }
    function setFiltro(key, val) { filtros[key] = val; renderActiveTab(); }
    function limpiarFiltros() { 
        filtros = { periodo: filtros.periodo, busqueda: '', estado: '', responsable: '' }; 
        renderActiveTab(); 
    }

    function getFilteredInstancias() {
        return getInstancias().filter(t => {
            if (t.periodo !== filtros.periodo) return false;
            if (filtros.estado && t.estado !== filtros.estado) return false;
            if (filtros.responsable && t.responsable !== filtros.responsable) return false;
            if (filtros.busqueda) {
                const b = filtros.busqueda.toLowerCase();
                if (!`${t.titulo} ${t.descripcion} ${t.responsable}`.toLowerCase().includes(b)) return false;
            }
            return true;
        }).sort((a, b) => new Date(a.fechaVencimiento || '2099-01-01') - new Date(b.fechaVencimiento || '2099-01-01'));
    }

    // ============================================================
    // VISTA 1: RESUMEN
    // ============================================================
    function renderResumen() {
        const container = document.getElementById('operativa-resumen-container');
        if (!container) return;

        const allInst = getInstancias().filter(i => i.periodo === filtros.periodo);
        const total = allInst.length;
        const finalizadas = allInst.filter(i => i.estado === 'Finalizado').length;
        const vencidas = allInst.filter(i => isVencida(i)).length;
        const avance = total === 0 ? 0 : Math.round((finalizadas / total) * 100);

        container.innerHTML = `
            ${buildFilterBar(true)}
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-icon"><i data-lucide="layers"></i></div>
                    <div class="kpi-info">
                        <h4>Instancias este Mes</h4><span>${total}</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#ecfdf5; color:#059669"><i data-lucide="check-circle"></i></div>
                    <div class="kpi-info">
                        <h4>Finalizadas</h4><span>${finalizadas}</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#fef2f2; color:#dc2626"><i data-lucide="alert-triangle"></i></div>
                    <div class="kpi-info">
                        <h4>Vencidas</h4><span>${vencidas}</span>
                    </div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon" style="background:#f0f9ff; color:#0284c7"><i data-lucide="activity"></i></div>
                    <div class="kpi-info">
                        <h4>Avance</h4><span>${avance}%</span>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // VISTA 2: INSTANCIAS DEL PERÍODO
    // ============================================================
    function renderInstancias() {
        const container = document.getElementById('operativa-instancias-container');
        if (!container) return;

        const items = getFilteredInstancias();
        
        let html = `
            <div class="card" style="padding: 1.5rem;">
                ${buildFilterBar(true)}
                <div style="overflow-x:auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Actividad</th>
                                <th>Responsable</th>
                                <th>Límite</th>
                                <th>Prioridad</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--text-muted);">No hay instancias o no coinciden con el filtro.</td></tr>` : ''}
                            ${items.map(t => `
                                <tr style="background-color: ${t.estado === 'Finalizado' ? '#f8fafc' : 'white'}; opacity: ${t.estado === 'Finalizado' ? '0.7' : '1'};">
                                    <td style="max-width:300px;">
                                        <div style="font-weight:600; text-decoration:${t.estado==='Finalizado'?'line-through':'none'};">${t.titulo}</div>
                                        <div style="font-size:0.75rem; color:var(--text-muted); text-overflow:ellipsis; overflow:hidden;" title="${t.descripcion||''}">${t.descripcion || '—'}</div>
                                    </td>
                                    <td>
                                        <div style="display:flex; align-items:center; gap:0.5rem;">
                                            <div style="width:24px; height:24px; border-radius:50%; background:#1e293b; color:white; display:flex; align-items:center; justify-content:center; font-size:10px;">${(t.responsable||'A').substring(0,2).toUpperCase()}</div>
                                            <span style="font-size:0.85rem;">${t.responsable || 'Sin Asignar'}</span>
                                        </div>
                                    </td>
                                    <td style="font-size:0.8rem; color:${isVencida(t) ? 'var(--danger)' : 'inherit'}; font-weight:${isVencida(t)?'bold':'normal'};">
                                        ${t.fechaVencimiento || '—'}
                                    </td>
                                    <td><span class="badge ${getPrioridadBadge(t.prioridad)}">${t.prioridad}</span></td>
                                    <td>
                                        <select class="form-control" style="padding:4px; font-size:0.8rem; width:130px; background-color:${getEstadoBg(t.estado)}; color:${getEstadoColor(t.estado)}; font-weight:600;" 
                                            onchange="window.Operativa.cambiarEstadoInstancia('${t.id}', this.value)">
                                            ${estadosOperativos.map(e => `<option value="${e}" ${t.estado === e?'selected':''}>${e}</option>`).join('')}
                                        </select>
                                    </td>
                                    <td>
                                        <div style="display:flex; gap:0.5rem;">
                                            <button class="btn btn-outline" style="padding:4px;" onclick="window.Operativa.openModalInstancia('${t.id}')"><i data-lucide="edit"></i></button>
                                            <button class="btn btn-outline" style="padding:4px; color:var(--danger);" onclick="window.Operativa.eliminarInstancia('${t.id}')"><i data-lucide="trash-2"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        container.innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // VISTA 3: PLANTILLAS RECURRENTES
    // ============================================================
    function renderPlantillas() {
        const container = document.getElementById('operativa-plantillas-container');
        if (!container) return;

        const plans = getPlantillas();

        let html = `
            <div class="card" style="padding: 1.5rem;">
                <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1rem;">Gestiona las plantillas que generan tareas recurrentes. Modificar una plantilla afectará sus futuras emisiones.</p>
                <div style="overflow-x:auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Plantilla (Título)</th>
                                <th>Responsable Defecto</th>
                                <th>Frecuencia</th>
                                <th>Prioridad Defecto</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${plans.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:2rem;">No hay plantillas creadas.</td></tr>` : ''}
                            ${plans.map(p => `
                                <tr>
                                    <td style="font-weight:600;">${p.titulo}</td>
                                    <td>${p.responsable}</td>
                                    <td><span class="badge badge-blue" style="text-transform:capitalize;">${p.frecuencia}</span></td>
                                    <td>${p.prioridad}</td>
                                    <td>
                                        <span class="badge ${p.estado === 'Activa'?'badge-green':'badge-red'}">${p.estado}</span>
                                    </td>
                                    <td>
                                        <div style="display:flex; gap:0.5rem;">
                                            <button class="btn btn-outline" style="padding:4px;" onclick="window.Operativa.togglePlantilla('${p.id}')"><i data-lucide="power"></i></button>
                                            <button class="btn btn-outline" style="padding:4px;" onclick="window.Operativa.openModalPlantilla('${p.id}')"><i data-lucide="edit"></i></button>
                                            <button class="btn btn-outline" style="padding:4px; color:var(--danger);" onclick="window.Operativa.eliminarPlantilla('${p.id}')"><i data-lucide="trash-2"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        container.innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // VISTA 4 & 5: CALENDARIO Y TABLERO
    // ============================================================
    function renderCalendario() {
        const container = document.getElementById('operativa-calendario-container');
        if (!container) return;

        const tareas = getFilteredInstancias().filter(t => t.fechaVencimiento);
        tareas.sort((a,b) => new Date(a.fechaVencimiento) - new Date(b.fechaVencimiento));

        let html = `
            <div class="card" style="padding: 1.5rem;">
                ${buildFilterBar(true)}
                <div style="display:flex; flex-direction:column; gap:1rem; border-left: 2px solid var(--border); margin-left:10px; padding-left:20px;">
        `;

        tareas.forEach(t => {
            const date = new Date(t.fechaVencimiento + 'T12:00:00'); 
            html += `
                <div style="display:flex; align-items:flex-start; gap:1rem; padding:1rem; background:white; border:1px solid var(--border); border-radius:8px; position:relative; opacity:${t.estado==='Finalizado'?'0.6':'1'};">
                    <span style="position:absolute; left:-27px; top:1.5rem; width:12px; height:12px; border-radius:50%; background:${isVencida(t) ? 'var(--danger)' : (t.estado === 'Finalizado'?'var(--success)':'var(--text-muted)')}; border:2px solid white; box-shadow:0 0 0 1px var(--border);"></span>
                    
                    <div style="min-width:60px; text-align:center; line-height:1.2;">
                        <span style="font-size:1.5rem; font-weight:800; color:var(--primary);">${date.getDate()}</span><br>
                        <span style="font-size:0.7rem; text-transform:uppercase; color:var(--text-muted);">${date.toLocaleDateString('es-PE', {weekday:'short'})}</span>
                    </div>
                    <div style="flex:1;">
                        <div style="font-weight:600; font-size:1rem; margin-bottom:0.25rem;">${t.titulo}</div>
                        <div style="font-size:0.85rem; color:var(--text-muted); margin-bottom:0.5rem;">Resp: <span style="font-weight:500;">${t.responsable||'Ninguno'}</span></div>
                        <div style="display:flex; gap:0.5rem; align-items:center;">
                            <span class="badge ${getPrioridadBadge(t.prioridad)}">${t.prioridad}</span>
                            <span style="font-size:0.75rem; padding:2px 8px; border-radius:12px; background:${getEstadoBg(t.estado)}; color:${getEstadoColor(t.estado)};">${t.estado}</span>
                        </div>
                    </div>
                    <div>
                        <button class="btn btn-outline" style="padding:0.5rem;" onclick="window.Operativa.openModalInstancia('${t.id}')">Ver Detalle</button>
                    </div>
                </div>
            `;
        });

        if (tareas.length === 0) html += `<div style="padding:2rem; text-align:center; color:var(--text-muted);">No hay instancias programadas para este mes.</div>`;
        html += `</div></div>`;
        container.innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    function renderTablero() {
        const container = document.getElementById('operativa-tablero-container');
        if (!container) return;

        // Formar el top bar arriba del tablero (en un div propio antes del container de scroll)
        const items = getFilteredInstancias();

        function buildCard(t) {
            return `
                <div class="card" style="padding:1rem; margin-bottom:1rem; box-shadow:var(--shadow-sm); border-left:4px solid ${getPrioridadColor(t.prioridad)}; display:flex; flex-direction:column; gap:0.5rem; cursor:pointer;" onclick="window.Operativa.openModalInstancia('${t.id}')">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <span class="badge ${getPrioridadBadge(t.prioridad)}" style="font-size:0.65rem;">${t.prioridad}</span>
                    </div>
                    <div style="font-weight:600; font-size:0.9rem; line-height:1.3;">${t.titulo}</div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.5rem; border-top:1px solid var(--border); padding-top:0.5rem;">
                        <div style="display:flex; align-items:center; gap:0.25rem; font-size:0.75rem; color:var(--text-muted);" title="Responsable">
                            <i data-lucide="user" style="width:12px;"></i> ${(t.responsable||'N/A').split(' ')[0]}
                        </div>
                        <div style="display:flex; align-items:center; gap:0.25rem; font-size:0.7rem; font-weight:600; color:${isVencida(t) ? 'var(--danger)' : 'var(--text-muted)'};">
                            <i data-lucide="clock" style="width:12px;"></i> ${t.fechaVencimiento? t.fechaVencimiento.split('-').reverse().slice(0,2).join('/') : '—'}
                        </div>
                    </div>
                </div>
            `;
        }

        // Agrupar visualmente en 4 bloques: Pendientes, Ejecución, Observación/Revisión, Finalizados.
        const c1 = items.filter(t => ['Pendiente'].includes(t.estado));
        const c2 = items.filter(t => ['En proceso'].includes(t.estado));
        const c3 = items.filter(t => ['Por revisar', 'Presentado', 'Observado', 'Subsanado'].includes(t.estado));
        const c4 = items.filter(t => ['Finalizado', 'Vencido'].includes(t.estado));

        function buildCol(titulo, bg, color, arr) {
            return `
                <div style="flex:1; min-width:280px; background:var(--bg-main); border:1px solid var(--border); border-radius:var(--radius); display:flex; flex-direction:column;">
                    <div style="padding:1rem; background:${bg}; color:${color}; font-weight:700; display:flex; justify-content:space-between; border-bottom:1px solid var(--border);">
                        ${titulo} <span style="background:rgba(255,255,255,0.4); padding:2px 8px; border-radius:12px; font-size:0.8rem;">${arr.length}</span>
                    </div>
                    <div style="padding:1rem; flex:1; overflow-y:auto;">
                        ${arr.length === 0 ? `<div style="text-align:center; color:var(--text-muted); font-size:0.85rem; padding-top:2rem;">Sin instancias</div>` : arr.map(buildCard).join('')}
                    </div>
                </div>
            `;
        }

        const filterHtml = `<div style="width:100%; display:block; padding: 1rem; background:white; border-radius:8px; margin-bottom:1rem;">${buildFilterBar(true)}</div>`;
        
        container.parentElement.insertBefore(
            Object.assign(document.createElement('div'), { innerHTML: filterHtml, id: 'tablero-filter-bridge' }), 
            container
        );
        // Clear previous bridge if exists
        const bridges = container.parentElement.querySelectorAll('#tablero-filter-bridge');
        if(bridges.length > 1) bridges[0].remove();

        container.innerHTML = `
            ${buildCol('Pendiente', '#f1f5f9', '#475569', c1)}
            ${buildCol('En Proceso', '#e0f2fe', '#0284c7', c2)}
            ${buildCol('En Revisión', '#fef3c7', '#d97706', c3)}
            ${buildCol('Finalizados / Vencidos', '#fcfcfc', '#16a34a', c4)}
        `;
        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // MODALES (Plantillas e Instancias)
    // ============================================================
    function closeModal() {
        const m = document.getElementById('modal-operativa');
        if (m) m.remove();
    }

    // --- Modal Plantilla ---
    function openModalPlantilla(id = null, forceUnica = false) {
        const container = document.getElementById('operativa-modal-container');
        if (!container) return;

        let p = { id: '', titulo: '', descripcion: '', responsable: '', frecuencia: forceUnica ? 'unica' : 'mensual', prioridad: 'Media', estado: 'Activa' };
        if (id) {
            const found = getPlantillas().find(x => x.id === id);
            if (found) p = found;
        }

        const resOptions = getTrabajadoresList().map(r => `<option value="${r}" ${p.responsable===r?'selected':''}>${r}</option>`).join('');

        container.innerHTML = `
            <div id="modal-operativa" class="modal-overlay" style="display:flex;">
                <div class="modal-content" style="max-width: 600px;">
                    <div class="modal-header">
                        <h2>${id ? 'Editar Plantilla' : (forceUnica ? 'Nueva Tarea Única' : 'Nueva Plantilla Recurrente')}</h2>
                        <button class="close-btn" onclick="window.Operativa.closeModal()"><i data-lucide="x"></i></button>
                    </div>
                    <div class="modal-body" style="display:flex; flex-direction:column; gap:1rem;">
                        <input type="hidden" id="p-id" value="${p.id}">
                        <div class="form-group">
                            <label>Nombre de la Actividad *</label>
                            <input type="text" id="p-titulo" class="form-control" value="${p.titulo}">
                        </div>
                        <div class="form-group">
                            <label>Descripción / Protocolo</label>
                            <textarea id="p-desc" class="form-control" rows="3">${p.descripcion}</textarea>
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Frecuencia</label>
                                <select id="p-frec" class="form-control" ${forceUnica ? 'disabled' : ''}>
                                    <option value="unica" ${p.frecuencia==='unica'?'selected':''}>Única (Solo una vez)</option>
                                    <option value="semanal" ${p.frecuencia==='semanal'?'selected':''}>Semanal</option>
                                    <option value="mensual" ${p.frecuencia==='mensual'?'selected':''}>Mensual</option>
                                    <option value="anual" ${p.frecuencia==='anual'?'selected':''}>Anual</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Prioridad Defecto</label>
                                <select id="p-prioridad" class="form-control">
                                    <option value="Baja" ${p.prioridad==='Baja'?'selected':''}>Baja</option>
                                    <option value="Media" ${p.prioridad==='Media'?'selected':''}>Media</option>
                                    <option value="Alta" ${p.prioridad==='Alta'?'selected':''}>Alta</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Responsable Defecto (Desde Capital Humano)</label>
                            <select id="p-resp" class="form-control">
                                <option value="">-- Sin Asignar --</option>
                                ${resOptions}
                            </select>
                            <small style="color:var(--text-muted); display:block; margin-top:0.25rem;">La instancia copiará inicialmente este responsable.</small>
                        </div>
                    </div>
                    <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:0.5rem;">
                        <button class="btn btn-outline" onclick="window.Operativa.closeModal()">Cancelar</button>
                        <button class="btn btn-primary" onclick="window.Operativa.savePlantilla()">Guardar</button>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    }

    function savePlantilla() {
        const id = document.getElementById('p-id').value;
        const titulo = document.getElementById('p-titulo').value.trim();
        if (!titulo) return alert('El título es obligatorio.');

        const np = {
            id: id || ('pln_' + Date.now()),
            titulo,
            descripcion: document.getElementById('p-desc').value.trim(),
            frecuencia: document.getElementById('p-frec').value,
            prioridad: document.getElementById('p-prioridad').value,
            responsable: document.getElementById('p-resp').value,
            estado: 'Activa'
        };

        const plans = getPlantillas();
        if (id) {
            const idx = plans.findIndex(x => x.id === id);
            plans[idx] = { ...plans[idx], ...np };
        } else {
            plans.push(np);
            // Si es Única, le generamos su instancia automáticamente en este periodo
            if (np.frecuencia === 'unica') {
                const insts = getInstancias();
                insts.push({
                    id: 'inst_' + Date.now(),
                    idPlantilla: np.id,
                    periodo: filtros.periodo,
                    titulo: np.titulo,
                    descripcion: np.descripcion,
                    responsable: np.responsable,
                    prioridad: np.prioridad,
                    fechaVencimiento: '',
                    estado: 'Pendiente',
                    notas: ''
                });
                saveInstancias(insts);
            }
        }
        savePlantillas(plans);
        closeModal();
        renderActiveTab();
    }

    function togglePlantilla(id) {
        const plans = getPlantillas();
        const p = plans.find(x => x.id === id);
        if(p) {
            p.estado = p.estado === 'Activa' ? 'Inactiva' : 'Activa';
            savePlantillas(plans);
            renderActiveTab();
        }
    }

    function eliminarPlantilla(id) {
        if(!confirm("¿Eliminar plantilla? Sus instancias generadas NO se borrarán.")) return;
        savePlantillas(getPlantillas().filter(x => x.id !== id));
        renderActiveTab();
    }

    // --- Modal Instancia ---
    function openModalInstancia(id) {
        const container = document.getElementById('operativa-modal-container');
        if (!container) return;

        const i = getInstancias().find(x => x.id === id);
        if(!i) return;

        // Custom o catálogo
        const resOptions = getTrabajadoresList().map(r => `<option value="${r}" ${i.responsable===r?'selected':''}>${r}</option>`).join('');
        const extraRes = (!getTrabajadoresList().includes(i.responsable) && i.responsable) ? `<option value="${i.responsable}" selected>${i.responsable} (Histórico)</option>` : '';

        container.innerHTML = `
            <div id="modal-operativa" class="modal-overlay" style="display:flex;">
                <div class="modal-content" style="max-width: 650px;">
                    <div class="modal-header">
                        <h2>Actualizar Instancia - Período: ${i.periodo}</h2>
                        <button class="close-btn" onclick="window.Operativa.closeModal()"><i data-lucide="x"></i></button>
                    </div>
                    <div class="modal-body" style="display:flex; flex-direction:column; gap:1rem;">
                        <input type="hidden" id="i-id" value="${i.id}">
                        
                        <div class="form-group">
                            <label>Título (Editable para esta instancia)</label>
                            <input type="text" id="i-titulo" class="form-control" value="${i.titulo}">
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Estado Actual</label>
                                <select id="i-estado" class="form-control">
                                    ${estadosOperativos.map(e => `<option value="${e}" ${i.estado === e?'selected':''}>${e}</option>`).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Responsable Real</label>
                                <select id="i-resp" class="form-control">
                                    <option value="">-- Sin Asignar --</option>
                                    ${extraRes}
                                    ${resOptions}
                                </select>
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Priodidad</label>
                                <select id="i-prioridad" class="form-control">
                                    <option value="Baja" ${i.prioridad==='Baja'?'selected':''}>Baja</option>
                                    <option value="Media" ${i.prioridad==='Media'?'selected':''}>Media</option>
                                    <option value="Alta" ${i.prioridad==='Alta'?'selected':''}>Alta</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Fecha Límite</label>
                                <input type="date" id="i-fin" class="form-control" value="${i.fechaVencimiento}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Notas de la Ejecución</label>
                            <textarea id="i-notas" class="form-control" rows="3" placeholder="Observaciones, enlaces, etc.">${i.notas||''}</textarea>
                        </div>
                    </div>
                    <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:0.5rem;">
                        <button class="btn btn-outline" onclick="window.Operativa.closeModal()">Cancelar</button>
                        <button class="btn btn-primary" onclick="window.Operativa.saveInstancia()">Actualizar Instancia</button>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    }

    function saveInstancia() {
        const id = document.getElementById('i-id').value;
        const titulo = document.getElementById('i-titulo').value.trim();
        if(!titulo) return alert("Título obligatorio");

        const insts = getInstancias();
        const idx = insts.findIndex(x => x.id === id);
        if(idx > -1) {
            insts[idx].titulo = titulo;
            insts[idx].estado = document.getElementById('i-estado').value;
            insts[idx].responsable = document.getElementById('i-resp').value;
            insts[idx].prioridad = document.getElementById('i-prioridad').value;
            insts[idx].fechaVencimiento = document.getElementById('i-fin').value;
            insts[idx].notas = document.getElementById('i-notas').value.trim();
            saveInstancias(insts);
            closeModal();
            renderActiveTab();
        }
    }

    function cambiarEstadoInstancia(id, estado) {
        const insts = getInstancias();
        const idx = insts.findIndex(x => x.id === id);
        if(idx > -1) {
            insts[idx].estado = estado;
            saveInstancias(insts);
            renderActiveTab();
        }
    }

    function eliminarInstancia(id) {
        if(!confirm("¿Borrar esta ejecución del período?")) return;
        saveInstancias(getInstancias().filter(x => x.id !== id));
        renderActiveTab();
    }

    // ============================================================
    // UTILS
    // ============================================================
    function isVencida(t) {
        if (!t.fechaVencimiento || ['Finalizado','Vencido'].includes(t.estado)) return false;
        return new Date(t.fechaVencimiento + 'T23:59:59') < new Date();
    }

    function getPrioridadBadge(p) { if(p==='Alta')return 'badge-red'; if(p==='Media')return 'badge-amber'; return 'badge-blue'; }
    function getPrioridadColor(p) { if(p==='Alta')return '#ef4444'; if(p==='Media')return '#f59e0b'; return '#3b82f6'; }

    function getEstadoBg(e) {
        if(['Finalizado','Subsanado'].includes(e)) return '#f0fdf4';
        if(['Por revisar','Presentado'].includes(e)) return '#fefce8';
        if(['Observado','Vencido'].includes(e)) return '#fef2f2';
        if('En proceso' === e) return '#e0f2fe';
        return '#f1f5f9'; // Pendiente
    }

    function getEstadoColor(e) {
        if(['Finalizado','Subsanado'].includes(e)) return '#16a34a';
        if(['Por revisar','Presentado'].includes(e)) return '#a16207';
        if(['Observado','Vencido'].includes(e)) return '#dc2626';
        if('En proceso' === e) return '#0284c7';
        return '#475569'; // Pendiente
    }

    return {
        init,
        switchTab,
        setPeriodo,
        setFiltro,
        limpiarFiltros,
        openModalPlantilla,
        closeModal,
        savePlantilla,
        togglePlantilla,
        eliminarPlantilla,
        openModalInstancia,
        saveInstancia,
        cambiarEstadoInstancia,
        eliminarInstancia
    };

})();
