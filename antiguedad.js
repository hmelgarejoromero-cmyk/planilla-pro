/**
 * antiguedad.js
 * Submódulo: Antigüedad y Permanencia del Personal
 * Capital Humano — PLANILLA PRO
 */

window.Antiguedad = (function () {

    // ============================================================
    // ESTADO INTERNO
    // ============================================================
    let tabActiva = 'dashboard';
    let ordenPor = 'totalMeses';
    let ordenDir = 'desc';
    let agrupacion = 'ninguna';
    let filtrosAvanzadosVisible = false;

    const filtros = {
        busqueda: '',
        puesto: '',
        area: '',
        sede: '',
        contrato: '',
        rangoMin: '',
        rangoMax: '',
        fechaIngresoDesde: '',
        fechaIngresoHasta: ''
    };

    let config = {
        diasAnticipacion: 7,
        alertar3meses: true,
        alertar6meses: true,
        alertar1anio: true,
        alertarSinPuesto: true,
        alertarSinArea: true,
        alertarSinIngreso: true
    };

    // ============================================================
    // MOTOR DE CÁLCULO
    // ============================================================
    function calcularAntiguedad(fechaIngreso) {
        if (!fechaIngreso) return null;
        const hoy = new Date();
        const ingreso = new Date(fechaIngreso);
        if (isNaN(ingreso.getTime())) return null;

        let anios = hoy.getFullYear() - ingreso.getFullYear();
        let meses = hoy.getMonth() - ingreso.getMonth();
        let dias = hoy.getDate() - ingreso.getDate();

        if (dias < 0) {
            meses--;
            const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth(), 0).getDate();
            dias += ultimoDia;
        }
        if (meses < 0) { anios--; meses += 12; }

        const totalDias = Math.floor((hoy - ingreso) / 86400000);
        const totalMeses = anios * 12 + meses;

        return { anios, meses, dias, totalMeses, totalDias };
    }

    function formatAntiguedad(ant) {
        if (!ant) return '—';
        const partes = [];
        if (ant.anios > 0) partes.push(`${ant.anios} año${ant.anios !== 1 ? 's' : ''}`);
        if (ant.meses > 0) partes.push(`${ant.meses} mes${ant.meses !== 1 ? 'es' : ''}`);
        if (ant.dias > 0 || partes.length === 0) partes.push(`${ant.dias} día${ant.dias !== 1 ? 's' : ''}`);
        return partes.join(', ');
    }

    function getHito(totalMeses) {
        if (totalMeses < 3) return { label: 'Ingreso reciente', clase: 'hito-nuevo' };
        if (totalMeses < 6) return { label: 'En evaluación', clase: 'hito-eval' };
        if (totalMeses < 12) return { label: 'En consolidación', clase: 'hito-consol' };
        return { label: 'Estable', clase: 'hito-estable' };
    }

    function getSemaforo(totalMeses) {
        if (totalMeses < 3) return { clase: 'sem-rojo', label: '< 3 meses' };
        if (totalMeses < 6) return { clase: 'sem-amarillo', label: '3 – 6 meses' };
        if (totalMeses < 12) return { clase: 'sem-verde', label: '6 – 12 meses' };
        return { clase: 'sem-azul', label: '> 1 año' };
    }

    function diasParaHito(fechaIngreso, hitoMeses) {
        if (!fechaIngreso) return null;
        const ingreso = new Date(fechaIngreso);
        const fechaHito = new Date(ingreso);
        fechaHito.setMonth(fechaHito.getMonth() + hitoMeses);
        const hoy = new Date();
        return Math.floor((fechaHito - hoy) / 86400000);
    }

    // ============================================================
    // GENERADOR DE ALERTAS
    // ============================================================
    function generarAlertas(trabajadores) {
        const alertas = [];
        const dias = config.diasAnticipacion;

        trabajadores.filter(t => t.estado === 'Activo').forEach(t => {
            const nombre = `${t.nombre} ${t.apellidos}`;

            if (config.alertarSinIngreso && !t.fechaIngreso) {
                alertas.push({ tipo: 'error', icono: '⚠️', msg: `${nombre} no tiene fecha de ingreso registrada.`, trabajador: t });
                return;
            }
            if (config.alertarSinPuesto && !t.puesto) {
                alertas.push({ tipo: 'warning', icono: '🔧', msg: `${nombre} no tiene puesto asignado.`, trabajador: t });
            }
            if (config.alertarSinArea && !t.area) {
                alertas.push({ tipo: 'warning', icono: '🏢', msg: `${nombre} no tiene área asignada.`, trabajador: t });
            }

            if (t.fechaIngreso) {
                if (config.alertar3meses) {
                    const d3 = diasParaHito(t.fechaIngreso, 3);
                    if (d3 !== null && d3 >= 0 && d3 <= dias)
                        alertas.push({ tipo: 'info', icono: '🟡', msg: `${nombre} cumple 3 meses en ${d3} día${d3 !== 1 ? 's' : ''}.`, trabajador: t });
                }
                if (config.alertar6meses) {
                    const d6 = diasParaHito(t.fechaIngreso, 6);
                    if (d6 !== null && d6 >= 0 && d6 <= dias)
                        alertas.push({ tipo: 'info', icono: '🟠', msg: `${nombre} cumple 6 meses en ${d6} día${d6 !== 1 ? 's' : ''}.`, trabajador: t });
                }
                if (config.alertar1anio) {
                    const ant = calcularAntiguedad(t.fechaIngreso);
                    const ingreso = new Date(t.fechaIngreso);
                    const hoy = new Date();
                    const proxAniv = new Date(ingreso);
                    proxAniv.setFullYear(hoy.getFullYear());
                    if (proxAniv < hoy) proxAniv.setFullYear(hoy.getFullYear() + 1);
                    const dAniv = Math.floor((proxAniv - hoy) / 86400000);
                    if (ant && dAniv >= 0 && dAniv <= dias && ant.totalMeses >= 11) {
                        alertas.push({ tipo: 'success', icono: '🎉', msg: `${nombre} cumple ${ant.anios + 1} año${(ant.anios + 1) !== 1 ? 's' : ''} en ${dAniv} día${dAniv !== 1 ? 's' : ''}.`, trabajador: t });
                    }
                }
            }
        });
        return alertas;
    }

    function getNotificaciones() {
        const activos = getTrabajadoresActivos();
        const alertas = generarAlertas(activos);
        return alertas.map(a => ({ mensaje: `${a.icono} ${a.msg}` }));
    }

    // ============================================================
    // DATOS
    // ============================================================
    function getTrabajadoresActivos() {
        const all = window.Trabajadores
            ? window.Trabajadores.getTrabajadores()
            : (JSON.parse(localStorage.getItem('sys_trabajadores')) || []);
            
        return all.filter(t => t.estado === 'Activo').map(t => {
            const out = { ...t };
            if (window.Catalogo) {
                if (out.puestoId) out.puesto = window.Catalogo.getById('puestos', out.puestoId)?.nombre || out.puesto;
                if (out.areaId) out.area = window.Catalogo.getById('areas', out.areaId)?.nombre || out.area;
                if (out.establecimientoId) out.sede = window.Catalogo.getById('establecimientos', out.establecimientoId)?.nombre || out.sede || out.establecimiento;
                if (out.regimenId) out.regimen = window.Catalogo.getById('regimenes', out.regimenId)?.nombre || out.regimen;
            }
            if (!out.sede) out.sede = out.establecimiento;
            return out;
        });
    }

    function aplicarFiltros(lista) {
        return lista.filter(t => {
            const ant = calcularAntiguedad(t.fechaIngreso);
            const nombre = `${t.nombre} ${t.apellidos}`.toLowerCase();

            if (filtros.busqueda) {
                const b = filtros.busqueda.toLowerCase();
                if (!nombre.includes(b) &&
                    !(t.documento || '').toLowerCase().includes(b) &&
                    !(t.puesto || '').toLowerCase().includes(b)) return false;
            }
            if (filtros.puesto && t.puesto !== filtros.puesto) return false;
            if (filtros.area && t.area !== filtros.area) return false;
            if (filtros.contrato && t.regimen !== filtros.contrato) return false;
            if (filtros.rangoMin !== '' && ant && ant.totalMeses < parseInt(filtros.rangoMin)) return false;
            if (filtros.rangoMax !== '' && ant && ant.totalMeses > parseInt(filtros.rangoMax)) return false;
            if (filtros.fechaIngresoDesde && t.fechaIngreso < filtros.fechaIngresoDesde) return false;
            if (filtros.fechaIngresoHasta && t.fechaIngreso > filtros.fechaIngresoHasta) return false;
            return true;
        });
    }

    function aplicarOrden(lista) {
        const dir = ordenDir === 'asc' ? 1 : -1;
        return [...lista].sort((a, b) => {
            const antA = calcularAntiguedad(a.fechaIngreso) || { totalMeses: -1, totalDias: -1 };
            const antB = calcularAntiguedad(b.fechaIngreso) || { totalMeses: -1, totalDias: -1 };
            switch (ordenPor) {
                case 'nombre': return dir * (`${a.apellidos} ${a.nombre}`).localeCompare(`${b.apellidos} ${b.nombre}`);
                case 'puesto': return dir * (a.puesto || '').localeCompare(b.puesto || '');
                case 'area': return dir * (a.area || '').localeCompare(b.area || '');
                case 'fechaIngreso': return dir * (a.fechaIngreso || '').localeCompare(b.fechaIngreso || '');
                case 'totalMeses': return dir * (antA.totalMeses - antB.totalMeses);
                case 'totalDias': return dir * (antA.totalDias - antB.totalDias);
                default: return 0;
            }
        });
    }

    // ============================================================
    // RENDER PRINCIPAL
    // ============================================================
    function render() {
        populateFiltroSelects();
        switchTab(tabActiva);
    }

    function switchTab(tab) {
        tabActiva = tab;
        document.querySelectorAll('.antig-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        document.querySelectorAll('.antig-tab-panel').forEach(p => p.classList.toggle('hidden', p.dataset.tab !== tab));

        if (tab === 'dashboard') renderDashboard();
        if (tab === 'listado') { populateFiltroSelects(); renderListado(); }
        if (tab === 'reportes') renderReportes();
        if (tab === 'config') renderConfig();

        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // TAB: DASHBOARD
    // ============================================================
    function renderDashboard() {
        const activos = getTrabajadoresActivos();
        const alertas = generarAlertas(activos);

        let menos3 = 0, entre3y6 = 0, mas6 = 0, mas1anio = 0;
        const proxAniversarios = [];

        activos.forEach(t => {
            const ant = calcularAntiguedad(t.fechaIngreso);
            if (!ant) return;
            if (ant.totalMeses < 3) menos3++;
            else if (ant.totalMeses < 6) entre3y6++;
            else if (ant.totalMeses < 12) mas6++;
            else mas1anio++;

            // Próximos aniversarios (30 días)
            const ingreso = new Date(t.fechaIngreso);
            const hoy = new Date();
            const proxAniv = new Date(ingreso);
            proxAniv.setFullYear(hoy.getFullYear());
            if (proxAniv < hoy) proxAniv.setFullYear(hoy.getFullYear() + 1);
            const dAniv = Math.floor((proxAniv - hoy) / 86400000);
            if (dAniv >= 0 && dAniv <= 30 && ant.totalMeses >= 11) {
                proxAniversarios.push({ t, ant, dAniv });
            }
        });
        proxAniversarios.sort((a, b) => a.dAniv - b.dAniv);

        // KPIs
        _set('antig-kpi-total', activos.length);
        _set('antig-kpi-menos3', menos3);
        _set('antig-kpi-entre3y6', entre3y6);
        _set('antig-kpi-mas6', mas6);
        _set('antig-kpi-mas1anio', mas1anio);
        _set('antig-kpi-aniversarios', proxAniversarios.length);

        // Lista próximos aniversarios
        const listAnivEl = document.getElementById('antig-proximos-aniv');
        if (listAnivEl) {
            if (proxAniversarios.length === 0) {
                listAnivEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem;text-align:center;padding:1.5rem 0;">Sin aniversarios en los próximos 30 días.</p>`;
            } else {
                listAnivEl.innerHTML = proxAniversarios.map(({ t, ant, dAniv }) => `
                    <div style="display:flex;align-items:center;gap:0.75rem;padding:0.65rem 0;border-bottom:1px solid var(--border);">
                        <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#6366f1);
                            color:white;display:flex;align-items:center;justify-content:center;
                            font-weight:800;font-size:0.8rem;flex-shrink:0;">
                            ${(t.nombre[0] || '').toUpperCase()}${(t.apellidos[0] || '').toUpperCase()}
                        </div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-weight:600;font-size:0.875rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                                ${t.apellidos}, ${t.nombre}
                            </div>
                            <div style="font-size:0.75rem;color:var(--text-muted);">${t.puesto || '—'} · ${t.area || '—'}</div>
                        </div>
                        <div style="text-align:right;flex-shrink:0;">
                            <div style="font-weight:800;color:#6366f1;font-size:0.9rem;">${ant.anios + 1} año${(ant.anios + 1) !== 1 ? 's' : ''}</div>
                            <div style="font-size:0.72rem;color:var(--text-muted);">en ${dAniv} día${dAniv !== 1 ? 's' : ''}</div>
                        </div>
                    </div>
                `).join('');
            }
        }

        // Alertas
        const alertasEl = document.getElementById('antig-alertas-list');
        if (alertasEl) {
            if (alertas.length === 0) {
                alertasEl.innerHTML = `<div style="text-align:center;padding:1.5rem 0;color:var(--text-muted);font-size:0.85rem;">✅ Sin alertas activas.</div>`;
            } else {
                const colorMap = { error: '#fef2f2', warning: '#fffbeb', info: '#eff6ff', success: '#ecfdf5' };
                const borderMap = { error: '#fca5a5', warning: '#fde68a', info: '#bfdbfe', success: '#a7f3d0' };
                const shown = alertas.slice(0, 8);
                alertasEl.innerHTML = shown.map(a => `
                    <div style="display:flex;align-items:flex-start;gap:0.75rem;padding:0.6rem 0.9rem;
                        border-radius:8px;background:${colorMap[a.tipo]};border:1px solid ${borderMap[a.tipo]};margin-bottom:0.5rem;">
                        <span style="font-size:1rem;flex-shrink:0;">${a.icono}</span>
                        <span style="font-size:0.82rem;line-height:1.4;">${a.msg}</span>
                    </div>
                `).join('') + (alertas.length > 8
                        ? `<div style="font-size:0.8rem;color:var(--text-muted);text-align:center;padding:0.5rem 0;">
                        +${alertas.length - 8} alerta${alertas.length - 8 !== 1 ? 's' : ''} más. Ve al listado completo.
                       </div>` : '');
            }
        }
    }

    // ============================================================
    // TAB: LISTADO
    // ============================================================
    function renderListado() {
        const activos = getTrabajadoresActivos();
        const filtrados = aplicarFiltros(activos);
        const ordenados = aplicarOrden(filtrados);
        const alertas = generarAlertas(activos);
        const alertaDocs = new Set(alertas.map(a => a.trabajador?.documento).filter(Boolean));

        let filas = '';

        if (agrupacion !== 'ninguna') {
            const grupos = {};
            ordenados.forEach(t => {
                const key = t[agrupacion] || `Sin ${agrupacion}`;
                if (!grupos[key]) grupos[key] = [];
                grupos[key].push(t);
            });
            Object.keys(grupos).sort().forEach(key => {
                filas += `<tr>
                    <td colspan="14" style="background:#f1f5f9;font-weight:700;font-size:0.73rem;
                        text-transform:uppercase;color:var(--text-muted);padding:0.55rem 1rem;
                        letter-spacing:.06em;border-bottom:2px solid var(--border);">
                        ${key} <span style="font-weight:400;">(${grupos[key].length} trabajador${grupos[key].length !== 1 ? 'es' : ''})</span>
                    </td></tr>`;
                grupos[key].forEach(t => { filas += buildRow(t, alertaDocs); });
            });
        } else {
            if (ordenados.length === 0) {
                filas = `<tr><td colspan="14" style="text-align:center;padding:2.5rem;color:var(--text-muted);">
                    No se encontraron trabajadores con los filtros aplicados.</td></tr>`;
            } else {
                ordenados.forEach(t => { filas += buildRow(t, alertaDocs); });
            }
        }

        const tbody = document.getElementById('antig-tbody');
        if (tbody) tbody.innerHTML = filas;

        const countEl = document.getElementById('antig-count');
        if (countEl) countEl.textContent = `${filtrados.length} trabajador${filtrados.length !== 1 ? 'es' : ''}`;

        updateSortIcons();
        if (window.lucide) lucide.createIcons();
    }

    function buildRow(t, alertaDocs) {
        const ant = calcularAntiguedad(t.fechaIngreso);
        const sem = ant ? getSemaforo(ant.totalMeses) : null;
        const hito = ant ? getHito(ant.totalMeses) : null;
        const tieneAlerta = alertaDocs.has(t.documento);

        const fIngArr = (t.fechaIngreso || '').split('-');
        const displayIngreso = fIngArr.length === 3
            ? `${fIngArr[2]}/${fIngArr[1]}/${fIngArr[0]}`
            : (t.fechaIngreso || '—');

        return `
        <tr>
            <td style="font-family:monospace;font-weight:700;font-size:0.82rem;">${t.documento || '—'}</td>
            <td>
                <div style="font-weight:600;">${t.apellidos || ''}, ${t.nombre || ''}</div>
            </td>
            <td style="font-size:0.85rem;">${t.puesto || '<span style="color:#ef4444;font-size:0.73rem;">Sin puesto</span>'}</td>
            <td style="font-size:0.85rem;">${t.area || '<span style="color:#ef4444;font-size:0.73rem;">Sin área</span>'}</td>
            <td style="color:var(--text-muted);font-size:0.82rem;">${t.sede || '—'}</td>
            <td style="font-size:0.85rem;">${displayIngreso}</td>
            <td>
                ${ant
                ? `<div style="font-weight:600;font-size:0.85rem;">${formatAntiguedad(ant)}</div>`
                : '<span style="color:#ef4444;font-size:0.73rem;">Sin fecha</span>'}
            </td>
            <td style="text-align:center;font-weight:800;color:var(--primary);">${ant ? ant.totalMeses : '—'}</td>
            <td style="text-align:center;color:var(--text-muted);font-size:0.82rem;">${ant ? ant.totalDias.toLocaleString('es-PE') : '—'}</td>
            <td><span class="badge badge-gray" style="font-size:0.68rem;">${t.regimen || '—'}</span></td>
            <td style="color:var(--text-muted);font-size:0.82rem;">${t.jefe || '—'}</td>
            <td>${sem ? `<span class="sem-badge ${sem.clase}">${sem.label}</span>` : '—'}</td>
            <td>${hito ? `<span class="hito-badge ${hito.clase}">${hito.label}</span>` : '—'}</td>
            <td style="text-align:center;">
                ${tieneAlerta
                ? '<span title="Tiene alertas activas" style="font-size:1rem;cursor:default;">⚠️</span>'
                : '<span style="color:#10b981;font-weight:700;font-size:0.85rem;">✓</span>'}
            </td>
        </tr>`;
    }

    function sortBy(campo) {
        if (ordenPor === campo) ordenDir = ordenDir === 'asc' ? 'desc' : 'asc';
        else { ordenPor = campo; ordenDir = 'asc'; }
        renderListado();
    }

    function updateSortIcons() {
        document.querySelectorAll('[data-sort]').forEach(th => {
            const icon = th.querySelector('.sort-icon');
            if (!icon) return;
            icon.textContent = th.dataset.sort === ordenPor
                ? (ordenDir === 'asc' ? ' ↑' : ' ↓')
                : ' ↕';
        });
    }

    function setFiltro(campo, valor) {
        filtros[campo] = valor;
        renderListado();
    }

    function setAgrupacion(val) {
        agrupacion = val;
        renderListado();
    }

    function toggleFiltrosAvanzados() {
        filtrosAvanzadosVisible = !filtrosAvanzadosVisible;
        const el = document.getElementById('antig-filtros-avanzados');
        const btn = document.getElementById('btn-antig-filtros');
        if (el) el.classList.toggle('hidden', !filtrosAvanzadosVisible);
        if (btn) {
            btn.classList.toggle('btn-primary', filtrosAvanzadosVisible);
            btn.classList.toggle('btn-outline', !filtrosAvanzadosVisible);
        }
    }

    function limpiarFiltros() {
        Object.keys(filtros).forEach(k => filtros[k] = '');
        const busq = document.getElementById('antig-busqueda');
        if (busq) busq.value = '';
        document.querySelectorAll('.antig-filtro-select').forEach(s => s.value = '');
        document.querySelectorAll('.antig-filtro-input').forEach(i => i.value = '');
        renderListado();
    }

    function populateFiltroSelects() {
        const activos = getTrabajadoresActivos();
        const areas = [...new Set(activos.map(t => t.area).filter(Boolean))].sort();
        const puestos = [...new Set(activos.map(t => t.puesto).filter(Boolean))].sort();
        const contratos = [...new Set(activos.map(t => t.regimen).filter(Boolean))].sort();

        const sel = (id, opts, placeholder) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = `<option value="">${placeholder}</option>` + opts.map(o => `<option value="${o}">${o}</option>`).join('');
        };
        sel('antig-fil-area', areas, 'Todas las áreas');
        sel('antig-fil-puesto', puestos, 'Todos los puestos');
        sel('antig-fil-contrato', contratos, 'Todos los contratos');
        sel('reporte-area', areas, 'Todas las áreas');
        sel('reporte-puesto', puestos, 'Todos los puestos');
    }

    // ============================================================
    // TAB: REPORTES
    // ============================================================
    function renderReportes() {
        populateFiltroSelects();
    }

    function exportarExcel(tipoReporte = 'todos') {
        if (typeof XLSX === 'undefined')
            return window.Validaciones?.mostrarError('La librería Excel no está cargada.');

        let activos = getTrabajadoresActivos();

        if (tipoReporte === 'menos3') activos = activos.filter(t => { const a = calcularAntiguedad(t.fechaIngreso); return a && a.totalMeses < 3; });
        else if (tipoReporte === 'mas12') activos = activos.filter(t => { const a = calcularAntiguedad(t.fechaIngreso); return a && a.totalMeses >= 12; });
        else if (tipoReporte === 'aniversario') {
            const hoy = new Date();
            activos = activos.filter(t => {
                if (!t.fechaIngreso) return false;
                return new Date(t.fechaIngreso).getMonth() === hoy.getMonth();
            });
        }

        // Aplicar filtros activos del listado también
        activos = aplicarFiltros(activos);

        const headers = [
            'DNI/Doc', 'Apellidos', 'Nombres', 'Puesto', 'Área', 'Sede', 'Fecha Ingreso',
            'Antigüedad', 'Años', 'Meses', 'Días', 'Total Meses', 'Total Días',
            'Tipo Contrato', 'Jefe Inmediato', 'Semáforo', 'Hito'
        ];

        const rows = activos.map(t => {
            const ant = calcularAntiguedad(t.fechaIngreso);
            const sem = ant ? getSemaforo(ant.totalMeses) : null;
            const hito = ant ? getHito(ant.totalMeses) : null;
            const fIngArr = (t.fechaIngreso || '').split('-');
            const dIng = fIngArr.length === 3 ? `${fIngArr[2]}/${fIngArr[1]}/${fIngArr[0]}` : (t.fechaIngreso || '');
            return [
                t.documento || '', t.apellidos || '', t.nombre || '',
                t.puesto || '', t.area || '', t.sede || '',
                dIng,
                ant ? formatAntiguedad(ant) : '',
                ant ? ant.anios : '', ant ? ant.meses : '', ant ? ant.dias : '',
                ant ? ant.totalMeses : '', ant ? ant.totalDias : '',
                t.regimen || '', t.jefe || '',
                sem ? sem.label : '',
                hito ? hito.label : ''
            ];
        });

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        ws['!cols'] = [12, 20, 18, 22, 18, 15, 15, 24, 6, 6, 6, 12, 12, 18, 20, 15, 20].map(w => ({ wch: w }));
        XLSX.utils.book_append_sheet(wb, ws, 'Antigüedad');

        const fecha = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `reporte_antiguedad_${fecha}.xlsx`);
    }

    function imprimirReporte() {
        const activos = aplicarFiltros(getTrabajadoresActivos());
        const ordenados = aplicarOrden(activos);
        const semColors = { 'sem-rojo': '#fef2f2', 'sem-amarillo': '#fffbeb', 'sem-verde': '#ecfdf5', 'sem-azul': '#eff6ff' };
        const semTextColors = { 'sem-rojo': '#991b1b', 'sem-amarillo': '#92400e', 'sem-verde': '#065f46', 'sem-azul': '#1e3a8a' };

        const filas = ordenados.map(t => {
            const ant = calcularAntiguedad(t.fechaIngreso);
            const sem = ant ? getSemaforo(ant.totalMeses) : null;
            const hito = ant ? getHito(ant.totalMeses) : null;
            const fIngArr = (t.fechaIngreso || '').split('-');
            const dIng = fIngArr.length === 3 ? `${fIngArr[2]}/${fIngArr[1]}/${fIngArr[0]}` : (t.fechaIngreso || '—');
            const bg = sem ? semColors[sem.clase] : 'transparent';
            const tc = sem ? semTextColors[sem.clase] : 'inherit';
            return `
            <tr>
                <td>${t.documento || ''}</td>
                <td>${t.apellidos || ''}, ${t.nombre || ''}</td>
                <td>${t.puesto || ''}</td>
                <td>${t.area || ''}</td>
                <td>${dIng}</td>
                <td>${ant ? formatAntiguedad(ant) : '—'}</td>
                <td style="text-align:center;">${ant ? ant.totalMeses : '—'}</td>
                <td style="background:${bg};color:${tc};font-weight:700;text-align:center;">${sem ? sem.label : '—'}</td>
                <td>${hito ? hito.label : '—'}</td>
            </tr>`;
        }).join('');

        const fecha = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
        const win = window.open('', '_blank');
        win.document.write(`<!DOCTYPE html><html lang="es"><head>
            <meta charset="UTF-8"><title>Reporte Antigüedad</title>
            <style>
                body { font-family: Arial, sans-serif; font-size: 11px; margin: 2cm; color: #0f172a; }
                h1 { font-size: 16px; margin-bottom: 4px; }
                p  { color: #64748b; margin-bottom: 16px; font-size: 10px; }
                table { width: 100%; border-collapse: collapse; }
                th { background: #0f172a; color: white; padding: 6px 8px; text-align: left; font-size: 10px; }
                td { padding: 5px 8px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
                tr:nth-child(even) td { background: #f8fafc; }
                @media print { body { margin: 1cm; } }
            </style>
        </head><body>
            <h1>Antigüedad y Permanencia del Personal</h1>
            <p>Generado el ${fecha} &nbsp;·&nbsp; Total: ${ordenados.length} trabajadores activos</p>
            <table>
                <thead><tr>
                    <th>DNI/Doc</th><th>Apellidos y Nombres</th><th>Puesto</th><th>Área</th>
                    <th>F. Ingreso</th><th>Antigüedad</th><th>Total Meses</th><th>Semáforo</th><th>Hito</th>
                </tr></thead>
                <tbody>${filas}</tbody>
            </table>
        </body></html>`);
        win.document.close();
        win.print();
    }

    // ============================================================
    // TAB: CONFIGURACIÓN
    // ============================================================
    function renderConfig() {
        const el = document.getElementById('antig-config-dias');
        if (el) el.value = config.diasAnticipacion;
        ['alertar3meses', 'alertar6meses', 'alertar1anio', 'alertarSinPuesto', 'alertarSinArea', 'alertarSinIngreso'].forEach(key => {
            const chk = document.getElementById(`cfg-${key}`);
            if (chk) chk.checked = config[key];
        });
    }

    function guardarConfig() {
        const dias = parseInt(document.getElementById('antig-config-dias').value);
        if (!isNaN(dias) && dias > 0) config.diasAnticipacion = dias;
        ['alertar3meses', 'alertar6meses', 'alertar1anio', 'alertarSinPuesto', 'alertarSinArea', 'alertarSinIngreso'].forEach(key => {
            const chk = document.getElementById(`cfg-${key}`);
            if (chk) config[key] = chk.checked;
        });
        localStorage.setItem('sys_antiguedad_config', JSON.stringify(config));
        window.Validaciones?.mostrarExito('Configuración guardada correctamente.');
    }

    // ============================================================
    // INIT
    // ============================================================
    function init() {
        console.log("Módulo de Antigüedad inicializado");
        const saved = localStorage.getItem('sys_antiguedad_config');
        if (saved) { try { Object.assign(config, JSON.parse(saved)); } catch (e) { } }

        injectUI();
        render();
    }

    function injectUI() {
        const container = document.getElementById('antiguedad-container');
        if (!container) return;

        container.innerHTML = `
            <div class="card" style="padding: 0;">
                <!-- TABS INTERNOS -->
                <div style="display: flex; gap: 2rem; border-bottom: 1px solid var(--border); padding: 0 1.5rem;">
                    <button class="antig-tab-btn tab-btn active" data-tab="dashboard" onclick="window.Antiguedad.switchTab('dashboard')">Panel de Control</button>
                    <button class="antig-tab-btn tab-btn" data-tab="listado" onclick="window.Antiguedad.switchTab('listado')">Listado General</button>
                    <button class="antig-tab-btn tab-btn" data-tab="reportes" onclick="window.Antiguedad.switchTab('reportes')">Reportes</button>
                    <button class="antig-tab-btn tab-btn" data-tab="config" onclick="window.Antiguedad.switchTab('config')">Configuración</button>
                </div>

                <div style="padding: 1.5rem;">
                    <!-- TAB: DASHBOARD -->
                    <div class="antig-tab-panel" data-tab="dashboard">
                        <div class="kpi-grid">
                            <div class="kpi-card"><div class="kpi-info"><h4>Total Personal</h4><span id="antig-kpi-total">0</span></div></div>
                            <div class="kpi-card" style="border-left: 4px solid #ef4444;"><div class="kpi-info"><h4>< 3 Meses</h4><span id="antig-kpi-menos3">0</span></div></div>
                            <div class="kpi-card" style="border-left: 4px solid #3b82f6;"><div class="kpi-info"><h4>> 1 Año</h4><span id="antig-kpi-mas1anio">0</span></div></div>
                            <div class="kpi-card" style="border-left: 4px solid #6366f1;"><div class="kpi-info"><h4>Aniversarios (30d)</h4><span id="antig-kpi-aniversarios">0</span></div></div>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 350px; gap: 1.5rem; margin-top: 1.5rem;">
                            <div class="card" style="padding: 1.25rem;">
                                <h3 style="font-size: 0.95rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;"><i data-lucide="bell" style="width: 18px; color: var(--accent);"></i> Alertas y Notificaciones</h3>
                                <div id="antig-alertas-list"></div>
                            </div>
                            <div class="card" style="padding: 1.25rem;">
                                <h3 style="font-size: 0.95rem; margin-bottom: 1rem;">Próximos Aniversarios</h3>
                                <div id="antig-proximos-aniv"></div>
                            </div>
                        </div>
                    </div>

                    <!-- TAB: LISTADO -->
                    <div class="antig-tab-panel hidden" data-tab="listado">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 1rem; gap: 1rem; align-items: center;">
                            <input type="text" id="antig-busqueda" class="form-control" style="width: 250px;" placeholder="Buscar trabajador..." onkeyup="window.Antiguedad.setFiltro('busqueda', this.value)">
                            <div style="display: flex; gap: 0.5rem;">
                                <button class="btn btn-outline" onclick="window.Antiguedad.toggleFiltrosAvanzados()" id="btn-antig-filtros"><i data-lucide="filter"></i> Filtros</button>
                                <button class="btn btn-outline" onclick="window.Antiguedad.limpiarFiltros()">Limpiar</button>
                            </div>
                        </div>
                        <div id="antig-filtros-avanzados" class="hidden card" style="margin-bottom: 1rem; background: var(--bg-side); border-style: dashed; padding: 1rem;">
                            <div class="form-grid">
                                <select id="antig-fil-area" class="form-control antig-filtro-select" onchange="window.Antiguedad.setFiltro('area', this.value)"></select>
                                <select id="antig-fil-puesto" class="form-control antig-filtro-select" onchange="window.Antiguedad.setFiltro('puesto', this.value)"></select>
                                <select id="antig-fil-contrato" class="form-control antig-filtro-select" onchange="window.Antiguedad.setFiltro('contrato', this.value)"></select>
                            </div>
                        </div>
                        <div style="overflow-x: auto;">
                            <table class="data-table">
                                <thead>
                                    <tr>
                                        <th data-sort="documento" onclick="window.Antiguedad.sortBy('documento')">Documento <span class="sort-icon">↕</span></th>
                                        <th data-sort="nombre" onclick="window.Antiguedad.sortBy('nombre')">Personal <span class="sort-icon">↕</span></th>
                                        <th>Puesto</th>
                                        <th>Área</th>
                                        <th>Sede</th>
                                        <th data-sort="fechaIngreso" onclick="window.Antiguedad.sortBy('fechaIngreso')">F. Ingreso <span class="sort-icon">↕</span></th>
                                        <th data-sort="totalMeses" onclick="window.Antiguedad.sortBy('totalMeses')">Antigüedad <span class="sort-icon">↕</span></th>
                                        <th>Meses</th>
                                        <th>Días</th>
                                        <th>Contrato</th>
                                        <th>Estado</th>
                                    </tr>
                                </thead>
                                <tbody id="antig-tbody"></tbody>
                            </table>
                        </div>
                    </div>

                    <!-- TAB: REPORTES -->
                    <div class="antig-tab-panel hidden" data-tab="reportes">
                        <div class="form-grid">
                            <div class="card" style="padding: 1.5rem; text-align: center;">
                                <i data-lucide="file-spreadsheet" style="width: 40px; height: 40px; color: #10b981; margin-bottom: 1rem;"></i>
                                <h4 style="margin-bottom: 0.5rem;">Reporte Completo</h4>
                                <button class="btn btn-outline" style="width: 100%;" onclick="window.Antiguedad.exportarExcel('todos')">Exportar Todo</button>
                            </div>
                            <div class="card" style="padding: 1.5rem; text-align: center;">
                                <i data-lucide="alert-triangle" style="width: 40px; height: 40px; color: #f59e0b; margin-bottom: 1rem;"></i>
                                <h4 style="margin-bottom: 0.5rem;">Personal Nuevo</h4>
                                <button class="btn btn-outline" style="width: 100%;" onclick="window.Antiguedad.exportarExcel('menos3')">Menos 3 Meses</button>
                            </div>
                        </div>
                    </div>

                    <!-- TAB: CONFIG -->
                    <div class="antig-tab-panel hidden" data-tab="config">
                        <div style="max-width: 500px;">
                            <div class="form-group" style="margin-bottom: 1.5rem;">
                                <label>Días de anticipación para alertas</label>
                                <input type="number" id="antig-config-dias" class="form-control" value="7">
                            </div>
                            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                    <input type="checkbox" id="cfg-alertar3meses"> Alertar hito de 3 meses
                                </label>
                                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                    <input type="checkbox" id="cfg-alertar1anio"> Alertar aniversarios anuales
                                </label>
                            </div>
                            <button class="btn btn-primary" style="margin-top: 1.5rem;" onclick="window.Antiguedad.guardarConfig()">Guardar Configuración</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    }

    // ============================================================
    // UTILS INTERNOS
    // ============================================================
    function _set(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    }

    // ============================================================
    // API PÚBLICA
    // ============================================================
    return {
        init,
        render,
        switchTab,
        sortBy,
        setFiltro,
        setAgrupacion,
        toggleFiltrosAvanzados,
        limpiarFiltros,
        exportarExcel,
        imprimirReporte,
        guardarConfig,
        renderDashboard,
        renderListado,
        populateFiltroSelects,
        getNotificaciones
    };

})();
