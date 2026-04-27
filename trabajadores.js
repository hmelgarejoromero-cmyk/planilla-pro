/**
 * trabajadores.js
 * Gestión de Trabajadores — Wizard T-Registro expandido
 * Paneles: Personales | Laborales | Régimen & Contrato | Seguridad Social | Estado
 */

window.Trabajadores = (function() {
    let trabajadores = [];
    let currentWizardWorker = null;
    let currentStep = 1;
    const TOTAL_STEPS = 5;
    let viewingInactives = false;

    // Helper para resolver nombres de catálogo desde IDs
    function resolveCat(catalogo, id) {
        if (!id && id !== 0) return '—';
        if (!window.Catalogo) return `ID:${id}`;
        const item = window.Catalogo.getById(catalogo, id);
        if (!item) return '—';
        const inactivo = item.estado !== 'Activo';
        return inactivo ? `${item.nombre} (Inactivo)` : item.nombre;
    }

    // Migración de datos existentes (Texto -> IDs)
    function migrateToIds() {
        if (!window.Catalogo) return;
        let migrated = false;
        trabajadores.forEach(t => {
            const mappings = [
                { old: 'area', newId: 'areaId', cat: 'areas' },
                { old: 'puesto', newId: 'puestoId', cat: 'puestos' },
                { old: 'regimen', newId: 'regimenId', cat: 'regimenes' },
                { old: 'establecimiento', newId: 'establecimientoId', cat: 'establecimientos' },
                { old: 'tipoDoc', newId: 'tipoDocumentoId', cat: 'tiposDocumento' },
                { old: 'tipoContrato', newId: 'tipoContratoId', cat: 'tiposContrato' },
                { old: 'horario', newId: 'horarioId', cat: 'horarios' },
                { old: 'estado', newId: 'estadoLaboralId', cat: 'estadosLaborales' },
                { old: 'motivoBaja', newId: 'motivoCeseId', cat: 'motivosCese' },
                { old: 'rolProyecto', newId: 'rolProyectoId', cat: 'rolesProyecto' },
                { old: 'banco', newId: 'bancoId', cat: 'bancos' },
                { old: 'sistemaPension', newId: 'sistemaPensionarioId', cat: 'sistemasPensionarios' },
                { old: 'estadoCivil', newId: 'estadoCivilId', cat: 'estadosCiviles' },
                { old: 'modalidad', newId: 'modalidadId', cat: 'modalidades' },
                { old: 'jornada', newId: 'jornadaId', cat: 'jornadas' },
                { old: 'nacionalidad', newId: 'nacionalidadId', cat: 'nacionalidades' },
                { old: 'centroCosto', newId: 'centroCostoId', cat: 'centrosCosto' }
            ];

            mappings.forEach(m => {
                if (t[m.old] && !t[m.newId]) {
                    const catalog = window.Catalogo[`get${m.cat.charAt(0).toUpperCase() + m.cat.slice(1)}`](false);
                    const match = (catalog || []).find(i => i.nombre === t[m.old] || (m.old === 'tipoDoc' && i.abreviatura === t[m.old]));
                    if (match) {
                        t[m.newId] = match.id;
                        migrated = true;
                    }
                }
            });
        });
        if (migrated) guardarDB();
    }

    // Default Mocks
    const defaultWorkers = [
        {
            id: 1, documento: "12345678", nombre: "Juan", apellidos: "Pérez",
            fechaNacimiento: "1990-05-10", email: "juan@empresa.com",
            fechaIngreso: "2020-01-15", area: "Sistemas", puesto: "Ingeniero de Software",
            regimen: "5TA (Planilla)", modalidad: "Presencial", estado: "Activo"
        },
        {
            id: 2, documento: "87654321", nombre: "María", apellidos: "Gómez",
            fechaNacimiento: "1985-08-22", email: "maria@empresa.com",
            fechaIngreso: "2018-03-01", area: "Ventas", puesto: "Director Comercial",
            regimen: "4TA (Recibo por Honorarios)", modalidad: "Remoto", estado: "Activo"
        }
    ];

    function init() {
        const db = localStorage.getItem('sys_trabajadores');
        if (db) trabajadores = JSON.parse(db);
        else { trabajadores = defaultWorkers; guardarDB(); }
        
        if (window.Catalogo) migrateToIds();
        
        renderTable();
        injectModalTemplate();
    }

    function guardarDB() {
        localStorage.setItem('sys_trabajadores', JSON.stringify(trabajadores));
        if (window.updateDashboard) window.updateDashboard();
    }

    function getTrabajadores() { return trabajadores; }

    // ================================================================
    // WIZARD HTML — 5 Paneles expandidos
    // ================================================================
    function injectModalTemplate() {
        const html = `
        <div id="wizard-modal" class="modal-overlay">
            <div class="modal-content" style="max-width:860px;">
                <div class="modal-header">
                    <div style="display:flex;align-items:center;gap:0.75rem;">
                        <i data-lucide="user-plus" style="width:20px;color:var(--accent);"></i>
                        <h2 style="margin:0;font-size:1.1rem;">Ficha del Trabajador — T‑Registro</h2>
                    </div>
                    <button class="close-btn" onclick="window.Trabajadores.closeWizard()"><i data-lucide="x"></i></button>
                </div>

                <div class="modal-body" style="padding:1.5rem 2rem;">

                    <!-- PROGRESS BAR + STEPS -->
                    <div style="margin-bottom:1.75rem;">
                        <div class="wizard-steps" style="margin-bottom:0.5rem;">
                            <div class="step-indicator active" id="st-1" title="Datos Personales">1</div>
                            <div class="step-indicator" id="st-2" title="Datos Laborales">2</div>
                            <div class="step-indicator" id="st-3" title="Régimen y Contrato">3</div>
                            <div class="step-indicator" id="st-4" title="Seguridad Social">4</div>
                            <div class="step-indicator" id="st-5" title="Estado">5</div>
                        </div>
                        <div style="display:flex;justify-content:space-between;padding:0 2px;">
                            <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;flex:1;">Personales</span>
                            <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;flex:1;">Laborales</span>
                            <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;flex:1;">Contrato</span>
                            <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;flex:1;">Seg. Social</span>
                            <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;flex:1;">Estado</span>
                        </div>
                    </div>

                    <!-- ======== PANEL 1: DATOS PERSONALES ======== -->
                    <div class="wizard-panel active" id="panel-1">
                        <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                            <i data-lucide="user" style="width:18px;color:var(--accent);"></i>
                            <h3 style="font-size:0.95rem;margin:0;color:var(--primary);">1. Datos Personales</h3>
                        </div>
                        
                        <!-- Sección de Foto -->
                        <div style="display:flex; gap:2rem; margin-bottom:1.5rem; align-items:flex-start;">
                            <div style="flex-shrink:0;">
                                <div id="w-photo-preview" style="width:160px; height:160px; border-radius:var(--radius); border:2px dashed var(--border); background:#f8fafc; display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; position:relative; cursor:pointer;" onclick="document.getElementById('w-photo-input').click()">
                                    <i data-lucide="camera" style="width:36px; color:var(--text-muted); margin-bottom:0.5rem;"></i>
                                    <span style="font-size:0.75rem; color:var(--text-muted);">Cargar Foto</span>
                                    <img id="w-photo-img" src="" style="width:100%; height:100%; object-fit:cover; display:none; position:absolute; top:0; left:0;">
                                </div>
                                <input type="file" id="w-photo-input" hidden accept="image/*" onchange="window.Trabajadores.handlePhotoUpload(event)">
                                <button type="button" class="btn btn-outline" style="width:160px; padding:0.4rem; font-size:0.75rem; margin-top:0.5rem;" onclick="document.getElementById('w-photo-input').click()">Cambiar Imagen</button>
                            </div>
                            
                            <div class="form-grid" style="flex:1;">
                                <!-- Fila 1 -->
                                <div class="form-group">
                                    <label>Nombres <span style="color:var(--danger)">*</span></label>
                                    <input type="text" id="w-nombres" class="form-control" placeholder="Ej: Carlos Alberto" required>
                                </div>
                                <div class="form-group">
                                    <label>Apellidos <span style="color:var(--danger)">*</span></label>
                                    <input type="text" id="w-apellidos" class="form-control" placeholder="Ej: Quispe Ramos" required>
                                </div>
                            </div>
                        </div>

                        <div class="form-grid">
                            <!-- Fila 2 -->
                            <div class="form-group">
                                <label>Tipo Documento</label>
                                <select id="w-tipo-doc" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>N° Documento <span style="color:var(--danger)">*</span></label>
                                <input type="text" id="w-doc" class="form-control" placeholder="Ej: 12345678" required>
                            </div>

                            <!-- Fila 3 -->
                            <div class="form-group">
                                <label>Fecha de Nacimiento</label>
                                <div style="display:flex; gap:0.5rem; align-items:center;">
                                    <input type="date" id="w-nacimiento" class="form-control" onchange="window.Trabajadores.updateAgeDisplay()">
                                    <div id="w-edad-box" style="min-width:45px; height:38px; background:var(--bg-side); border:1px solid var(--border); border-radius:var(--radius); display:flex; align-items:center; justify-content:center; font-weight:700; color:var(--accent); font-size:0.85rem;" title="Edad calculada">
                                        —
                                    </div>
                                    <span style="font-size:0.7rem; color:var(--text-muted);">años</span>
                                </div>
                            </div>
                            <div class="form-group">
                                <label>Sexo</label>
                                <select id="w-sexo" class="form-control">
                                    <option value="">-- Seleccione --</option>
                                    <option value="M">Masculino</option>
                                    <option value="F">Femenino</option>
                                </select>
                            </div>

                            <!-- Fila 4 -->
                            <div class="form-group">
                                <label>Nacionalidad</label>
                                <select id="w-nacionalidad" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>Estado Civil</label>
                                <select id="w-estado-civil" class="form-control"></select>
                            </div>

                            <!-- Fila 5 -->
                            <div class="form-group">
                                <label>Celular</label>
                                <input type="tel" id="w-celular" class="form-control" placeholder="Ej: 987654321">
                            </div>
                            <div class="form-group">
                                <label>Correo Personal</label>
                                <input type="email" id="w-email" class="form-control" placeholder="correo@gmail.com">
                            </div>

                            <!-- Fila 6 — Full width -->
                            <div class="form-group" style="grid-column:1/-1;">
                                <label>Correo Corporativo</label>
                                <input type="email" id="w-email-corp" class="form-control" placeholder="correo@empresa.com">
                            </div>

                            <!-- Fila 7 — Full width -->
                            <div class="form-group" style="grid-column:1/-1;">
                                <label>Dirección</label>
                                <input type="text" id="w-direccion" class="form-control" placeholder="Ej: Av. Los Pinos 123, Miraflores">
                            </div>

                            <!-- Fila 8 -->
                            <div class="form-group">
                                <label>Departamento</label>
                                <input type="text" id="w-dpto" class="form-control" placeholder="Ej: Lima">
                            </div>
                            <div class="form-group">
                                <label>Provincia</label>
                                <input type="text" id="w-provincia" class="form-control" placeholder="Ej: Lima">
                            </div>

                            <!-- Fila 9 -->
                            <div class="form-group">
                                <label>Distrito</label>
                                <input type="text" id="w-distrito" class="form-control" placeholder="Ej: Miraflores">
                            </div>
                            <div class="form-group">
                                <label>País</label>
                                <input type="text" id="w-lugar-origen" class="form-control" placeholder="Ej: Perú">
                            </div>

                            <!-- Contacto de emergencia — separador -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="phone-call" style="width:13px;vertical-align:middle;"></i> Contacto de Emergencia
                                </span>
                            </div>
                            <div class="form-group">
                                <label>Nombre del Contacto</label>
                                <input type="text" id="w-emer-nombre" class="form-control" placeholder="Ej: María Pérez">
                            </div>
                            <div class="form-group">
                                <label>Teléfono de Emergencia</label>
                                <input type="tel" id="w-emer-tel" class="form-control" placeholder="Ej: 987000111">
                            </div>
                        </div>
                    </div>

                    <!-- ======== PANEL 2: DATOS LABORALES ======== -->
                    <div class="wizard-panel" id="panel-2">
                        <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                            <i data-lucide="briefcase" style="width:18px;color:var(--accent);"></i>
                            <h3 style="font-size:0.95rem;margin:0;color:var(--primary);">2. Datos Laborales</h3>
                        </div>
                        <div class="form-grid">

                            <div class="form-group">
                                <label>Código Interno</label>
                                <input type="text" id="w-cod-interno" class="form-control" placeholder="Ej: EMP-001">
                            </div>
                            <div class="form-group">
                                <label>Fecha de Ingreso <span style="color:var(--danger)">*</span></label>
                                <input type="date" id="w-ingreso" class="form-control" required>
                            </div>

                            <div class="form-group">
                                <label>Área <span style="color:var(--danger)">*</span></label>
                                <select id="w-area" class="form-control" onchange="window.Trabajadores.updatePuestosCascada()"></select>
                            </div>
                            <div class="form-group">
                                <label>Puesto <span style="color:var(--danger)">*</span></label>
                                <select id="w-puesto" class="form-control"></select>
                            </div>

                            <div class="form-group">
                                <label>Establecimiento / Sede</label>
                                <select id="w-establecimiento" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>Horario</label>
                                <select id="w-horario" class="form-control"></select>
                                <div style="margin-top:0.4rem;">
                                    <a href="#" onclick="window.switchView('academico'); window.Trabajadores.closeWizard(); return false;" style="font-size:0.68rem; color:var(--accent); font-weight:600; text-decoration:none; display:flex; align-items:center; gap:0.25rem;">
                                        <i data-lucide="graduation-cap" style="width:12px;"></i> ¿Estudia? Configurar Horario Académico
                                    </a>
                                </div>
                            </div>

                            <div class="form-group">
                                <label>Modalidad de Trabajo</label>
                                <select id="w-modalidad" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>Tipo de Jornada</label>
                                <select id="w-jornada" class="form-control"></select>
                            </div>

                            <div class="form-group">
                                <label>Jefe Inmediato</label>
                                <input type="text" id="w-jefe" class="form-control" placeholder="Nombre completo del jefe">
                            </div>
                            <div class="form-group">
                                <label>Centro de Costo</label>
                                <select id="w-centro-costo" class="form-control"></select>
                            </div>

                            <div class="form-group">
                                <label>Proyecto Asignado</label>
                                <select id="w-proyecto" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>Rol en Proyecto</label>
                                <select id="w-rol-proyecto" class="form-control"></select>
                            </div>
                        </div>
                    </div>

                    <!-- ======== PANEL 3: RÉGIMEN Y CONTRATO ======== -->
                    <div class="wizard-panel" id="panel-3">
                        <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                            <i data-lucide="file-text" style="width:18px;color:var(--accent);"></i>
                            <h3 style="font-size:0.95rem;margin:0;color:var(--primary);">3. Régimen y Contrato</h3>
                        </div>
                        <div class="form-grid">

                            <div class="form-group">
                                <label>Régimen Laboral <span style="color:var(--danger)">*</span></label>
                                <select id="w-regimen" class="form-control" required></select>
                            </div>
                            <div class="form-group">
                                <label>Tipo de Contrato</label>
                                <select id="w-tipo-contrato" class="form-control" onchange="window.Trabajadores.toggleFechaFin()"></select>
                            </div>

                            <div class="form-group">
                                <label>Fecha Inicio de Contrato</label>
                                <input type="date" id="w-contrato-inicio" class="form-control">
                            </div>
                            <div class="form-group" id="group-contrato-fin">
                                <label>Fecha Fin de Contrato</label>
                                <input type="date" id="w-contrato-fin" class="form-control">
                            </div>

                            <!-- Remuneración -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="wallet" style="width:13px;vertical-align:middle;"></i> Remuneración
                                </span>
                            </div>
                            <div class="form-group">
                                <label>Sueldo Básico (S/.)</label>
                                <input type="number" id="w-sueldo" class="form-control" min="0" step="0.01" placeholder="Ej: 2500.00">
                            </div>
                            <div class="form-group">
                                <label style="display:flex;align-items:center;gap:0.5rem;">
                                    <input type="checkbox" id="w-asig-fam-check" onchange="window.Trabajadores.toggleAsigFam()" style="width:16px;height:16px;accent-color:var(--accent);">
                                    Asignación Familiar
                                </label>
                                <input type="number" id="w-asig-fam" class="form-control" min="0" step="0.01" placeholder="S/. monto" disabled style="margin-top:0.25rem;">
                            </div>

                            <!-- Datos bancarios -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="credit-card" style="width:13px;vertical-align:middle;"></i> Datos Bancarios
                                </span>
                            </div>
                            <div class="form-group">
                                <label>Banco</label>
                                <select id="w-banco" class="form-control"></select>
                            </div>
                            <div class="form-group">
                                <label>N° de Cuenta</label>
                                <input type="text" id="w-num-cuenta" class="form-control" placeholder="Número de cuenta">
                            </div>
                            <div class="form-group" style="grid-column:1/-1;">
                                <label>CCI (Código de Cuenta Interbancario)</label>
                                <input type="text" id="w-cci" class="form-control" placeholder="20 dígitos" maxlength="20">
                            </div>

                            <!-- Sistema de Pensiones -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="piggy-bank" style="width:13px;vertical-align:middle;"></i> Sistema de Pensiones
                                </span>
                            </div>
                            <div class="form-group">
                                <label>AFP / ONP</label>
                                <select id="w-afp" class="form-control" onchange="window.Trabajadores.toggleCUSPP()"></select>
                            </div>
                            <div class="form-group" id="group-cuspp">
                                <label>CUSPP <span style="font-weight:400;color:var(--text-muted);font-size:0.7rem;">(si es AFP)</span></label>
                                <input type="text" id="w-cuspp" class="form-control" placeholder="XXXXX00XXXXXXXXXX" maxlength="20">
                            </div>
                        </div>
                    </div>

                    <!-- ======== PANEL 4: SEGURIDAD SOCIAL ======== -->
                    <div class="wizard-panel" id="panel-4">
                        <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                            <i data-lucide="shield-plus" style="width:18px;color:var(--accent);"></i>
                            <h3 style="font-size:0.95rem;margin:0;color:var(--primary);">4. Seguridad Social</h3>
                        </div>
                        <div class="form-grid">

                            <div class="form-group" style="grid-column:1/-1;">
                                <label>Seguro de Salud Principal</label>
                                <select id="w-essalud" class="form-control">
                                    <option value="ESSALUD REGULAR">EsSalud Regular</option>
                                    <option value="SIS">SIS</option>
                                    <option value="OTROS">Otros</option>
                                </select>
                            </div>

                            <!-- EPS -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="heart-pulse" style="width:13px;vertical-align:middle;"></i> EPS (Entidad Prestadora de Salud)
                                </span>
                            </div>
                            <div class="form-group" style="grid-column:1/-1;flex-direction:row;align-items:center;gap:1rem;">
                                <label style="display:flex;align-items:center;gap:0.5rem;font-weight:400;text-transform:none;font-size:0.875rem;cursor:pointer;">
                                    <input type="checkbox" id="w-eps-check" onchange="window.Trabajadores.toggleEPS()" style="width:16px;height:16px;accent-color:var(--accent);">
                                    ¿Tiene EPS?
                                </label>
                            </div>
                            <div class="form-group" id="group-eps" style="grid-column:1/-1;" class="hidden">
                                <label>Nombre de la EPS</label>
                                <input type="text" id="w-eps-nombre" class="form-control" placeholder="Ej: Rímac, Pacífico, Mapfre...">
                            </div>

                            <!-- SCTR -->
                            <div style="grid-column:1/-1;border-top:1px dashed var(--border);padding-top:1rem;margin-top:0.25rem;">
                                <span style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;">
                                    <i data-lucide="hard-hat" style="width:13px;vertical-align:middle;"></i> SCTR (Seguro Complementario de Trabajo de Riesgo)
                                </span>
                            </div>
                            <div class="form-group">
                                <label style="display:flex;align-items:center;gap:0.5rem;font-weight:400;text-transform:none;font-size:0.875rem;cursor:pointer;">
                                    <input type="checkbox" id="w-sctr-salud" style="width:16px;height:16px;accent-color:var(--accent);">
                                    SCTR Salud
                                </label>
                                <span style="font-size:0.75rem;color:var(--text-muted);">Cobertura de salud por actividad de riesgo</span>
                            </div>
                            <div class="form-group">
                                <label style="display:flex;align-items:center;gap:0.5rem;font-weight:400;text-transform:none;font-size:0.875rem;cursor:pointer;">
                                    <input type="checkbox" id="w-sctr-pension" style="width:16px;height:16px;accent-color:var(--accent);">
                                    SCTR Pensión
                                </label>
                                <span style="font-size:0.75rem;color:var(--text-muted);">Pensión por invalidez o sobrevivencia por riesgo</span>
                            </div>
                        </div>
                    </div>

                    <!-- ======== PANEL 5: ESTADO ======== -->
                    <div class="wizard-panel" id="panel-5">
                        <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--border);">
                            <i data-lucide="activity" style="width:18px;color:var(--accent);"></i>
                            <h3 style="font-size:0.95rem;margin:0;color:var(--primary);">5. Estado del Trabajador</h3>
                        </div>
                        <div class="form-grid">
                            <div class="form-group" style="grid-column:1/-1;">
                                <label>Estado actual</label>
                                <select id="w-estado" class="form-control" onchange="window.Trabajadores.toggleBaja()"></select>
                            </div>
                            <div class="form-group hidden" id="group-baja-fecha">
                                <label>Fecha de Baja</label>
                                <input type="date" id="w-fecha-baja" class="form-control">
                            </div>
                            <div class="form-group hidden" id="group-baja-motivo">
                                <label>Motivo de Baja <span style="color:var(--danger)">*</span></label>
                                <select id="w-motivo-baja-select" class="form-control"></select>
                            </div>
                            <div class="form-group hidden" id="group-baja-obs">
                                <label>Observaciones de Baja</label>
                                <textarea id="w-baja-obs" class="form-control" rows="2" placeholder="Observaciones adicionales..."></textarea>
                            </div>
                        </div>
                    </div>

                </div><!-- /modal-body -->

                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="btn-prev"
                        onclick="window.Trabajadores.changeStep(-1)" style="display:none;">
                        <i data-lucide="arrow-left"></i> Anterior
                    </button>
                    <button type="button" class="btn btn-primary" id="btn-next"
                        onclick="window.Trabajadores.changeStep(1)">
                        Siguiente <i data-lucide="arrow-right"></i>
                    </button>
                    <button type="button" class="btn hidden" id="btn-save"
                        onclick="window.Trabajadores.saveWorker()"
                        style="background:var(--success);color:white;border-color:var(--success);">
                        <i data-lucide="save"></i> Guardar Ficha
                    </button>
                </div>
            </div>`;
        document.getElementById('worker-modal-container').innerHTML = html;
        if (window.lucide) lucide.createIcons();
    }

    // ================================================================
    // HELPERS DE TOGGLES CONDICIONALES
    // ================================================================
    function toggleBaja() {
        const sel = document.getElementById('w-estado');
        let estNombre = '';
        if (sel && sel.selectedIndex >= 0) {
            estNombre = sel.options[sel.selectedIndex].text;
        }
        const show = estNombre !== 'Activo';
        const grpFecha = document.getElementById('group-baja-fecha');
        const grpMotivo = document.getElementById('group-baja-motivo');
        const grpObs = document.getElementById('group-baja-obs');
        if (grpFecha) grpFecha.classList.toggle('hidden', !show);
        if (grpMotivo) grpMotivo.classList.toggle('hidden', !show);
        if (grpObs) grpObs.classList.toggle('hidden', !show);
    }

    function toggleFechaFin() {
        const tipoContrato = document.getElementById('w-tipo-contrato').value;
        const esIndeterminado = tipoContrato.toLowerCase().includes('indet') || tipoContrato === '';
        const grp = document.getElementById('group-contrato-fin');
        if (grp) grp.style.opacity = esIndeterminado ? '0.4' : '1';
        const inp = document.getElementById('w-contrato-fin');
        if (inp) inp.disabled = esIndeterminado;
    }

    function toggleCUSPP() {
        const afp = document.getElementById('w-afp').value;
        const esAFP = afp.toLowerCase().includes('afp');
        const grp = document.getElementById('group-cuspp');
        if (grp) grp.style.opacity = esAFP ? '1' : '0.4';
        const inp = document.getElementById('w-cuspp');
        if (inp) inp.disabled = !esAFP;
    }

    function toggleAsigFam() {
        const chk = document.getElementById('w-asig-fam-check').checked;
        const inp = document.getElementById('w-asig-fam');
        if (inp) { inp.disabled = !chk; if (!chk) inp.value = ''; }
    }

    function toggleEPS() {
        const chk = document.getElementById('w-eps-check').checked;
        const grp = document.getElementById('group-eps');
        if (grp) grp.classList.toggle('hidden', !chk);
    }

    // ================================================================
    // WIZARD — OPEN / CLOSE / STEPS
    // ================================================================
    function openWizard(id = null) {
        currentStep = 1;
        updateWizardUI();

        // Poblar selects desde catálogos de forma segura
        try {
            if (window.Catalogo) {
                const _fill = (id, data, valKey = 'id', textKey = 'nombre') => {
                    const el = document.getElementById(id);
                    if (!el) return;
                    const currentVal = el.value;
                    el.innerHTML = (id === 'w-tipo-doc' || id === 'w-estado') ? '' : `<option value="">-- Seleccione ${el.previousElementSibling?.textContent.replace('*','').trim() || ''} --</option>`;
                    data.forEach(item => {
                        const val = item[valKey];
                        const txt = item[textKey];
                        el.innerHTML += `<option value="${val}">${txt}</option>`;
                    });
                    if (currentVal) el.value = currentVal;
                };

                const _fillWithInactive = (selectId, catalogo, currentId) => {
                    if (!currentId) return;
                    const item = window.Catalogo.getById(catalogo, currentId);
                    if (item && item.estado !== 'Activo') {
                        const el = document.getElementById(selectId);
                        if (el && !el.querySelector(`option[value="${item.id}"]`)) {
                            el.innerHTML += `<option value="${item.id}">${item.nombre} (Inactivo)</option>`;
                        }
                    }
                };

                _fill('w-area', window.Catalogo.getAreas(true));
                _fill('w-regimen', window.Catalogo.getRegimenes(true));
                _fill('w-establecimiento', window.Catalogo.getEstablecimientos(true));
                _fill('w-horario', window.Catalogo.getHorarios(true));
                _fill('w-tipo-contrato', window.Catalogo.getTiposContrato(true));
                _fill('w-motivo-baja-select', window.Catalogo.getMotivosCese(true));
                _fill('w-estado-civil', window.Catalogo.getEstadosCiviles(true));
                _fill('w-tipo-doc', window.Catalogo.getTiposDocumento(true));
                _fill('w-banco', window.Catalogo.getBancos(true));
                _fill('w-afp', window.Catalogo.getSistemasPensionarios(true));
                _fill('w-estado', window.Catalogo.getEstadosLaborales(true));
                _fill('w-rol-proyecto', window.Catalogo.getRolesProyecto(true));
                
                // Nuevos catálogos
                _fill('w-modalidad', window.Catalogo.getModalidades(true));
                _fill('w-jornada', window.Catalogo.getJornadas(true));
                _fill('w-nacionalidad', window.Catalogo.getNacionalidades(true));
                _fill('w-centro-costo', window.Catalogo.getCentrosCosto(true));

                // Si estamos editando, asegurar que los valores inactivos aparezcan
                if (id) {
                    const w = trabajadores.find(t => t.id === id);
                    if (w) {
                        _fillWithInactive('w-area', 'areas', w.areaId);
                        _fillWithInactive('w-regimen', 'regimenes', w.regimenId);
                        _fillWithInactive('w-establecimiento', 'establecimientos', w.establecimientoId);
                        _fillWithInactive('w-horario', 'horarios', w.horarioId);
                        _fillWithInactive('w-tipo-contrato', 'tiposContrato', w.tipoContratoId);
                        _fillWithInactive('w-motivo-baja-select', 'motivosCese', w.motivoCeseId);
                        _fillWithInactive('w-estado-civil', 'estadosCiviles', w.estadoCivilId);
                        _fillWithInactive('w-tipo-doc', 'tiposDocumento', w.tipoDocumentoId);
                        _fillWithInactive('w-banco', 'bancos', w.bancoId);
                        _fillWithInactive('w-afp', 'sistemasPensionarios', w.sistemaPensionarioId);
                        _fillWithInactive('w-estado', 'estadosLaborales', w.estadoLaboralId);
                        _fillWithInactive('w-rol-proyecto', 'rolesProyecto', w.rolProyectoId);
                        _fillWithInactive('w-modalidad', 'modalidades', w.modalidadId);
                        _fillWithInactive('w-jornada', 'jornadas', w.jornadaId);
                        _fillWithInactive('w-nacionalidad', 'nacionalidades', w.nacionalidadId);
                        _fillWithInactive('w-centro-costo', 'centrosCosto', w.centroCostoId);
                    }
                }
            }
        } catch (e) { console.error("Error poblando catálogos:", e); }

        // Proyectos
        try {
            const selProy = document.getElementById('w-proyecto');
            if (selProy) {
                selProy.innerHTML = '<option value="">-- Sin proyecto asignado --</option>';
                const proyectos = JSON.parse(localStorage.getItem('sys_proyectos') || '[]');
                proyectos.filter(p => !['Cerrado','Finalizado'].includes(p.estado)).forEach(p => {
                    selProy.innerHTML += `<option value="${p.nombre}">${p.nombre}</option>`;
                });
            }
        } catch (e) {}

        if (id) {
            currentWizardWorker = trabajadores.find(t => t.id === id);
            if (!currentWizardWorker) return;
            const w = currentWizardWorker;

            // Panel 1
            const previewImg = document.getElementById('w-photo-img');
            if (previewImg) {
                if (w.foto) {
                    previewImg.src = w.foto;
                    previewImg.style.display = 'block';
                } else {
                    previewImg.src = '';
                    previewImg.style.display = 'none';
                }
            }
            _setVal('w-nombres', w.nombre);
            _setVal('w-apellidos', w.apellidos);
            _setVal('w-tipo-doc', w.tipoDocumentoId);
            _setVal('w-doc', w.documento);
            _setVal('w-nacimiento', w.fechaNacimiento);
            updateAgeDisplay();
            _setVal('w-sexo', w.sexo);
            _setVal('w-nacionalidad', w.nacionalidadId);
            _setVal('w-estado-civil', w.estadoCivilId);
            _setVal('w-celular', w.celular);
            _setVal('w-email', w.email);
            _setVal('w-email-corp', w.emailCorp);
            _setVal('w-direccion', w.direccion);
            _setVal('w-dpto', w.departamento);
            _setVal('w-provincia', w.provincia);
            _setVal('w-distrito', w.distrito);
            _setVal('w-lugar-origen', w.lugarOrigen);
            _setVal('w-emer-nombre', w.emerNombre);
            _setVal('w-emer-tel', w.emerTel);

            // Panel 2
            _setVal('w-cod-interno', w.codInterno);
            _setVal('w-ingreso', w.fechaIngreso);
            
            if (window.Catalogo) {
                _setVal('w-area', w.areaId);
                updatePuestosCascada();
                _setVal('w-puesto', w.puestoId);
            }

            _setVal('w-establecimiento', w.establecimientoId);
            _setVal('w-horario', w.horarioId);
            _setVal('w-modalidad', w.modalidadId);
            _setVal('w-jornada', w.jornadaId);
            _setVal('w-jefe', w.jefeInmediato);
            _setVal('w-centro-costo', w.centroCostoId);
            _setVal('w-proyecto', w.proyectoAsignado);
            _setVal('w-rol-proyecto', w.rolProyectoId);

            // Panel 3
            _setVal('w-regimen', w.regimenId);
            _setVal('w-tipo-contrato', w.tipoContratoId);
            _setVal('w-contrato-inicio', w.contratoInicio);
            _setVal('w-contrato-fin', w.contratoFin);
            _setVal('w-sueldo', w.sueldoBasico);
            _setVal('w-banco', w.bancoId);
            _setVal('w-num-cuenta', w.numCuenta);
            _setVal('w-cci', w.cci);
            _setVal('w-afp', w.sistemaPensionarioId);
            _setVal('w-cuspp', w.cuspp);

            const tieneAsig = !!(w.asigFamiliar && parseFloat(w.asigFamiliar) > 0);
            const chkAsig = document.getElementById('w-asig-fam-check');
            if (chkAsig) {
                chkAsig.checked = tieneAsig;
                const inpAsig = document.getElementById('w-asig-fam');
                if (inpAsig) {
                    inpAsig.disabled = !tieneAsig;
                    inpAsig.value = tieneAsig ? (w.asigFamiliar || '') : '';
                }
            }

            // Panel 4
            _setVal('w-essalud', w.essalud || 'ESSALUD REGULAR');
            const tieneEPS = !!(w.epsNombre);
            const chkEps = document.getElementById('w-eps-check');
            if (chkEps) {
                chkEps.checked = tieneEPS;
                const grpEps = document.getElementById('group-eps');
                if (grpEps) grpEps.classList.toggle('hidden', !tieneEPS);
                _setVal('w-eps-nombre', w.epsNombre);
            }
            const chkSctrS = document.getElementById('w-sctr-salud');
            if (chkSctrS) chkSctrS.checked = !!(w.sctrSalud);
            const chkSctrP = document.getElementById('w-sctr-pension');
            if (chkSctrP) chkSctrP.checked = !!(w.sctrPension);

            // Panel 5
            _setVal('w-estado', w.estadoLaboralId || (w.estado === 'Activo' ? 1 : ''));
            toggleBaja();
            _setVal('w-motivo-baja-select', w.motivoCeseId);
            _setVal('w-fecha-baja', w.fechaBaja);
            _setVal('w-baja-obs', w.bajaObs);

        } else {
            currentWizardWorker = null;
            // Limpiar foto
            const previewImg = document.getElementById('w-photo-img');
            if (previewImg) {
                previewImg.src = '';
                previewImg.style.display = 'none';
            }
            document.querySelectorAll('#wizard-modal input, #wizard-modal textarea').forEach(i => {
                if (i.type === 'checkbox') i.checked = false;
                else i.value = '';
            });
            document.querySelectorAll('#wizard-modal select').forEach(s => s.selectedIndex = 0);
            
            if (window.Catalogo) {
                updatePuestosCascada();
            }

            const _safeSet = (id, val) => {
                const el = document.getElementById(id);
                if (el) {
                    const options = Array.from(el.options).map(o => o.value);
                    if (options.includes(val)) el.value = val;
                }
            };
            
            _safeSet('w-essalud', 'ESSALUD REGULAR');
            
            if (window.Catalogo) {
                const afpInt = window.Catalogo.getSistemasPensionarios(true).find(e => e.nombre.includes('Integra'));
                if (afpInt) _safeSet('w-afp', afpInt.id.toString());
                
                const activeSt = window.Catalogo.getEstadosLaborales(true).find(e => e.nombre === 'Activo');
                if (activeSt) _safeSet('w-estado', activeSt.id.toString());
            }
            
            const grpEps = document.getElementById('group-eps');
            if (grpEps) grpEps.classList.add('hidden');
            const inpAsig = document.getElementById('w-asig-fam');
            if (inpAsig) inpAsig.disabled = true;
            
            updatePuestosCascada();
            toggleBaja();
            updateAgeDisplay();
        }

        toggleCUSPP();
        toggleFechaFin();

        const modal = document.getElementById('wizard-modal');
        if (modal) modal.style.display = 'flex';
        if (window.lucide) lucide.createIcons();
    }

    function _setVal(id, val) {
        const el = document.getElementById(id);
        if (el && val !== undefined && val !== null) {
            if (el.tagName === 'SELECT' && val !== '') {
                const options = Array.from(el.options).map(o => o.value);
                if (!options.includes(val.toString())) {
                    el.innerHTML += `<option value="${val}" data-nombre="${val}">${val}</option>`;
                }
            }
            el.value = val;
        }
    }

    function closeWizard() {
        document.getElementById('wizard-modal').style.display = 'none';
        currentWizardWorker = null;
    }

    function changeStep(dir) {
        // Validaciones al avanzar
        if (dir === 1 && currentStep === 1) {
            if (!document.getElementById('w-nombres').value.trim() ||
                !document.getElementById('w-doc').value.trim()) {
                return Validaciones.mostrarError('Complete los campos obligatorios: Nombres y Número de Documento.');
            }
        }
        if (dir === 1 && currentStep === 2) {
            if (!document.getElementById('w-ingreso').value) {
                return Validaciones.mostrarError('La fecha de ingreso es obligatoria.');
            }
        }
        const newStep = currentStep + dir;
        if (newStep < 1 || newStep > TOTAL_STEPS) return;
        currentStep = newStep;
        updateWizardUI();
    }

    function updateWizardUI() {
        document.querySelectorAll('.wizard-panel').forEach(p => p.classList.remove('active'));
        document.getElementById(`panel-${currentStep}`).classList.add('active');

        document.querySelectorAll('.step-indicator').forEach(i => {
            i.classList.remove('active', 'completed');
            const n = parseInt(i.id.split('-')[1]);
            if (n < currentStep) i.classList.add('completed');
            if (n === currentStep) i.classList.add('active');
        });

        document.getElementById('btn-prev').style.display = currentStep === 1 ? 'none' : 'inline-flex';
        if (currentStep === TOTAL_STEPS) {
            document.getElementById('btn-next').classList.add('hidden');
            document.getElementById('btn-save').classList.remove('hidden');
        } else {
            document.getElementById('btn-next').classList.remove('hidden');
            document.getElementById('btn-save').classList.add('hidden');
        }
    }

    // ================================================================
    // GUARDAR TRABAJADOR
    // ================================================================
    function saveWorker() {
        const isEditing = currentWizardWorker !== null;
        const nombre = document.getElementById('w-nombres').value.trim();
        const ap     = document.getElementById('w-apellidos').value.trim();
        const doc    = document.getElementById('w-doc').value.trim();

        if (!nombre || !doc) return Validaciones.mostrarError('Nombre y documento son obligatorios.');

        let targetId = isEditing
            ? currentWizardWorker.id
            : (trabajadores.length ? Math.max(...trabajadores.map(w => w.id)) + 1 : 1);

        if (window.Validaciones.esDuplicado(trabajadores, 'documento', doc, isEditing ? targetId : null)) {
            return window.Validaciones.mostrarError('Ya existe un trabajador con este documento.');
        }

        const selEst = document.getElementById('w-estado');
        let estNombre = 'Activo';
        if (selEst && selEst.selectedIndex >= 0) {
            estNombre = selEst.options[selEst.selectedIndex].text;
        }
        const isNotActive = estNombre !== 'Activo';
        const motivoBaja = document.getElementById('w-motivo-baja-select').value;
        if (isNotActive && !motivoBaja) {
            return window.Validaciones.mostrarError('Seleccione el motivo de baja o cambio de estado.');
        }

        const tieneAsig = document.getElementById('w-asig-fam-check').checked;
        const tieneEPS  = document.getElementById('w-eps-check').checked;

        // Obtener nombre del área desde el ID seleccionado
        let areaNombre = '';
        const areaSel = document.getElementById('w-area');
        if (areaSel && areaSel.selectedIndex >= 0) {
            areaNombre = areaSel.options[areaSel.selectedIndex].getAttribute('data-nombre') || areaSel.value;
        }

        const payload = {
            id: targetId,
            foto: document.getElementById('w-photo-img')?.src || null,
            // Panel 1
            nombre,
            apellidos: ap,
            tipoDocumentoId: parseInt(document.getElementById('w-tipo-doc').value) || null,
            documento:     doc,
            fechaNacimiento: document.getElementById('w-nacimiento').value || null,
            sexo:          document.getElementById('w-sexo').value,
            nacionalidadId: parseInt(document.getElementById('w-nacionalidad').value) || null,
            estadoCivilId: parseInt(document.getElementById('w-estado-civil').value) || null,
            celular:       document.getElementById('w-celular').value.trim(),
            email:         document.getElementById('w-email').value.trim(),
            emailCorp:     document.getElementById('w-email-corp').value.trim(),
            direccion:     document.getElementById('w-direccion').value.trim(),
            departamento:  document.getElementById('w-dpto').value.trim(),
            provincia:     document.getElementById('w-provincia').value.trim(),
            distrito:      document.getElementById('w-distrito').value.trim(),
            lugarOrigen:   document.getElementById('w-lugar-origen').value.trim(),
            emerNombre:    document.getElementById('w-emer-nombre').value.trim(),
            emerTel:       document.getElementById('w-emer-tel').value.trim(),
            // Panel 2
            codInterno:      document.getElementById('w-cod-interno').value.trim(),
            fechaIngreso:    document.getElementById('w-ingreso').value || null,
            areaId:          parseInt(document.getElementById('w-area').value) || null,
            puestoId:        parseInt(document.getElementById('w-puesto').value) || null,
            establecimientoId: parseInt(document.getElementById('w-establecimiento').value) || null,
            horarioId:       parseInt(document.getElementById('w-horario').value) || null,
            modalidadId:     parseInt(document.getElementById('w-modalidad').value) || null,
            jornadaId:       parseInt(document.getElementById('w-jornada').value) || null,
            jefeInmediato:   document.getElementById('w-jefe').value.trim(),
            centroCostoId:   parseInt(document.getElementById('w-centro-costo').value) || null,
            proyectoAsignado: document.getElementById('w-proyecto').value,
            rolProyectoId:   parseInt(document.getElementById('w-rol-proyecto').value) || null,
            // Panel 3
            regimenId:       parseInt(document.getElementById('w-regimen').value) || null,
            tipoContratoId:  parseInt(document.getElementById('w-tipo-contrato').value) || null,
            contratoInicio:  document.getElementById('w-contrato-inicio').value || null,
            contratoFin:     document.getElementById('w-contrato-fin').value || null,
            sueldoBasico:    parseFloat(document.getElementById('w-sueldo').value) || null,
            asigFamiliar:    tieneAsig ? (parseFloat(document.getElementById('w-asig-fam').value) || 0) : null,
            bancoId:         parseInt(document.getElementById('w-banco').value) || null,
            numCuenta:       document.getElementById('w-num-cuenta').value.trim(),
            cci:             document.getElementById('w-cci').value.trim(),
            sistemaPensionarioId: parseInt(document.getElementById('w-afp').value) || null,
            cuspp:           document.getElementById('w-cuspp').value.trim(),
            // Panel 4
            essalud:         document.getElementById('w-essalud').value,
            epsNombre:       tieneEPS ? document.getElementById('w-eps-nombre').value.trim() : null,
            sctrSalud:       document.getElementById('w-sctr-salud').checked,
            sctrPension:     document.getElementById('w-sctr-pension').checked,
            // Panel 5
            estadoLaboralId: parseInt(document.getElementById('w-estado').value) || null,
            fechaBaja:       isNotActive ? (document.getElementById('w-fecha-baja').value || null) : null,
            motivoCeseId:    isNotActive ? parseInt(motivoBaja) : null,
            bajaObs:         isNotActive ? document.getElementById('w-baja-obs').value.trim() : null,
        };

        // Mantener compatibilidad con el campo 'estado' (string) para filtros actuales
        const estadoObj = window.Catalogo?.getById('estadosLaborales', payload.estadoLaboralId);
        payload.estado = estadoObj ? estadoObj.nombre : 'Activo';

        if (isEditing) {
            const idx = trabajadores.findIndex(t => t.id === targetId);
            if (idx !== -1) trabajadores[idx] = payload;
        } else {
            trabajadores.push(payload);
        }

        guardarDB();
        renderTable();
        closeWizard();
        Validaciones.mostrarExito(isEditing ? 'Datos del trabajador actualizados.' : 'Trabajador registrado exitosamente.');
    }

    // ================================================================
    // TABLA DE TRABAJADORES
    // ================================================================
    function renderTable() {
        const container = document.getElementById('trabajadores-tables-container');
        if (!container) return;

        const sf = (document.getElementById('search-worker')?.value || '').toLowerCase();

        const trFilt = trabajadores.filter(t => {
            const mText = (`${t.nombre} ${t.apellidos} ${t.documento}`).toLowerCase().includes(sf);
            const mEst  = viewingInactives ? t.estado !== 'Activo' : t.estado === 'Activo';
            return mText && mEst;
        });

        if (trFilt.length === 0) {
            container.innerHTML = `<div style="text-align:center; padding:2rem; color:var(--text-muted)">No se encontraron trabajadores en este estado.</div>`;
            return;
        }

        // Agrupar por régimen
        const groups = {};
        trFilt.forEach(t => {
            const r = resolveCat('regimenes', t.regimenId) || 'Sin Régimen';
            if (!groups[r]) groups[r] = [];
            groups[r].push(t);
        });

        const statusLabel = viewingInactives ? 'Inactivos' : 'Activos';
        container.innerHTML = '';

        for (const reg in groups) {
            const list = groups[reg];
            let html = `
            <div style="border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;">
                <div style="background:${viewingInactives ? '#fef2f2' : '#f8fafc'};padding:1rem 1.5rem;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
                    <h3 style="margin:0;font-size:1rem;font-weight:600;">Categoría ${reg}</h3>
                    <span class="badge ${viewingInactives ? 'badge-red' : 'badge-green'}">${list.length} ${statusLabel}</span>
                </div>
                <div style="overflow-x:auto;">
                <table class="data-table" style="margin:0;border:none;border-radius:0;min-width:750px;">
                        <tr>
                            <th>Documento</th>
                            <th>Nombre Completo</th>
                            <th>Ubicación</th>
                            <th>Contacto</th>
                            <th>Puesto / Área</th>
                            <th>Sede</th>
                            <th>Ingreso</th>
                            <th>Modalidad</th>
                            <th>Estado</th>
                            <th style="text-align:right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>`;

            list.forEach(t => {
                const stColor  = t.estado === 'Activo' ? 'badge-green' : 'badge-red';
                const modalNombre = resolveCat('modalidades', t.modalidadId);
                const modColor = modalNombre === 'Remoto' ? 'badge-blue' : modalNombre === 'Híbrido' ? 'badge-purple' : 'badge-gray';
                const fIngArr  = (t.fechaIngreso || '').split('-');
                const displayIngreso = fIngArr.length === 3 ? `${fIngArr[2]}/${fIngArr[1]}/${fIngArr[0]}` : (t.fechaIngreso || '—');
                
                // Limpiar número para WhatsApp (solo dígitos)
                const whatsappNum = (t.celular || '').replace(/\D/g, '');
                const whatsappLink = whatsappNum 
                    ? `<a href="https://wa.me/51${whatsappNum}" target="_blank" class="btn btn-outline" style="padding:0.3rem; border-color:#25D366; color:#25D366;" title="Enviar WhatsApp">
                        <i data-lucide="message-circle" style="width:14px; fill:#25D366; fill-opacity:0.1;"></i>
                       </a>` 
                    : '<span style="color:var(--text-muted); font-size:0.75rem;">—</span>';

                // Lógica académica integrada
                let academicBadge = "";
                if (window.Academico) {
                    const status = window.Academico.getStatus(t.id);
                    if (status.label !== "Sin horario registrado") {
                        academicBadge = `
                            <div style="margin-top:0.35rem; display:flex; align-items:center; gap:0.35rem; cursor:help;" title="Estado Académico: ${status.label}">
                                <i data-lucide="graduation-cap" style="width:12px; color:var(--accent);"></i>
                                <span style="font-size:0.65rem; font-weight:700; color:var(--accent); text-transform:uppercase;">${status.label.split(':')[0]}</span>
                            </div>
                        `;
                    }
                }

                html += `
                <tr>
                    <td style="font-family:monospace;font-weight:600;">${t.documento}</td>
                    <td style="font-weight:600;">
                        ${t.nombre} ${t.apellidos}
                        ${academicBadge}
                    </td>
                    <td>
                        <div style="font-size:0.85rem;font-weight:500;" title="Dpto / Prov / Dist">
                            ${[t.departamento, t.provincia, t.distrito].filter(Boolean).join(' / ') || '—'}
                        </div>
                        <div style="font-size:0.75rem;color:var(--text-muted);" title="País">
                            ${t.lugarOrigen ? `País: ${t.lugarOrigen}` : '—'}
                        </div>
                    </td>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.5rem;">
                            <span style="font-size:0.85rem;">${t.celular || '—'}</span>
                            ${whatsappLink}
                        </div>
                    </td>
                    <td>
                        <span style="display:block;">${resolveCat('puestos', t.puestoId)}</span>
                        <span style="font-size:0.75rem;color:var(--text-muted);">${resolveCat('areas', t.areaId)}</span>
                    </td>
                    <td style="font-size:0.82rem;">${resolveCat('establecimientos', t.establecimientoId)}</td>
                    <td>${displayIngreso}</td>
                    <td><span class="badge ${modColor}">${modalNombre}</span></td>
                    <td><span class="badge ${stColor}">${t.estado}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                        <button class="btn btn-outline" style="padding:0.4rem; border-color:#e11d48; color:#e11d48;" onclick="window.Trabajadores.exportToPDF(${t.id})" title="Descargar Ficha PDF">
                            <i data-lucide="file-text" style="width:15px;"></i>
                        </button>
                        <button class="btn btn-outline" style="padding:0.4rem;" onclick="window.Trabajadores.openWizard(${t.id})" title="Editar ficha">
                            <i data-lucide="edit-3" style="width:15px;"></i>
                        </button>
                    </td>
                </tr>`;
            });

            html += `</tbody></table></div></div>`;
            container.innerHTML += html;
        }

        if (window.lucide) lucide.createIcons();
    }

    function toggleInactivosView() {
        viewingInactives = !viewingInactives;
        const btn = document.getElementById('btn-toggle-inactivos-trabajadores');
        if (btn) {
            if (viewingInactives) {
                btn.innerHTML = '<i data-lucide="arrow-left"></i> Volver a Activos';
                btn.classList.add('btn-primary');
                btn.classList.remove('btn-outline');
            } else {
                btn.innerHTML = '<i data-lucide="archive"></i> Ver Inactivos';
                btn.classList.remove('btn-primary');
                btn.classList.add('btn-outline');
            }
        }
        if (window.lucide) lucide.createIcons();
        renderTable();
    }

    // ================================================================
    // EXPORTACIÓN / IMPORTACIÓN EXCEL
    // ================================================================
    const EXCEL_HEADERS = [
        "Nombres","Apellidos","Tipo_Doc","Numero_Documento","Fecha_Nacimiento","Sexo",
        "Nacionalidad","Estado_Civil","Celular","Correo","Correo_Corporativo",
        "Direccion","Departamento","Provincia","Distrito","Lugar_Origen",
        "Fecha_Ingreso","Codigo_Interno","Area","Puesto","Establecimiento",
        "Modalidad","Jornada","Horario","Jefe_Inmediato","Centro_Costo","Proyecto","Rol_Proyecto",
        "Regimen","Tipo_Contrato","Contrato_Inicio","Contrato_Fin",
        "Sueldo_Basico","Asig_Familiar","Banco","Num_Cuenta","CCI",
        "Sistema_Pension","CUSPP","Seguridad_Social","EPS","SCTR_Salud","SCTR_Pension",
        "Estado"
    ];

    function _fmtDate(isoStr) {
        if (!isoStr) return '';
        const parts = isoStr.split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoStr;
    }

    function exportToExcel() {
        if (typeof XLSX === 'undefined') return window.Validaciones?.mostrarError('Librería Excel no cargada.');
        if (!trabajadores.length) return window.Validaciones?.mostrarError('No hay trabajadores para exportar.');

        const rows = trabajadores.map(t => [
            t.nombre, t.apellidos, resolveCat('tiposDocumento', t.tipoDocumentoId) || (t.documento?.length > 8 ? 'CE' : 'DNI'),
            t.documento, _fmtDate(t.fechaNacimiento), t.sexo || '', resolveCat('nacionalidades', t.nacionalidadId) || '',
            resolveCat('estadosCiviles', t.estadoCivilId) || '', t.celular || '', t.email || '', t.emailCorp || '',
            t.direccion || '', t.departamento || '', t.provincia || '', t.distrito || '', t.lugarOrigen || '',
            _fmtDate(t.fechaIngreso), t.codInterno || '', resolveCat('areas', t.areaId) || '', resolveCat('puestos', t.puestoId) || '',
            resolveCat('establecimientos', t.establecimientoId) || '', resolveCat('modalidades', t.modalidadId) || '', resolveCat('jornadas', t.jornadaId) || '', resolveCat('horarios', t.horarioId) || '',
            t.jefeInmediato || '', resolveCat('centrosCosto', t.centroCostoId) || '', t.proyectoAsignado || '', resolveCat('rolesProyecto', t.rolProyectoId) || '',
            resolveCat('regimenes', t.regimenId) || '', resolveCat('tiposContrato', t.tipoContratoId) || '', _fmtDate(t.contratoInicio), _fmtDate(t.contratoFin),
            t.sueldoBasico || '', t.asigFamiliar || '', resolveCat('bancos', t.bancoId) || '', t.numCuenta || '', t.cci || '',
            resolveCat('sistemasPensionarios', t.sistemaPensionarioId) || '', t.cuspp || '', t.essalud || '',
            t.epsNombre || '', t.sctrSalud ? 'Sí' : 'No', t.sctrPension ? 'Sí' : 'No',
            t.estado
        ]);

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS, ...rows]);
        // Ancho de columnas
        ws['!cols'] = EXCEL_HEADERS.map(() => ({ wch: 18 }));
        XLSX.utils.book_append_sheet(wb, ws, 'Trabajadores');
        XLSX.writeFile(wb, 'reporte_trabajadores.xlsx');
    }

    function downloadExcelTemplate() {
        if (typeof XLSX === 'undefined') return window.Validaciones?.mostrarError('Librería Excel no cargada.');
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS]);
        ws['!cols'] = EXCEL_HEADERS.map(() => ({ wch: 18 }));
        XLSX.utils.book_append_sheet(wb, ws, 'Trabajadores');
        XLSX.writeFile(wb, 'plantilla_trabajadores.xlsx');
    }

    function importFromExcel(event) {
        if (typeof XLSX === 'undefined') return window.Validaciones?.mostrarError('Librería Excel no cargada.');
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            const data = new Uint8Array(e.target.result);
            try {
                const workbook = XLSX.read(data, { type: 'array' });
                if (!workbook.SheetNames.includes('Trabajadores')) {
                    return Validaciones.mostrarError("El archivo no tiene la hoja 'Trabajadores'.");
                }
                const worksheet = workbook.Sheets['Trabajadores'];
                const records   = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                if (records.length < 2) return Validaciones.mostrarError('Archivo vacío o sin datos.');

                const actualHeaders = records[0].map(h => (h || '').toString().trim());
                // Columnas mínimas obligatorias (compatibilidad hacia atrás)
                const minRequired = ["Nombres","Apellidos","Tipo_Doc","Numero_Documento","Fecha_Ingreso","Area","Puesto","Estado"];
                const missing = minRequired.filter(h => !actualHeaders.includes(h));
                if (missing.length) {
                    return Validaciones.mostrarError(`Columnas faltantes: ${missing.join(', ')}`);
                }

                const idx = {};
                actualHeaders.forEach((h, i) => idx[h] = i);

                const activeAreas    = window.Catalogo ? window.Catalogo.getAreas(true).map(a => a.nombre)    : [];
                const activePuestos  = window.Catalogo ? window.Catalogo.getPuestos(null, true).map(p => p.nombre) : [];
                const activeReg      = window.Catalogo ? window.Catalogo.getRegimenes(true).map(r => r.nombre) : [];

                const parseDateCell = (val) => {
                    if (val === null || val === undefined || val === '') return null;
                    if (typeof val === 'number') {
                        try {
                            const p = XLSX.SSF.parse_date_code(val);
                            if (p) return `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`;
                        } catch(e) { return null; }
                    }
                    const str   = val.toString().trim();
                    const match = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
                    if (match) {
                        let y = match[3];
                        if (y.length === 2) y = '20' + y;
                        return `${y}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`;
                    }
                    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
                    return null;
                };

                const _cell = (row, key) => {
                    const i = idx[key];
                    return i !== undefined ? (row[i] || '').toString().trim() : '';
                };

                const newTrabs  = [...trabajadores];
                let lastId      = newTrabs.length ? Math.max(...newTrabs.map(t => t.id)) : 0;
                let hasErrors   = false;
                let errorMsg    = '';
                const fileDnis  = new Set();

                for (let i = 1; i < records.length; i++) {
                    const row = records[i];
                    if (!row.length || row.every(c => !c || c.toString().trim() === '')) continue;

                    const nombres  = _cell(row, 'Nombres');
                    const apellidos = _cell(row, 'Apellidos');
                    const tipoDoc  = _cell(row, 'Tipo_Doc');
                    const numDoc   = _cell(row, 'Numero_Documento');
                    const fecIngRaw = idx['Fecha_Ingreso'] !== undefined ? row[idx['Fecha_Ingreso']] : undefined;
                    const area     = _cell(row, 'Area');
                    const puesto   = _cell(row, 'Puesto');
                    const estado   = _cell(row, 'Estado');

                    if (!nombres || !apellidos || !tipoDoc || !numDoc || fecIngRaw === undefined || fecIngRaw === '' || !area || !puesto || !estado) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Campos obligatorios vacíos.`; break;
                    }
                    if (tipoDoc !== 'DNI' && tipoDoc !== 'CE') {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Tipo_Doc debe ser 'DNI' o 'CE'.`; break;
                    }
                    if (tipoDoc === 'DNI' && !/^\d{8}$/.test(numDoc)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: DNI debe tener 8 dígitos.`; break;
                    }
                    if (fileDnis.has(numDoc)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Documento ${numDoc} duplicado en el archivo.`; break;
                    }
                    fileDnis.add(numDoc);
                    if (newTrabs.some(t => t.documento === numDoc)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Documento ${numDoc} ya existe en el sistema.`; break;
                    }
                    const isoFecIng = parseDateCell(fecIngRaw);
                    if (!isoFecIng) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Fecha de ingreso incorrecta (use DD/MM/YYYY).`; break;
                    }
                    if (!activeAreas.includes(area)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Área '${area}' no existe o está inactiva.`; break;
                    }
                    if (!activePuestos.includes(puesto)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Puesto '${puesto}' no existe o está inactivo.`; break;
                    }
                    const regimen = _cell(row, 'Regimen');
                    if (regimen && !activeReg.includes(regimen)) {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Régimen '${regimen}' no existe o está inactivo.`; break;
                    }
                    if (estado !== 'Activo' && estado !== 'Inactivo') {
                        hasErrors = true; errorMsg = `Fila ${i+1}: Estado inválido (Activo / Inactivo).`; break;
                    }

                    const fecNacRaw = idx['Fecha_Nacimiento'] !== undefined ? row[idx['Fecha_Nacimiento']] : null;
                    const isoFecNac = fecNacRaw ? parseDateCell(fecNacRaw) : null;

                    newTrabs.push({
                        id:              ++lastId,
                        nombre:          nombres,
                        apellidos,
                        tipoDoc,
                        documento:       numDoc,
                        fechaNacimiento: isoFecNac,
                        sexo:            _cell(row, 'Sexo'),
                        nacionalidad:    _cell(row, 'Nacionalidad'),
                        estadoCivil:     _cell(row, 'Estado_Civil'),
                        celular:         _cell(row, 'Celular'),
                        email:           _cell(row, 'Correo'),
                        emailCorp:       _cell(row, 'Correo_Corporativo'),
                        direccion:       _cell(row, 'Direccion'),
                        departamento:    _cell(row, 'Departamento'),
                        provincia:       _cell(row, 'Provincia'),
                        distrito:        _cell(row, 'Distrito'),
                        lugarOrigen:     _cell(row, 'Lugar_Origen'),
                        fechaIngreso:    isoFecIng,
                        codInterno:      _cell(row, 'Codigo_Interno'),
                        area,
                        puesto,
                        establecimiento: _cell(row, 'Establecimiento'),
                        modalidad:       _cell(row, 'Modalidad'),
                        jornada:         _cell(row, 'Jornada'),
                        horario:         _cell(row, 'Horario'),
                        jefeInmediato:   _cell(row, 'Jefe_Inmediato'),
                        centroCosto:     _cell(row, 'Centro_Costo'),
                        proyectoAsignado: _cell(row, 'Proyecto'),
                        rolProyecto:      _cell(row, 'Rol_Proyecto'),
                        regimen:         regimen || 'Sin régimen',
                        tipoContrato:    _cell(row, 'Tipo_Contrato'),
                        contratoInicio:  parseDateCell(idx['Contrato_Inicio'] !== undefined ? row[idx['Contrato_Inicio']] : null),
                        contratoFin:     parseDateCell(idx['Contrato_Fin']    !== undefined ? row[idx['Contrato_Fin']]    : null),
                        sueldoBasico:    parseFloat(_cell(row, 'Sueldo_Basico')) || null,
                        asigFamiliar:    parseFloat(_cell(row, 'Asig_Familiar')) || null,
                        banco:           _cell(row, 'Banco'),
                        numCuenta:       _cell(row, 'Num_Cuenta'),
                        cci:             _cell(row, 'CCI'),
                        sistemaPension:  _cell(row, 'Sistema_Pension'),
                        cuspp:           _cell(row, 'CUSPP'),
                        essalud:         _cell(row, 'Seguridad_Social') || 'ESSALUD REGULAR',
                        epsNombre:       _cell(row, 'EPS'),
                        sctrSalud:       _cell(row, 'SCTR_Salud') === 'Sí',
                        sctrPension:     _cell(row, 'SCTR_Pension') === 'Sí',
                        estado
                    });
                }

                if (hasErrors) {
                    Validaciones.mostrarError('Error al importar: ' + errorMsg + ' (archivo rechazado)');
                } else {
                    trabajadores = newTrabs;
                    guardarDB();
                    renderTable();
                    Validaciones.mostrarExito('Importación completada exitosamente.');
                }
            } catch (err) {
                console.error(err);
                Validaciones.mostrarError('Error leyendo el archivo Excel.');
            }
            event.target.value = '';
        };
        reader.readAsArrayBuffer(file);
    }

    // Backward-compat stub
    function updatePuestosCascada() {
        const areaId = document.getElementById('w-area').value;
        const selPuesto = document.getElementById('w-puesto');
        if (!selPuesto) return;

        // Guardar valor actual por si se está editando
        const currentVal = selPuesto.value;

        selPuesto.innerHTML = '<option value="">-- Seleccione Puesto --</option>';
        
        if (window.Catalogo && areaId) {
            window.Catalogo.getPuestos(areaId, true).forEach(p => {
                selPuesto.innerHTML += `<option value="${p.id}">${p.nombre}</option>`;
            });
        } else if (window.Catalogo) {
            window.Catalogo.getPuestos(null, true).forEach(p => {
                selPuesto.innerHTML += `<option value="${p.id}">${p.nombre}</option>`;
            });
        }
        
        // Restaurar valor si existe en el nuevo set
        if (currentVal) selPuesto.value = currentVal;
    }

    function handlePhotoUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const previewImg = document.getElementById('w-photo-img');
            if (previewImg) {
                previewImg.src = e.target.result;
                previewImg.style.display = 'block';
            }
        };
        reader.readAsDataURL(file);
    }

    function exportToPDF(id) {
        const t = trabajadores.find(w => w.id === id);
        if (!t) return;

        const printWindow = window.open('', '_blank');
        const photoHtml = t.foto 
            ? `<img src="${t.foto}" style="width:140px; height:140px; border-radius:10px; object-fit:cover; border:3px solid #f1f5f9;">`
            : `<div style="width:140px; height:140px; border-radius:10px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; color:#94a3b8; border:1px dashed #cbd5e1;">Sin Foto</div>`;

        printWindow.document.write(`
            <html>
            <head>
                <title>Ficha Trabajador - ${t.nombre} ${t.apellidos}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
                    body { font-family: 'Inter', sans-serif; color: #1e293b; padding: 40px; line-height: 1.5; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
                    .header-info h1 { margin: 0; font-size: 24px; color: #0f172a; }
                    .header-info p { margin: 5px 0 0 0; color: #64748b; font-size: 14px; }
                    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-top: 10px; }
                    .badge-green { background: #dcfce7; color: #166534; }
                    .badge-red { background: #fee2e2; color: #991b1b; }
                    .section { margin-bottom: 30px; }
                    .section-title { font-size: 14px; font-weight: 700; color: #3b82f6; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 15px; }
                    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px 30px; }
                    .info-item label { display: block; font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-bottom: 2px; }
                    .info-item span { font-size: 14px; color: #1e293b; font-weight: 500; }
                    @media print { .no-print { display: none; } body { padding: 0; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="header-info">
                        <h1>${t.nombre} ${t.apellidos}</h1>
                        <p>${resolveCat('puestos', t.puestoId)} | ${resolveCat('areas', t.areaId)}</p>
                        <p>Documento: ${t.documento}</p>
                        <span class="badge ${t.estado === 'Activo' ? 'badge-green' : 'badge-red'}">${t.estado}</span>
                    </div>
                    <div>${photoHtml}</div>
                </div>

                <div class="section">
                    <div class="section-title">Información Personal</div>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>Fecha Nacimiento</label>
                            <span>${t.fechaNacimiento || '—'} (${window.Validaciones ? window.Validaciones.calcularEdad(t.fechaNacimiento) : '—'} años)</span>
                        </div>
                        <div class="info-item"><label>Estado Civil</label><span>${resolveCat('estadosCiviles', t.estadoCivilId)}</span></div>
                        <div class="info-item"><label>Celular</label><span>${t.celular || '—'}</span></div>
                        <div class="info-item"><label>Correo Personal</label><span>${t.email || '—'}</span></div>
                        <div class="info-item"><label>Dirección</label><span>${t.direccion || '—'}</span></div>
                        <div class="info-item"><label>Lugar de Origen</label><span>${t.lugarOrigen || '—'}</span></div>
                    </div>
                </div>

                <div class="section">
                    <div class="section-title">Datos Laborales</div>
                    <div class="info-grid">
                        <div class="info-item"><label>Fecha de Ingreso</label><span>${t.fechaIngreso || '—'}</span></div>
                        <div class="info-item"><label>Sede / Establecimiento</label><span>${resolveCat('establecimientos', t.establecimientoId)}</span></div>
                        <div class="info-item"><label>Modalidad</label><span>${resolveCat('modalidades', t.modalidadId)}</span></div>
                        <div class="info-item"><label>Jefe Inmediato</label><span>${t.jefeInmediato || '—'}</span></div>
                        <div class="info-item"><label>Horario</label><span>${resolveCat('horarios', t.horarioId)}</span></div>
                        <div class="info-item"><label>Centro de Costo</label><span>${resolveCat('centrosCosto', t.centroCostoId)}</span></div>
                    </div>
                </div>

                <!-- Integración Seguimiento Académico -->
                ${(function() {
                    if (!window.Academico) return "";
                    const h = window.Academico.getScheduleForWorker(t.id);
                    if (!h || Object.keys(h.schedule).length === 0) return "";
                    const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
                    let rows = "";
                    DIAS.forEach(dia => {
                        const ranges = h.schedule[dia] || [];
                        if (ranges.length > 0) {
                            const txt = ranges.map(r => `${r.start}-${r.end} (${r.desc})`).join(", ");
                            rows += `<div class="info-item"><label>${dia}</label><span>${txt}</span></div>`;
                        }
                    });
                    return `
                        <div class="section">
                            <div class="section-title">Seguimiento Académico / Horario Universitario</div>
                            <div class="info-grid">${rows}</div>
                        </div>
                    `;
                })()}

                <div class="section">
                    <div class="section-title">Régimen y Beneficios</div>
                    <div class="info-grid">
                        <div class="info-item"><label>Régimen Laboral</label><span>${resolveCat('regimenes', t.regimenId)}</span></div>
                        <div class="info-item"><label>Tipo Contrato</label><span>${resolveCat('tiposContrato', t.tipoContratoId)}</span></div>
                        <div class="info-item"><label>Sueldo Básico</label><span>S/. ${t.sueldoBasico || '0.00'}</span></div>
                        <div class="info-item"><label>Banco</label><span>${resolveCat('bancos', t.bancoId)}</span></div>
                        <div class="info-item"><label>Sistema de Pensiones</label><span>${resolveCat('sistemasPensionarios', t.sistemaPensionarioId)}</span></div>
                        <div class="info-item"><label>CUSPP</label><span>${t.cuspp || '—'}</span></div>
                    </div>
                </div>

                <script>
                    window.onload = () => {
                        window.print();
                        setTimeout(() => window.close(), 500);
                    };
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }

    function updateAgeDisplay() {
        const birthDate = document.getElementById('w-nacimiento').value;
        const box = document.getElementById('w-edad-box');
        if (!box) return;

        if (birthDate && window.Validaciones) {
            const age = window.Validaciones.calcularEdad(birthDate);
            box.textContent = age || 0;
            box.style.color = 'var(--accent)';
        } else {
            box.textContent = '—';
            box.style.color = 'var(--text-muted)';
        }
    }

    function clearAllData() {
        const user = prompt('ACCIÓN DESTRUCTIVA: Para eliminar a todos los trabajadores, ingrese el usuario administrador:');
        if (!user) return;
        const pass = prompt('Ingrese la contraseña del administrador:');
        if (!pass) return;

        const administradores = JSON.parse(localStorage.getItem('sys_administradores')) || [];
        const admin = administradores.find(a => a.usuario === user.trim() && a.estado === 'Activo');

        if (admin && (pass === '123456' || pass === 'admin123' || pass === 'admin')) {
            if (confirm('⚠️ ESTÁ A PUNTO DE ELIMINAR TODOS LOS REGISTROS DE TRABAJADORES.\nEsta acción es IRREVERSIBLE.\n¿Está completamente seguro?')) {
                trabajadores = [];
                guardarDB();
                renderTable();
                if (window.Validaciones) window.Validaciones.mostrarExito('Todos los registros han sido eliminados.');
                else alert('Todos los registros han sido eliminados.');
                if (typeof updateDashboard === 'function') updateDashboard();
            }
        } else {
            if (window.Validaciones) window.Validaciones.mostrarError('Credenciales incorrectas o usuario inactivo.');
            else alert('Credenciales incorrectas o usuario inactivo.');
        }
    }

    return {
        init,
        getTrabajadores,
        renderTable,
        openWizard,
        closeWizard,
        changeStep,
        toggleBaja,
        toggleFechaFin,
        toggleCUSPP,
        toggleAsigFam,
        toggleEPS,
        toggleInactivosView,
        updatePuestosCascada,
        updateAgeDisplay,
        saveWorker,
        handlePhotoUpload,
        exportToPDF,
        exportToExcel,
        downloadExcelTemplate,
        importFromExcel,
        clearAllData
    };
})();
