/**
 * validaciones.js
 * Utilidades genéricas y validaciones.
 */

window.Validaciones = {
    // Calcula la edad en base a la fecha de nacimiento (YYYY-MM-DD)
    calcularEdad: function(fechaNacimiento) {
        if(!fechaNacimiento) return 0;
        const diff_ms = Date.now() - new Date(fechaNacimiento).getTime();
        const age_dt = new Date(diff_ms); 
        return Math.abs(age_dt.getUTCFullYear() - 1970);
    },

    // Validar si el DNI o Email están duplicados en un array de "coleccion"
    esDuplicado: function(coleccion, campo, valor, idExcluido = null) {
        return coleccion.some(item => {
            if (idExcluido && item.id === idExcluido) return false;
            return item[campo] && item[campo].toLowerCase() === valor.toLowerCase();
        });
    },

    // Muestra alerta si hubo errores de validación.
    mostrarError: function(mensaje) {
        alert("❌ Error: " + mensaje); // TODO: Replace with Toast Notification
    },
    
    // Muestra mensaje de éxito.
    mostrarExito: function(mensaje) {
        alert("✅ " + mensaje);
    }
};
