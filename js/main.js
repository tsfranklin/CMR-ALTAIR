/**
 * ==========================================================================
 * COLEGIO ALTAIR - PORTAL DEL ESTUDIANTE
 * js/main.js — Carga asíncrona modular de cabecera y pie de página con respaldo seguro
 * ==========================================================================
 */

(function () {
    'use strict';

    const FALLBACK_HEADER = `
<header class="site-header no-print" role="banner" aria-label="Encabezado institucional del Colegio Altair">
    <div class="site-header__inner">
        <a href="cv.html" class="brand" aria-label="Colegio Altair - Portal del Estudiante">
            <img src="img/logo-altair.png" alt="Escudo del Colegio Altair" class="brand__logo" width="40" height="47">
            <div class="brand__text">
                <span class="brand__title">Colegio Altair</span>
                <span class="brand__subtitle">PORTAL DEL ESTUDIANTE</span>
            </div>
        </a>

        <nav class="header-actions" aria-label="Acciones de sesión y perfil">
            <div class="user-badge" id="header-user-badge">
                <div class="user-badge__info">
                    <span class="user-badge__name" id="header-user-name">Lucía García</span>
                    <span class="user-badge__meta" id="header-user-group">4.º ESO · Grupo B</span>
                </div>
                <img src="img/lucia.png" alt="Foto de perfil de Lucía García" class="user-badge__avatar" width="38" height="38">
            </div>

            <button type="button" id="btn-logout" class="btn btn-outline-danger btn-sm" aria-label="Cerrar sesión y volver al acceso">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                <span>Cerrar Sesión</span>
            </button>
        </nav>
    </div>
</header>`;

    const FALLBACK_FOOTER = `
<footer class="site-footer no-print" role="contentinfo">
    <div class="site-footer__inner">
        <p class="site-footer__left">
            <strong>CURSO 2026–2027</strong> &middot; Colegio Altair &middot; Portal del Estudiante
        </p>
        <p class="site-footer__right">Contigo en cada paso.</p>
    </div>
</footer>`;

    /**
     * Carga un componente HTML mediante fetch con respaldo de seguridad
     * (garantiza funcionamiento tanto en servidor HTTP como en file://).
     * @param {string} targetId
     * @param {string} componentUrl
     * @param {string} fallbackHtml
     */
    async function loadComponent(targetId, componentUrl, fallbackHtml) {
        const container = document.getElementById(targetId);
        if (!container) return;

        try {
            const response = await fetch(componentUrl, { cache: 'no-cache' });
            if (!response.ok) {
                throw new Error('Error HTTP ' + response.status);
            }
            const html = await response.text();
            if (!html || !html.trim()) {
                throw new Error('Componente vacío');
            }
            container.innerHTML = html;
        } catch (err) {
            container.innerHTML = fallbackHtml;
        }
    }

    /**
     * Inicializa la carga modular de los componentes de la interfaz.
     */
    async function initLayoutComponents() {
        await Promise.all([
            loadComponent('header-placeholder', 'componentes/header.html', FALLBACK_HEADER),
            loadComponent('footer-placeholder', 'componentes/footer.html', FALLBACK_FOOTER)
        ]);

        // Vincular el evento de cierre de sesión una vez inyectada la cabecera
        if (window.AltairAuth && typeof window.AltairAuth.bindLogout === 'function') {
            window.AltairAuth.bindLogout();
        }

        // Notificar al resto de módulos (ej. js/cv.js) que la cabecera y el pie están listos
        window.dispatchEvent(new CustomEvent('altair:componentsLoaded'));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLayoutComponents);
    } else {
        initLayoutComponents();
    }
})();
