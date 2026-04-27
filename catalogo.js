/**
 * catalogo.js — Motor de Catálogos Maestros
 * Capital Humano — PLANILLA PRO
 */

window.Catalogo = (function () {
    
    // ============================================================
    // CONFIGURACIÓN Y ESQUEMAS
    // ============================================================
    const CATALOGO_CONFIG = {
        areas: { label: 'Áreas', labelSingular: 'Área', icon: 'building-2', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true, placeholder: 'Ej: RRHH' }, { key: 'nombre', label: 'Nombre', type: 'text', required: true, placeholder: 'Nombre del área' }, { key: 'descripcion', label: 'Descripción', type: 'textarea' }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text', bold: true }, { key: 'descripcion', label: 'Descripción', type: 'text' }] },
        puestos: { label: 'Puestos', labelSingular: 'Puesto', icon: 'briefcase', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }, { key: 'idArea', label: 'Área', type: 'select', source: 'areas', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text', bold: true }, { key: 'idArea', label: 'Área', type: 'relation', source: 'areas' }] },
        regimenes: { label: 'Regímenes', labelSingular: 'Régimen', icon: 'file-text', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text', bold: true }] },
        establecimientos: { label: 'Establecimientos', labelSingular: 'Establecimiento', icon: 'map-pin', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }, { key: 'direccion', label: 'Dirección', type: 'text' }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text', bold: true }, { key: 'direccion', label: 'Dirección', type: 'text' }] },
        tiposDocumento: { label: 'Tipos de Documento', labelSingular: 'Tipo Doc.', icon: 'credit-card', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }, { key: 'abreviatura', label: 'Abrev.', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }, { key: 'abreviatura', label: 'Abrev.', type: 'badge' }] },
        tiposContrato: { label: 'Tipos de Contrato', labelSingular: 'Tipo Contrato', icon: 'file-check', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        horarios: { label: 'Horarios', labelSingular: 'Horario', icon: 'clock', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }, { key: 'horaEntrada', label: 'Entrada', type: 'time', required: true }, { key: 'horaSalida', label: 'Salida', type: 'time', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }, { key: 'horaEntrada', label: 'Entrada', type: 'text' }, { key: 'horaSalida', label: 'Salida', type: 'text' }] },
        estadosLaborales: { label: 'Estados Laborales', labelSingular: 'Estado', icon: 'activity', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        motivosCese: { label: 'Motivos de Cese', labelSingular: 'Motivo', icon: 'user-x', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        rolesProyecto: { label: 'Roles de Proyecto', labelSingular: 'Rol', icon: 'users', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        bancos: { label: 'Bancos', labelSingular: 'Banco', icon: 'landmark', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        sistemasPensionarios: { label: 'Sistemas Pensionarios', labelSingular: 'Sistema', icon: 'piggy-bank', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        estadosCiviles: { label: 'Estados Civiles', labelSingular: 'Estado Civil', icon: 'heart', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        modalidades: { label: 'Modalidades de Trabajo', labelSingular: 'Modalidad', icon: 'home', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        jornadas: { label: 'Tipos de Jornada', labelSingular: 'Jornada', icon: 'calendar', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        nacionalidades: { label: 'Nacionalidades', labelSingular: 'Nacionalidad', icon: 'globe', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] },
        centrosCosto: { label: 'Centros de Costo', labelSingular: 'C. Costo', icon: 'pie-chart', fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }, { key: 'nombre', label: 'Nombre', type: 'text', required: true }], columns: [{ key: 'codigo', label: 'Código', type: 'code' }, { key: 'nombre', label: 'Nombre', type: 'text' }] }
    };

    const DASHBOARD_INFO = {
        areas: 'Estructura orgánica de la empresa.',
        puestos: 'Cargos y perfiles por cada área.',
        regimenes: 'Categorías tributarias y laborales.',
        establecimientos: 'Sedes y locales físicos.',
        tiposDocumento: 'DNI, CE, Pasaporte, etc.',
        tiposContrato: 'Formatos de contratación legal.',
        horarios: 'Turnos y jornadas de trabajo.',
        estadosLaborales: 'Estatus del trabajador.',
        motivosCese: 'Causas de fin de contrato.',
        rolesProyecto: 'Funciones en equipos de trabajo.',
        bancos: 'Entidades para pago de nómina.',
        sistemasPensionarios: 'AFP y ONP.',
        estadosCiviles: 'Clasificación civil del personal.',
        modalidades: 'Presencial, remoto o híbrido.',
        jornadas: 'Tipo de horario y turnos.',
        nacionalidades: 'País de origen del personal.',
        centrosCosto: 'Unidades de costo operativo.'
    };

    const DEFAULT_DB = {
        areas: [{ id: 1, codigo: 'RRHH', nombre: 'Recursos Humanos', estado: 'Activo' }],
        puestos: [{ id: 1, codigo: 'DEV', nombre: 'Desarrollador', idArea: 1, estado: 'Activo' }],
        regimenes: [{ id: 1, codigo: '5TA', nombre: '5ta Categoría', estado: 'Activo' }],
        establecimientos: [{ id: 1, codigo: 'SEDE1', nombre: 'Sede Central', estado: 'Activo' }],
        tiposDocumento: [{ id: 1, codigo: 'DNI', nombre: 'DNI', abreviatura: 'DNI', estado: 'Activo' }],
        tiposContrato: [{ id: 1, codigo: 'IND', nombre: 'Indeterminado', estado: 'Activo' }],
        horarios: [{ id: 1, codigo: 'GEN', nombre: 'General', horaEntrada: '08:00', horaSalida: '17:00', estado: 'Activo' }],
        estadosLaborales: [{ id: 1, codigo: 'ACT', nombre: 'Activo', estado: 'Activo' }],
        motivosCese: [{ id: 1, codigo: 'REN', nombre: 'Renuncia', estado: 'Activo' }],
        rolesProyecto: [{ id: 1, codigo: 'DEV', nombre: 'Desarrollador', estado: 'Activo' }],
        bancos: [{ id: 1, codigo: 'BCP', nombre: 'BCP', estado: 'Activo' }],
        sistemasPensionarios: [{ id: 1, codigo: 'INT', nombre: 'AFP Integra', estado: 'Activo' }],
        estadosCiviles: [{ id: 1, codigo: 'SOL', nombre: 'Soltero(a)', estado: 'Activo' }],
        modalidades: [
            { id: 1, codigo: 'PRE', nombre: 'Presencial', estado: 'Activo' },
            { id: 2, codigo: 'REM', nombre: 'Remoto', estado: 'Activo' },
            { id: 3, codigo: 'HIB', nombre: 'Híbrido', estado: 'Activo' }
        ],
        jornadas: [
            { id: 1, codigo: 'TC', nombre: 'Tiempo completo', estado: 'Activo' },
            { id: 2, codigo: 'TP', nombre: 'Tiempo parcial', estado: 'Activo' }
        ],
        nacionalidades: [{ id: 1, codigo: 'PER', nombre: 'Peruana', estado: 'Activo' }],
        centrosCosto: [{ id: 1, codigo: 'ADM', nombre: 'Administración', estado: 'Activo' }]
    };

    let DB = {};
    let currentView = 'dashboard';
    let currentTab = 'areas';
    let viewingInactives = false;
    let searchTerm = '';
    let editingId = null;

    function init() {
        const stored = localStorage.getItem('sys_catalogos_maestros');
        if (stored) {
            try {
                DB = JSON.parse(stored);
                // Asegurar que todas las categorías existan y tengan datos iniciales si están vacías
                Object.keys(DEFAULT_DB).forEach(key => { 
                    if(!DB[key] || !Array.isArray(DB[key]) || DB[key].length === 0) {
                        DB[key] = JSON.parse(JSON.stringify(DEFAULT_DB[key]));
                    }
                });
            } catch(e) {
                DB = JSON.parse(JSON.stringify(DEFAULT_DB));
            }
        } else {
            DB = JSON.parse(JSON.stringify(DEFAULT_DB));
        }
        guardarDB();
        currentView = 'dashboard';
        injectModalTemplate();
        renderAll();
    }

    function guardarDB() { localStorage.setItem('sys_catalogos_maestros', JSON.stringify(DB)); }

    function renderAll() {
        console.log("Catalogo: renderAll invocado. Vista actual:", currentView);
        updateControlBar();
        if (currentView === 'dashboard') renderDashboard();
        else renderList();
    }

    function updateControlBar() {
        const dashView = document.getElementById('cat-dashboard-view');
        const mgmtView = document.getElementById('cat-management-view');
        const btnBack  = document.getElementById('btn-cat-back');
        const lblEl    = document.getElementById('cat-label-current');
        const descEl   = document.getElementById('cat-desc-current');

        if (currentView === 'dashboard') {
            if(dashView) dashView.classList.remove('hidden');
            if(mgmtView) mgmtView.classList.add('hidden');
            if(btnBack) btnBack.style.display = 'none';
            if(lblEl) lblEl.textContent = 'Catálogos Maestros';
            if(descEl) descEl.textContent = 'Administración de tablas maestras del sistema';
        } else {
            if(dashView) dashView.classList.add('hidden');
            if(mgmtView) mgmtView.classList.remove('hidden');
            if(btnBack) btnBack.style.display = 'inline-flex';
            const cfg = CATALOGO_CONFIG[currentTab];
            if(lblEl) lblEl.textContent = viewingInactives ? `Inactivos: ${cfg.label}` : cfg.label;
            if(descEl) descEl.textContent = DASHBOARD_INFO[currentTab] || '';
            injectTabs();
        }
        if (window.lucide) lucide.createIcons();
    }

    function renderDashboard() {
        const container = document.getElementById('list-dashboard-catalogo');
        if (!container) return console.error("Contenedor dashboard no encontrado");
        
        console.log("Renderizando tarjetas de catálogo...");
        let html = '<div class="catalogo-grid">';
        Object.keys(CATALOGO_CONFIG).forEach(key => {
            const cfg = CATALOGO_CONFIG[key];
            html += `
            <div class="catalogo-card" onclick="window.Catalogo.enterCatalog('${key}')">
                <div class="catalogo-card-header">
                    <div class="catalogo-icon"><i data-lucide="${cfg.icon}"></i></div>
                    <div class="catalogo-info">
                        <span class="catalogo-name">${cfg.label}</span>
                        <p class="catalogo-desc">${DASHBOARD_INFO[key] || ''}</p>
                    </div>
                </div>
                <div class="catalogo-footer"><span class="catalogo-action">Ingresar <i data-lucide="arrow-right"></i></span></div>
            </div>`;
        });
        container.innerHTML = html + '</div>';
        if (window.lucide) lucide.createIcons();
    }

    function renderList() {
        const container = document.getElementById('list-catalogo');
        if (!container) return;
        const cfg = CATALOGO_CONFIG[currentTab];
        let data = (DB[currentTab] || []).filter(i => viewingInactives ? i.estado === 'Inactivo' : i.estado === 'Activo');
        if (searchTerm) {
            const s = searchTerm.toLowerCase();
            data = data.filter(i => (i.codigo || '').toLowerCase().includes(s) || i.nombre.toLowerCase().includes(s));
        }

        let html = `<table class="data-table"><thead><tr>${cfg.columns.map(c => `<th>${c.label}</th>`).join('')}<th>Estado</th><th style="text-align:right">Acciones</th></tr></thead><tbody>`;
        if (data.length === 0) {
            html += `<tr><td colspan="${cfg.columns.length + 2}" style="text-align:center;padding:2rem;">No hay registros.</td></tr>`;
        } else {
            data.forEach(item => {
                const tds = cfg.columns.map(col => {
                    let val = item[col.key];
                    if (col.type === 'relation') {
                        const rel = DB[col.source].find(r => r.id === parseInt(val));
                        val = rel ? rel.nombre : '—';
                    } else if (col.type === 'code') val = `<span class="cat-code-badge">${val}</span>`;
                    else if (col.type === 'badge') val = `<span class="badge badge-gray">${val}</span>`;
                    return `<td style="${col.bold?'font-weight:600':''}">${val || '—'}</td>`;
                }).join('');
                html += `<tr>${tds}<td><span class="badge ${item.estado==='Activo'?'badge-green':'badge-red'}">${item.estado}</span></td><td style="text-align:right">
                    <button class="btn btn-outline" style="padding:0.3rem;" onclick="window.Catalogo.openModal(${item.id})"><i data-lucide="edit-3" style="width:14px;"></i></button>
                    <button class="btn btn-outline" style="padding:0.3rem;" onclick="window.Catalogo.toggleEstado(${item.id})"><i data-lucide="${item.estado==='Activo'?'trash-2':'rotate-ccw'}" style="width:14px;"></i></button>
                </td></tr>`;
            });
        }
        container.innerHTML = html + '</tbody></table>';
        if (window.lucide) lucide.createIcons();
    }

    function injectTabs() {
        const container = document.getElementById('catalogo-tabs');
        if (!container) return;
        container.innerHTML = Object.keys(CATALOGO_CONFIG).map(key => `<button class="tab-btn ${currentTab===key?'active':''}" onclick="window.Catalogo.switchTab('${key}')">${CATALOGO_CONFIG[key].label}</button>`).join('');
    }

    function enterCatalog(key) { currentView = 'management'; currentTab = key; viewingInactives = false; searchTerm = ''; renderAll(); }
    function exitCatalog() { currentView = 'dashboard'; renderAll(); }
    function switchTab(key) { currentTab = key; searchTerm = ''; renderAll(); }
    function buscar(val) { searchTerm = val; renderList(); }
    function toggleInactivosView() { viewingInactives = !viewingInactives; renderAll(); }

    function injectModalTemplate() {
        const html = `
        <div id="modal-catalogo" class="modal-overlay">
            <div class="modal-content" style="max-width: 450px;">
                <div class="modal-header"><h2 id="mc-title">Registro</h2><button class="close-btn" onclick="window.Catalogo.closeModal()"><i data-lucide="x"></i></button></div>
                <div class="modal-body" id="mc-body"></div>
                <div class="modal-footer"><button class="btn btn-outline" onclick="window.Catalogo.closeModal()">Cancelar</button><button class="btn btn-primary" onclick="window.Catalogo.guardarRegistro()">Guardar</button></div>
            </div>
        </div>`;
        const container = document.getElementById('catalog-modal-container');
        if (container) container.innerHTML = html;
    }

    function openModal(id = null) {
        editingId = id;
        const cfg = CATALOGO_CONFIG[currentTab];
        const item = id ? DB[currentTab].find(i => i.id === id) : null;
        document.getElementById('mc-title').textContent = id ? `Editar ${cfg.labelSingular}` : `Nuevo ${cfg.labelSingular}`;
        const body = document.getElementById('mc-body');
        body.innerHTML = cfg.fields.map(f => {
            const val = item ? item[f.key] : '';
            let input = `<input type="text" id="mc-${f.key}" class="form-control" value="${val}" placeholder="${f.placeholder || ''}">`;
            if (f.type === 'select') {
                const opts = DB[f.source].map(o => `<option value="${o.id}" ${val==o.id?'selected':''}>${o.nombre}</option>`).join('');
                input = `<select id="mc-${f.key}" class="form-control"><option value="">-- Seleccione --</option>${opts}</select>`;
            } else if (f.type === 'textarea') input = `<textarea id="mc-${f.key}" class="form-control" rows="3">${val}</textarea>`;
            else if (f.type === 'time') input = `<input type="time" id="mc-${f.key}" class="form-control" value="${val}">`;
            return `<div class="form-group" style="margin-bottom:1rem;"><label>${f.label}</label>${input}</div>`;
        }).join('');
        document.getElementById('modal-catalogo').style.display = 'flex';
        if (window.lucide) lucide.createIcons();
    }

    function closeModal() { document.getElementById('modal-catalogo').style.display = 'none'; }

    function guardarRegistro() {
        const cfg = CATALOGO_CONFIG[currentTab];
        const data = {};
        cfg.fields.forEach(f => { data[f.key] = document.getElementById(`mc-${f.key}`).value; });
        if (!data.nombre) return alert("El nombre es obligatorio.");
        if (editingId) {
            const idx = DB[currentTab].findIndex(i => i.id === editingId);
            DB[currentTab][idx] = { ...DB[currentTab][idx], ...data };
        } else {
            const newId = DB[currentTab].length ? Math.max(...DB[currentTab].map(i => i.id)) + 1 : 1;
            DB[currentTab].push({ id: newId, ...data, estado: 'Activo' });
        }
        guardarDB(); renderAll(); closeModal();
    }

    function toggleEstado(id) {
        const item = DB[currentTab].find(i => i.id === id);
        if (!item) return;
        item.estado = item.estado === 'Activo' ? 'Inactivo' : 'Activo';
        guardarDB(); renderAll();
    }

    // Getters
    function getAreas(act = true) { return act ? DB.areas.filter(a => a.estado==='Activo') : DB.areas; }
    function getPuestos(areaId = null, act = true) { 
        let res = act ? DB.puestos.filter(p => p.estado==='Activo') : DB.puestos;
        if(areaId) res = res.filter(p => p.idArea == areaId);
        return res;
    }
    function getRegimenes(act = true) { return act ? DB.regimenes.filter(r => r.estado==='Activo') : DB.regimenes; }
    function getEstablecimientos(act = true) { return act ? DB.establecimientos.filter(e => e.estado==='Activo') : DB.establecimientos; }
    function getTiposDocumento(act = true) { return act ? DB.tiposDocumento.filter(t => t.estado==='Activo') : DB.tiposDocumento; }
    function getTiposContrato(act = true) { return act ? DB.tiposContrato.filter(t => t.estado==='Activo') : DB.tiposContrato; }
    function getHorarios(act = true) { return act ? DB.horarios.filter(h => h.estado==='Activo') : DB.horarios; }
    function getEstadosLaborales(act = true) { return act ? DB.estadosLaborales.filter(e => e.estado==='Activo') : DB.estadosLaborales; }
    function getMotivosCese(act = true) { return act ? DB.motivosCese.filter(m => m.estado==='Activo') : DB.motivosCese; }
    function getRolesProyecto(act = true) { return act ? DB.rolesProyecto.filter(r => r.estado === 'Activo') : DB.rolesProyecto; }
    function getModalidades(act = true) { return act ? DB.modalidades.filter(m => m.estado === 'Activo') : DB.modalidades; }
    function getJornadas(act = true) { return act ? DB.jornadas.filter(j => j.estado === 'Activo') : DB.jornadas; }
    function getNacionalidades(act = true) { return act ? DB.nacionalidades.filter(n => n.estado === 'Activo') : DB.nacionalidades; }
    function getCentrosCosto(act = true) { return act ? DB.centrosCosto.filter(c => c.estado === 'Activo') : DB.centrosCosto; }
    function getBancos(act = true) { return act ? DB.bancos.filter(b => b.estado === 'Activo') : DB.bancos; }
    function getSistemasPensionarios(act = true) { return act ? DB.sistemasPensionarios.filter(s => s.estado === 'Activo') : DB.sistemasPensionarios; }
    function getEstadosCiviles(act = true) { return act ? DB.estadosCiviles.filter(e => e.estado === 'Activo') : DB.estadosCiviles; }

    function getById(catalogo, id) {
        if (!id && id !== 0) return null;
        return (DB[catalogo] || []).find(i => i.id === parseInt(id)) || null;
    }

    return { init, enterCatalog, exitCatalog, switchTab, buscar, toggleInactivosView, openModal, closeModal, guardarRegistro, toggleEstado, getById, getAreas, getPuestos, getRegimenes, getEstablecimientos, getTiposDocumento, getTiposContrato, getHorarios, getEstadosLaborales, getMotivosCese, getRolesProyecto, getBancos, getSistemasPensionarios, getEstadosCiviles, getModalidades, getJornadas, getNacionalidades, getCentrosCosto };
})();
