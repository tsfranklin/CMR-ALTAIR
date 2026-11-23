// Asegurarnos de que el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', () => {

    // 1. REFERENCIAS A ELEMENTOS DEL DOM
    const vistaLectura = document.getElementById('ventana-lectura');
    const vistaEdicion = document.getElementById('ventana-edicion');
    const btnEditar = document.getElementById('btn-editar');
    const btnCancelarEdicion = document.getElementById('btn-cancelar-edicion');
    const btnGuardarCambios = document.getElementById('btn-guardar-cambios');
    const notificacionGuardado = document.getElementById('notificacion-guardado');

    const modalCompartir = document.getElementById('modal-compartir');
    const btnCompartir = document.getElementById('btn-compartir');
    const btnCerrarCompartir = document.getElementById('btn-cerrar-compartir');

    const modalImprimir = document.getElementById('modal-imprimir');
    const btnImprimir = document.getElementById('btn-imprimir');
    const btnCerrarImprimir = document.getElementById('btn-cerrar-imprimir');

    // 2. NAVEGACIÓN: LECTURA <-> EDICIÓN (Con accesibilidad ARIA)
    btnEditar.addEventListener('click', () => {
        // Ocultar lectura, mostrar edición
        vistaLectura.style.display = 'none';
        vistaLectura.setAttribute('aria-hidden', 'true');
        
        vistaEdicion.style.display = 'block';
        vistaEdicion.setAttribute('aria-hidden', 'false');
        
        // Actualizar estado del botón para lectores de pantalla
        btnEditar.setAttribute('aria-expanded', 'true');
    });

    btnCancelarEdicion.addEventListener('click', () => {
        // Ocultar edición, mostrar lectura
        vistaEdicion.style.display = 'none';
        vistaEdicion.setAttribute('aria-hidden', 'true');
        
        vistaLectura.style.display = 'block';
        vistaLectura.setAttribute('aria-hidden', 'false');
        
        btnEditar.setAttribute('aria-expanded', 'false');
    });

    btnGuardarCambios.addEventListener('click', () => {
        // Simular guardado y mostrar mensaje en la Región Viva (Live Region)
        notificacionGuardado.innerHTML = '<p>Cambios guardados correctamente.</p>';
        
        setTimeout(() => {
            vistaEdicion.style.display = 'none';
            vistaEdicion.setAttribute('aria-hidden', 'true');
            
            vistaLectura.style.display = 'block';
            vistaLectura.setAttribute('aria-hidden', 'false');
            btnEditar.setAttribute('aria-expanded', 'false');
            
            // Limpiar notificación
            notificacionGuardado.innerHTML = '';
        }, 1500); // Vuelve a la pantalla de lectura tras 1.5 segundos
    });

    // 3. GESTIÓN DE MODALES
    btnCompartir.addEventListener('click', () => {
        modalCompartir.showModal();
        btnCompartir.setAttribute('aria-expanded', 'true');
    });
    
    btnCerrarCompartir.addEventListener('click', () => {
        modalCompartir.close();
        btnCompartir.setAttribute('aria-expanded', 'false');
    });

    btnImprimir.addEventListener('click', () => {
        modalImprimir.showModal();
        btnImprimir.setAttribute('aria-expanded', 'true');
    });
    
    btnCerrarImprimir.addEventListener('click', () => {
        modalImprimir.close();
        btnImprimir.setAttribute('aria-expanded', 'false');
    });

    // 4. LÓGICA DINÁMICA: AÑADIR/ELIMINAR CAMPOS EN EDICIÓN
    
    // Función global para eliminar el contenedor padre (Delegación de eventos)
    document.addEventListener('click', (e) => {
        if (e.target && e.target.classList.contains('btn-eliminar')) {
            e.target.parentElement.remove();
        }
    });

    // Añadir nueva Habilidad
    document.getElementById('btn-add-habilidad').addEventListener('click', () => {
        const ul = document.getElementById('lista-habilidades-edit');
        const li = document.createElement('li');
        li.innerHTML = '<input type="text" placeholder="Nueva habilidad" aria-label="Nueva habilidad"> <button type="button" class="btn-eliminar" aria-label="Eliminar habilidad">X</button>';
        ul.appendChild(li);
    });

    // Añadir nueva Formación
    document.getElementById('btn-add-formacion').addEventListener('click', () => {
        const contenedor = document.getElementById('contenedor-formacion');
        const fieldset = document.createElement('fieldset');
        fieldset.className = 'item-formacion-edit';
        fieldset.innerHTML = `
            <legend class="sr-only">Nuevo bloque de formación</legend>
            <input type="text" placeholder="Ej: Curso 2026-2027" aria-label="Fecha de formación">
            <input type="text" placeholder="Título obtenido" aria-label="Título obtenido">
            <textarea aria-label="Descripción de la formación" placeholder="Centro de estudios..."></textarea>
            <button type="button" class="btn-eliminar">Eliminar Formación</button>
            <hr>
        `;
        contenedor.appendChild(fieldset);
    });

    // Añadir nueva Experiencia
    document.getElementById('btn-add-experiencia').addEventListener('click', () => {
        const contenedor = document.getElementById('contenedor-experiencia');
        const fieldset = document.createElement('fieldset');
        fieldset.className = 'item-experiencia-edit';
        fieldset.innerHTML = `
            <legend class="sr-only">Nuevo bloque de experiencia</legend>
            <input type="text" placeholder="Ej: Septiembre 2026 - Actualidad" aria-label="Fecha de experiencia">
            <input type="text" placeholder="Cargo o voluntariado" aria-label="Puesto o cargo">
            <textarea aria-label="Descripción de la experiencia" placeholder="Funciones realizadas..."></textarea>
            <button type="button" class="btn-eliminar">Eliminar Experiencia</button>
            <hr>
        `;
        contenedor.appendChild(fieldset);
    });
});