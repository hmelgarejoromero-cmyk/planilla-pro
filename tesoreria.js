/**
 * tesoreria.js
 * Módulo: Tesorería Independiente
 * Submódulo: Caja Chica
 */

window.Tesoreria = (function () {
    // ============================================================
    // ESTADO INTERNO Y DATOS
    // ============================================================
    const STORE_MOVIMIENTOS = 'sys_tesoreria_movimientos';
    const STORE_APERTURA = 'sys_tesoreria_apertura';

    let filtros = {
        busqueda: '',
        tipo: '',
        categoria: '',
        fechaDesde: '',
        fechaHasta: ''
    };

    function getApertura() {
        return parseFloat(localStorage.getItem(STORE_APERTURA)) || 0;
    }

    function setApertura(monto) {
        localStorage.setItem(STORE_APERTURA, monto);
    }

    function getMovimientos() {
        return JSON.parse(localStorage.getItem(STORE_MOVIMIENTOS)) || [];
    }

    function saveMovimientos(lista) {
        localStorage.setItem(STORE_MOVIMIENTOS, JSON.stringify(lista));
    }

    // ============================================================
    // LÓGICA DE NEGOCIO
    // ============================================================
    function calcularSaldo() {
        const movs = getMovimientos();
        let ingresos = 0, egresos = 0;
        
        movs.forEach(m => {
            if (m.tipo === 'Ingreso') ingresos += parseFloat(m.monto || 0);
            if (m.tipo === 'Egreso')  egresos += parseFloat(m.monto || 0);
        });

        const apertura = getApertura();
        return {
            apertura,
            ingresos,
            egresos,
            disponible: apertura + ingresos - egresos
        };
    }

    function aplicarFiltros() {
        const base = getMovimientos();
        return base.filter(m => {
            if (filtros.tipo && m.tipo !== filtros.tipo) return false;
            if (filtros.categoria && m.categoria !== filtros.categoria) return false;
            if (filtros.fechaDesde && m.fecha < filtros.fechaDesde) return false;
            if (filtros.fechaHasta && m.fecha > filtros.fechaHasta) return false;

            if (filtros.busqueda) {
                const b = filtros.busqueda.toLowerCase();
                const text = `${m.concepto} ${m.responsable} ${m.observacion} ${m.comprobante}`.toLowerCase();
                if (!text.includes(b)) return false;
            }

            return true;
        }).sort((a, b) => new Date(b.fecha) - new Date(a.fecha)); // Descendente por defecto
    }

    function _formatMoneda(val) {
        return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(val);
    }

    // ============================================================
    // RENDER UI
    // ============================================================
    function renderCajaChica() {
        const container = document.getElementById('cajachica-container');
        if (!container) return;

        const saldos = calcularSaldo();
        const filtrados = aplicarFiltros();

        // Extraer categorías únicas para el filtro
        const all = getMovimientos();
        const categorias = [...new Set(all.map(m => m.categoria).filter(Boolean))].sort();

        let html = `
            <div class="kpi-grid" style="margin-bottom: 2rem;">
                <div class="kpi-card" style="border-left: 4px solid #6366f1; position: relative;">
                    <div style="position: absolute; top: 10px; right: 10px; cursor: pointer;" onclick="window.Tesoreria.abrirCaja()" title="Ajustar Apertura">
                        <i data-lucide="edit-2" style="width:14px; color:var(--text-muted);"></i>
                    </div>
                    <div class="kpi-info" style="align-items:flex-start;">
                        <h4 style="font-size:0.8rem;">Caja Inicial</h4>
                        <span style="font-size:1.6rem;">${_formatMoneda(saldos.apertura)}</span>
                    </div>
                </div>
                <div class="kpi-card" style="border-left: 4px solid #10b981;">
                    <div class="kpi-info" style="align-items:flex-start;">
                        <h4 style="font-size:0.8rem;">Ingresos</h4>
                        <span style="font-size:1.6rem; color:#10b981;">+ ${_formatMoneda(saldos.ingresos)}</span>
                    </div>
                </div>
                <div class="kpi-card" style="border-left: 4px solid #ef4444;">
                    <div class="kpi-info" style="align-items:flex-start;">
                        <h4 style="font-size:0.8rem;">Egresos</h4>
                        <span style="font-size:1.6rem; color:#ef4444;">- ${_formatMoneda(saldos.egresos)}</span>
                    </div>
                </div>
                <div class="kpi-card" style="border-left: 4px solid ${saldos.disponible < 0 ? '#ef4444' : '#0f172a'}; background: ${saldos.disponible < 0 ? '#fef2f2' : 'var(--bg-card)'}">
                    <div class="kpi-info" style="align-items:flex-start;">
                        <h4 style="font-size:0.8rem; color:${saldos.disponible < 0 ? '#b91c1c' : 'inherit'};">Saldo Disponible</h4>
                        <span style="font-size:1.8rem; font-weight:800; color:${saldos.disponible < 0 ? '#b91c1c' : 'inherit'};">${_formatMoneda(saldos.disponible)}</span>
                    </div>
                </div>
            </div>

            <div class="card" style="padding: 1.5rem;">
                <!-- Toolbar -->
                <div style="display:flex; justify-content:space-between; margin-bottom:1.5rem; flex-wrap:wrap; gap:1rem;">
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
                        <input type="text" class="form-control" placeholder="Buscar concepto o responsable..." value="${filtros.busqueda}" style="width:250px;" onkeyup="window.Tesoreria.setFiltro('busqueda', this.value)">
                        <select class="form-control" onchange="window.Tesoreria.setFiltro('tipo', this.value)">
                            <option value="">Todos los tipos</option>
                            <option value="Ingreso" ${filtros.tipo === 'Ingreso' ? 'selected' : ''}>Ingresos</option>
                            <option value="Egreso" ${filtros.tipo === 'Egreso' ? 'selected' : ''}>Egresos</option>
                        </select>
                        <select class="form-control" onchange="window.Tesoreria.setFiltro('categoria', this.value)">
                            <option value="">Todas las categorías</option>
                            ${categorias.map(c => `<option value="${c}" ${filtros.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                        <input type="date" class="form-control" title="Desde" value="${filtros.fechaDesde}" onchange="window.Tesoreria.setFiltro('fechaDesde', this.value)">
                        <input type="date" class="form-control" title="Hasta" value="${filtros.fechaHasta}" onchange="window.Tesoreria.setFiltro('fechaHasta', this.value)">
                        <button class="btn btn-outline" onclick="window.Tesoreria.limpiarFiltros()" title="Limpiar"><i data-lucide="x"></i></button>
                    </div>
                    <div>
                        <button class="btn btn-outline" onclick="window.Tesoreria.exportarExcel()"><i data-lucide="file-spreadsheet"></i> Exportar</button>
                    </div>
                </div>

                <!-- Tabla -->
                <div style="overflow-x:auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Fecha</th>
                                <th>Tipo</th>
                                <th>Concepto</th>
                                <th>Categoría</th>
                                <th>Responsable</th>
                                <th>Comprobante</th>
                                <th style="text-align:right;">Monto (S/)</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtrados.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-muted);">No hay movimientos registrados.</td></tr>` : ''}
                            ${filtrados.map(m => `
                                <tr>
                                    <td style="font-size:0.85rem; color:var(--text-muted);">${m.fecha}</td>
                                    <td>
                                        <span class="badge ${m.tipo === 'Ingreso' ? 'badge-blue' : 'badge-red'}">${m.tipo}</span>
                                    </td>
                                    <td style="font-weight:600;">
                                        ${m.concepto}
                                        ${m.observacion ? `<div style="font-size:0.75rem; color:var(--text-muted); font-weight:normal;">${m.observacion}</div>` : ''}
                                    </td>
                                    <td style="font-size:0.85rem;">${m.categoria}</td>
                                    <td style="font-size:0.85rem;">${m.responsable}</td>
                                    <td style="font-family:monospace; font-size:0.8rem;">${m.comprobante || '—'}</td>
                                    <td style="text-align:right; font-weight:700; color:${m.tipo === 'Ingreso' ? '#10b981' : '#ef4444'};">
                                        ${m.tipo === 'Ingreso' ? '+' : '-'}${parseFloat(m.monto).toFixed(2)}
                                    </td>
                                    <td style="text-align:right;">
                                        <button class="btn btn-outline" style="padding:4px; border:none; color:var(--danger);" onclick="window.Tesoreria.eliminarMovimiento('${m.id}')" title="Eliminar">
                                            <i data-lucide="trash-2" style="width:16px;"></i>
                                        </button>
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
    // MODALES Y ACCIONES
    // ============================================================
    function abrirCaja() {
        const actual = getApertura();
        const valorStr = prompt("Ingrese el monto del Saldo de Caja Inicial (S/):", actual);
        if (valorStr === null) return;
        
        const valor = parseFloat(valorStr);
        if (isNaN(valor) || valor < 0) {
            alert("Monto inválido. Ingrese un valor numérico positivo.");
            return;
        }

        setApertura(valor);
        renderCajaChica();
    }

    function openModalMovimiento() {
        const container = document.getElementById('tesoreria-modal-container');
        if (!container) return;

        const hoy = new Date().toISOString().split('T')[0];

        container.innerHTML = `
            <div id="modal-movimiento" class="modal-overlay" style="display:flex;">
                <div class="modal-content" style="max-width: 500px;">
                    <div class="modal-header">
                        <h2>Registrar Movimiento</h2>
                        <button class="close-btn" onclick="window.Tesoreria.closeModal()"><i data-lucide="x"></i></button>
                    </div>
                    <div class="modal-body" style="display:flex; flex-direction:column; gap:1rem;">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Tipo de Movimiento *</label>
                                <select id="mov-tipo" class="form-control" onchange="window.Tesoreria.updateModalColors()">
                                    <option value="Egreso">Egreso (Salida)</option>
                                    <option value="Ingreso">Ingreso (Entrada)</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Fecha *</label>
                                <input type="date" id="mov-fecha" class="form-control" value="${hoy}">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Concepto (Breve) *</label>
                            <input type="text" id="mov-concepto" class="form-control" placeholder="Ej. Compra de útiles">
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Categoría</label>
                                <input type="text" id="mov-categoria" class="form-control" list="cat-lista" placeholder="Ej. Papelería">
                                <datalist id="cat-lista">
                                    <option value="Alimentación">
                                    <option value="Movilidad">
                                    <option value="Mantenimiento">
                                    <option value="Reembolso">
                                    <option value="Suministros">
                                </datalist>
                            </div>
                            <div class="form-group">
                                <label>Monto (S/) *</label>
                                <input type="number" id="mov-monto" class="form-control" placeholder="0.00" step="0.01" min="0.01">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Responsable *</label>
                            <input type="text" id="mov-responsable" class="form-control" placeholder="Nombre completo del responsable">
                        </div>

                        <div style="display:grid; grid-template-columns:1fr; gap:1rem;">
                            <div class="form-group">
                                <label>Nº Comprobante / Sustento</label>
                                <input type="text" id="mov-comprobante" class="form-control" placeholder="Boleta, Factura, Recibo...">
                            </div>
                        </div>

                        <div class="form-group">
                            <label>Observaciones</label>
                            <textarea id="mov-observacion" class="form-control" rows="2" placeholder="Detalles adicionales..."></textarea>
                        </div>
                    </div>
                    <div class="modal-footer" style="display:flex; justify-content:space-between;">
                        <button class="btn btn-outline" onclick="window.Tesoreria.closeModal()">Cancelar</button>
                        <button class="btn btn-primary" id="btn-save-mov" onclick="window.Tesoreria.saveMovimiento()">Registrar Egreso</button>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
        updateModalColors(); // Set initial button state
    }

    function updateModalColors() {
        const select = document.getElementById('mov-tipo');
        const btnSave = document.getElementById('btn-save-mov');
        if (!select || !btnSave) return;
        
        if (select.value === 'Ingreso') {
            btnSave.style.backgroundColor = '#10b981';
            btnSave.style.borderColor = '#10b981';
            btnSave.innerText = 'Registrar Ingreso';
        } else {
            btnSave.style.backgroundColor = 'var(--danger)';
            btnSave.style.borderColor = 'var(--danger)';
            btnSave.innerText = 'Registrar Egreso';
        }
    }

    function closeModal() {
        const m = document.getElementById('modal-movimiento');
        if (m) m.remove();
    }

    function saveMovimiento() {
        const tipo = document.getElementById('mov-tipo').value;
        const fecha = document.getElementById('mov-fecha').value;
        const concepto = document.getElementById('mov-concepto').value.trim();
        const categoria = document.getElementById('mov-categoria').value.trim() || 'Servicios Varios';
        const monto = parseFloat(document.getElementById('mov-monto').value);
        const responsable = document.getElementById('mov-responsable').value.trim();
        const comprobante = document.getElementById('mov-comprobante').value.trim();
        const observacion = document.getElementById('mov-observacion').value.trim();

        if (!fecha || !concepto || isNaN(monto) || monto <= 0 || !responsable) {
            if (window.Validaciones) window.Validaciones.mostrarError("Llene los campos obligatorios (*)");
            else alert("Llene los campos obligatorios (*) incluyendo un Monto mayor a 0.");
            return;
        }

        const nuevo = {
            id: 'mov_' + Date.now() + '_' + Math.floor(Math.random()*1000),
            tipo,
            fecha,
            concepto,
            categoria,
            monto,
            responsable,
            comprobante,
            observacion,
            timestamp: new Date().toISOString()
        };

        const movs = getMovimientos();
        movs.push(nuevo);
        saveMovimientos(movs);

        closeModal();
        renderCajaChica();

        if (window.Validaciones) window.Validaciones.mostrarExito(`${tipo} registrado correctamente`);
    }

    function eliminarMovimiento(id) {
        if (!confirm("¿Está seguro de eliminar este movimiento? Afectará el saldo de la caja chica.")) return;

        let movs = getMovimientos();
        movs = movs.filter(m => m.id !== id);
        saveMovimientos(movs);
        renderCajaChica();

        if (window.Validaciones) window.Validaciones.mostrarExito("Movimiento eliminado");
    }

    // ============================================================
    // HERRAMIENTAS
    // ============================================================
    function setFiltro(clave, valor) {
        filtros[clave] = valor;
        renderCajaChica();
    }

    function limpiarFiltros() {
        filtros = { busqueda: '', tipo: '', categoria: '', fechaDesde: '', fechaHasta: '' };
        renderCajaChica();
    }

    function exportarExcel() {
        if (typeof XLSX === 'undefined') {
            alert('Librería XLSX no cargada');
            return;
        }

        const filtrados = aplicarFiltros();
        const saldos = calcularSaldo();

        const data = filtrados.map(m => ({
            "Fecha": m.fecha,
            "Tipo": m.tipo,
            "Categoría": m.categoria,
            "Concepto": m.concepto,
            "Responsable": m.responsable,
            "Comprobante": m.comprobante || 'Ninguno',
            "Monto": m.tipo === 'Egreso' ? -m.monto : m.monto,
            "Observación": m.observacion || ''
        }));

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(data);
        
        // Agregar resumen
        XLSX.utils.sheet_add_aoa(ws, [
            [],
            ["RESUMEN DE CAJA CHICA"],
            ["Saldo Inicial", saldos.apertura],
            ["Total Ingresos", saldos.ingresos],
            ["Total Egresos", saldos.egresos],
            ["SALDO DISPONIBLE", saldos.disponible]
        ], { origin: -1 });

        XLSX.utils.book_append_sheet(wb, ws, "Caja Chica");
        
        const fileDate = new Date().toISOString().split('T')[0];
        XLSX.writeFile(wb, `caja_chica_${fileDate}.xlsx`);
    }

    // ============================================================
    // INIT
    // ============================================================
    function init() {
        console.log("Módulo de Tesorería (Caja Chica) Inicializado");
        renderCajaChica();
    }

    return {
        init,
        renderCajaChica,
        abrirCaja,
        openModalMovimiento,
        closeModal,
        updateModalColors,
        saveMovimiento,
        eliminarMovimiento,
        setFiltro,
        limpiarFiltros,
        exportarExcel
    };

})();
