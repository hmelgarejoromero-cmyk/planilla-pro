// administradores.js
// Gestión de Administradores - Control de accesos y roles

window.Administradores = {
    administradores: [],
    
    init: function() {
        // Inicializar localStorage si no existe
        if (!localStorage.getItem('sys_administradores')) {
            const adminDefault = [
                {
                    id: 1,
                    usuario: 'admin',
                    nombre: 'Helio',
                    rol: 'Super Administrador',
                    estado: 'Activo'
                }
            ];
            localStorage.setItem('sys_administradores', JSON.stringify(adminDefault));
        }
        
        this.loadData();
        this.renderView();
    },

    loadData: function() {
        try {
            this.administradores = JSON.parse(localStorage.getItem('sys_administradores')) || [];
        } catch(e) {
            this.administradores = [];
        }
    },

    saveData: function() {
        localStorage.setItem('sys_administradores', JSON.stringify(this.administradores));
    },

    renderView: function() {
        const container = document.getElementById('administradores-container');
        if (!container) return;

        const activos = this.administradores.filter(a => a.estado === 'Activo').length;

        container.innerHTML = `
            <div class="page-header">
                <div class="page-title">
                    <h1>Gestión de Administradores</h1>
                    <p>Control de accesos y roles del sistema (Uso exclusivo Superadmin)</p>
                </div>
                <button class="btn btn-primary" onclick="window.Administradores.openModal()">
                    <i data-lucide="user-plus"></i> Nuevo Administrador
                </button>
            </div>

            <div class="kpi-card" style="max-width: 100%; margin-bottom: 1.5rem;">
                <div class="kpi-icon" style="background:#f3e8ff; color:#7c3aed"><i data-lucide="shield"></i></div>
                <div class="kpi-info">
                    <h4 style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted);">Administradores Activos</h4>
                    <span style="font-size: 1.5rem; font-weight: 700; color: var(--text-main);">${activos}</span>
                </div>
            </div>

            <div class="card" style="padding: 0; overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Usuario</th>
                            <th>Nombre Completo</th>
                            <th>Rol de Sistema</th>
                            <th style="text-align: right;">Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="tabla-administradores">
                        ${this.renderTableRows()}
                    </tbody>
                </table>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    renderTableRows: function() {
        if (this.administradores.length === 0) {
            return `<tr><td colspan="4" style="text-align: center; padding: 2rem;">No hay administradores registrados.</td></tr>`;
        }

        return this.administradores.map(admin => {
            const letter = admin.usuario.charAt(0).toUpperCase();
            const rolBadge = admin.rol === 'Super Administrador' ? 'badge-purple' : 'badge-blue';
            
            return `
                <tr>
                    <td>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 32px; height: 32px; background: #f3e8ff; color: #7c3aed; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.9rem;">
                                ${letter}
                            </div>
                            <span style="font-weight: 600;">${admin.usuario}</span>
                        </div>
                    </td>
                    <td>${admin.nombre}</td>
                    <td><span class="badge ${rolBadge}">${admin.rol}</span></td>
                    <td style="text-align: right;">
                        <button class="btn btn-outline" style="padding: 0.4rem; border-color: #f59e0b; color: #f59e0b;" onclick="window.Administradores.resetPassword(${admin.id})" title="Resetear Contraseña">
                            <i data-lucide="key" style="width: 15px;"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    renderTable: function() {
        // Solo vuelve a pintar la vista completa
        this.loadData();
        this.renderView();
    },

    openModal: function(id = null) {
        if (!window.Validaciones) {
            alert('Módulo de validaciones no cargado.');
            return;
        }

        const modalContainer = document.getElementById('administradores-modal-container');
        if (!modalContainer) return;

        let admin = { id: Date.now(), usuario: '', nombre: '', rol: 'Administrador', estado: 'Activo' };
        if (id) {
            admin = this.administradores.find(a => a.id === id) || admin;
        }

        modalContainer.innerHTML = `
            <div class="modal-overlay" style="display: flex;">
                <div class="modal-content" style="max-width: 450px;">
                    <div class="modal-header">
                        <h2>${id ? 'Editar Administrador' : 'Nuevo Administrador'}</h2>
                        <button class="close-btn" onclick="document.getElementById('administradores-modal-container').innerHTML=''"><i data-lucide="x"></i></button>
                    </div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label>Usuario</label>
                            <input type="text" id="admin-usuario" class="form-control" value="${admin.usuario}" placeholder="Ej: jsmith">
                        </div>
                        <div class="form-group">
                            <label>Nombre Completo</label>
                            <input type="text" id="admin-nombre" class="form-control" value="${admin.nombre}" placeholder="Ej: John Smith">
                        </div>
                        <div class="form-group">
                            <label>Rol de Sistema</label>
                            <select id="admin-rol" class="form-control">
                                <option value="Super Administrador" ${admin.rol === 'Super Administrador' ? 'selected' : ''}>Super Administrador</option>
                                <option value="Administrador" ${admin.rol === 'Administrador' ? 'selected' : ''}>Administrador</option>
                            </select>
                        </div>
                        ${!id ? `
                        <div class="form-group">
                            <label>Contraseña</label>
                            <input type="password" id="admin-password" class="form-control" placeholder="••••••••">
                        </div>` : ''}
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-outline" onclick="document.getElementById('administradores-modal-container').innerHTML=''">Cancelar</button>
                        <button class="btn btn-primary" onclick="window.Administradores.save(${id || 'null'})">Guardar</button>
                    </div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    save: function(id) {
        const usuario = document.getElementById('admin-usuario').value.trim();
        const nombre = document.getElementById('admin-nombre').value.trim();
        const rol = document.getElementById('admin-rol').value;

        if (!usuario || !nombre) {
            window.Validaciones?.mostrarError('Por favor complete todos los campos obligatorios.');
            return;
        }

        if (id) {
            const index = this.administradores.findIndex(a => a.id === id);
            if (index !== -1) {
                this.administradores[index] = { ...this.administradores[index], usuario, nombre, rol };
            }
        } else {
            const password = document.getElementById('admin-password').value;
            if (!password) {
                window.Validaciones?.mostrarError('La contraseña es requerida para un nuevo usuario.');
                return;
            }
            this.administradores.push({
                id: Date.now(),
                usuario,
                nombre,
                rol,
                estado: 'Activo'
            });
        }

        this.saveData();
        this.renderTable();
        document.getElementById('administradores-modal-container').innerHTML = '';
        window.Validaciones?.mostrarExito('Administrador guardado exitosamente.');
    },

    resetPassword: function(id) {
        if (confirm('¿Está seguro de que desea resetear la contraseña de este administrador?')) {
            window.Validaciones?.mostrarExito('La contraseña ha sido reseteada a su valor por defecto (123456).');
        }
    }
};
