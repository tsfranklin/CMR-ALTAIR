/**
 * ==========================================================================
 * COLEGIO ALTAIR - PORTAL DEL ESTUDIANTE
 * js/auth.js — Autenticación, validación en tiempo real, protección de ruta y cierre de sesión
 * ==========================================================================
 */

(function () {
    'use strict';

    const SESSION_KEY = 'altair_portal_session';
    const REMEMBER_EMAIL_KEY = 'altair_remembered_email';
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const VALID_USER = {
        email: 'lucia.garcia@colegioaltair.net',
        password: '123456',
        name: 'Lucía García',
        group: '4.º ESO · Grupo B'
    };

    /**
     * Lee la sesión activa desde localStorage.
     * @returns {object|null}
     */
    function getSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.authenticated === true && typeof parsed.token === 'string' && parsed.token.length > 0) {
                return parsed;
            }
            return null;
        } catch (err) {
            return null;
        }
    }

    /**
     * Comprueba si existe una sesión válida.
     * @returns {boolean}
     */
    function isAuthenticated() {
        return getSession() !== null;
    }

    /**
     * Protección de ruta (Auth Guard): bloquea el acceso a rutas protegidas (como cv.html).
     * @returns {boolean} true si está autenticado; false si redirige a index.html
     */
    function requireAuth() {
        if (!isAuthenticated()) {
            window.location.replace('index.html');
            return false;
        }
        return true;
    }

    /**
     * Crea y guarda el token de sesión en localStorage.
     * @param {string} email
     * @param {boolean} remember
     */
    function createSession(email, remember) {
        const token = 'altair_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
        const sessionData = {
            authenticated: true,
            token: token,
            email: email,
            name: VALID_USER.name,
            group: VALID_USER.group,
            remember: Boolean(remember),
            loginAt: new Date().toISOString()
        };

        localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));

        if (remember) {
            localStorage.setItem(REMEMBER_EMAIL_KEY, email);
        } else {
            localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
    }

    /**
     * Cierra la sesión actual y redirige a index.html.
     */
    function logout() {
        localStorage.removeItem(SESSION_KEY);
        window.location.replace('index.html');
    }

    /**
     * Vincula el botón de cerrar sesión (útil tras la carga asíncrona de la cabecera).
     */
    function bindLogout() {
        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn && !logoutBtn.dataset.boundLogout) {
            logoutBtn.dataset.boundLogout = 'true';
            logoutBtn.addEventListener('click', function () {
                logout();
            });
        }
    }

    // Exponer API pública de autenticación
    window.AltairAuth = {
        SESSION_KEY: SESSION_KEY,
        VALID_USER: VALID_USER,
        getSession: getSession,
        isAuthenticated: isAuthenticated,
        requireAuth: requireAuth,
        logout: logout,
        bindLogout: bindLogout
    };

    /* ======================================================================
       INICIALIZACIÓN DE LA PANTALLA DE INICIO DE SESIÓN (index.html)
       ====================================================================== */
    document.addEventListener('DOMContentLoaded', function () {
        const page = document.body ? document.body.dataset.page : '';

        if (page === 'cv') {
            requireAuth();
            bindLogout();
            return;
        }

        if (page !== 'login') {
            return;
        }

        // Si el usuario ya inició sesión, redirigir directamente al panel de CV
        if (isAuthenticated()) {
            window.location.replace('cv.html');
            return;
        }

        const form = document.getElementById('login-form');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const rememberCheckbox = document.getElementById('remember');
        const emailError = document.getElementById('email-error');
        const passwordError = document.getElementById('password-error');
        const alertBox = document.getElementById('login-alert');
        const submitBtn = document.getElementById('btn-login-submit');
        const submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
        const submitSpinner = submitBtn ? submitBtn.querySelector('.btn-spinner') : null;
        const togglePasswordBtn = document.getElementById('toggle-password');
        const autofillBtn = document.getElementById('btn-autofill-demo');
        const forgotLink = document.getElementById('forgot-password-link');
        const forgotModal = document.getElementById('modal-forgot');

        // Restaurar correo si se marcó "Recordarme" previamente
        const rememberedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
        if (rememberedEmail && emailInput) {
            emailInput.value = rememberedEmail;
            if (rememberCheckbox) rememberCheckbox.checked = true;
        }

        function setFieldError(inputEl, errorEl, message) {
            if (!inputEl || !errorEl) return;
            errorEl.textContent = message;
            if (message) {
                inputEl.classList.add('is-invalid');
                inputEl.setAttribute('aria-invalid', 'true');
            } else {
                inputEl.classList.remove('is-invalid');
                inputEl.removeAttribute('aria-invalid');
            }
        }

        function showAlert(message, type) {
            if (!alertBox) return;
            alertBox.textContent = message;
            alertBox.className = 'form-alert form-alert--' + (type || 'error');
            alertBox.hidden = false;
        }

        function hideAlert() {
            if (!alertBox) return;
            alertBox.hidden = true;
            alertBox.textContent = '';
        }

        function validateEmail(showEmptyError) {
            const value = emailInput.value.trim();
            if (!value) {
                if (showEmptyError) {
                    setFieldError(emailInput, emailError, 'Introduce tu correo electrónico institucional.');
                } else {
                    setFieldError(emailInput, emailError, '');
                }
                return false;
            }
            if (!EMAIL_REGEX.test(value)) {
                setFieldError(emailInput, emailError, 'El formato del correo electrónico no es válido.');
                return false;
            }
            setFieldError(emailInput, emailError, '');
            return true;
        }

        function validatePassword(showEmptyError) {
            const value = passwordInput.value;
            if (!value.trim()) {
                if (showEmptyError) {
                    setFieldError(passwordInput, passwordError, 'Introduce tu contraseña para continuar.');
                } else {
                    setFieldError(passwordInput, passwordError, '');
                }
                return false;
            }
            setFieldError(passwordInput, passwordError, '');
            return true;
        }

        function setLoading(isLoading) {
            if (!submitBtn) return;
            submitBtn.disabled = isLoading;
            if (submitLabel) {
                submitLabel.textContent = isLoading ? 'Verificando acceso...' : 'Acceder al Portal';
            }
            if (submitSpinner) {
                submitSpinner.hidden = !isLoading;
            }
        }

        // Validación en tiempo real
        if (emailInput) {
            emailInput.addEventListener('input', function () {
                hideAlert();
                validateEmail(false);
            });
            emailInput.addEventListener('blur', function () {
                validateEmail(true);
            });
        }

        if (passwordInput) {
            passwordInput.addEventListener('input', function () {
                hideAlert();
                validatePassword(false);
            });
            passwordInput.addEventListener('blur', function () {
                validatePassword(true);
            });
        }

        // Alternar visibilidad (mostrar / ocultar) de la contraseña
        if (togglePasswordBtn && passwordInput) {
            const iconOpen = togglePasswordBtn.querySelector('.icon-eye-open');
            const iconClosed = togglePasswordBtn.querySelector('.icon-eye-closed');

            togglePasswordBtn.addEventListener('click', function () {
                const isPassword = passwordInput.type === 'password';
                passwordInput.type = isPassword ? 'text' : 'password';
                togglePasswordBtn.setAttribute('aria-pressed', String(isPassword));
                togglePasswordBtn.setAttribute('aria-label', isPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
                if (iconOpen) iconOpen.hidden = isPassword;
                if (iconClosed) iconClosed.hidden = !isPassword;
            });
        }

        // Botón rápido para autocompletar credenciales de prueba
        if (autofillBtn) {
            autofillBtn.addEventListener('click', function () {
                emailInput.value = VALID_USER.email;
                passwordInput.value = VALID_USER.password;
                hideAlert();
                validateEmail(true);
                validatePassword(true);
                emailInput.focus();
            });
        }

        // Modal "¿Olvidaste tu contraseña?"
        function closeForgotModal() {
            if (forgotModal) forgotModal.hidden = true;
        }

        if (forgotLink && forgotModal) {
            forgotLink.addEventListener('click', function (e) {
                e.preventDefault();
                forgotModal.hidden = false;
            });

            forgotModal.addEventListener('click', function (e) {
                if (e.target === forgotModal || e.target.closest('[data-close-modal="modal-forgot"]')) {
                    closeForgotModal();
                }
            });

            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && !forgotModal.hidden) {
                    closeForgotModal();
                }
            });
        }

        // Envío del formulario con transición realista de 1 segundo
        if (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                hideAlert();

                const isEmailValid = validateEmail(true);
                const isPasswordValid = validatePassword(true);

                if (!isEmailValid || !isPasswordValid) {
                    if (!isEmailValid) {
                        emailInput.focus();
                    } else {
                        passwordInput.focus();
                    }
                    return;
                }

                const emailValue = emailInput.value.trim().toLowerCase();
                const passwordValue = passwordInput.value;

                setLoading(true);

                window.setTimeout(function () {
                    if (emailValue === VALID_USER.email && passwordValue === VALID_USER.password) {
                        createSession(emailValue, rememberCheckbox && rememberCheckbox.checked);
                        showAlert('Acceso verificado. Redirigiendo al portal...', 'success');
                        window.location.href = 'cv.html';
                    } else {
                        setLoading(false);
                        showAlert('Credenciales incorrectas. Comprueba tu correo electrónico y contraseña.', 'error');
                        passwordInput.focus();
                        passwordInput.select();
                    }
                }, 1000);
            });
        }
    });
})();
