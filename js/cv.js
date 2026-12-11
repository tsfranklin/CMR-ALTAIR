/**
 * ==========================================================================
 * COLEGIO ALTAIR - PORTAL DEL ESTUDIANTE
 * js/cv.js — Controlador CRUD completo del CV, persistencia localStorage,
 *            modales interactivos, restauración Figma y exportación PDF
 * ==========================================================================
 */

(function () {
    'use strict';

    const CV_STORAGE_KEY = 'altair_cv_lucia_garcia_v1';

    /**
     * Datos iniciales exactos del prototipo de Figma para Lucía García.
     */
    const FIGMA_DEFAULT_DATA = {
        personal: {
            name: 'Lucía García',
            subtitle: 'Estudiante de 4.º ESO · Colegio Altair',
            group: '4.º ESO · Grupo B',
            avatar: 'img/lucia.png'
        },
        contact: {
            mobile: '600 123 456',
            landline: '954 11 22 33',
            emailPrimary: 'lgarcia@colegioaltair.net',
            emailSecondary: 'lucia.garcia@gmail.com',
            address: 'Calle Primavera, 15, 2º B\n41001 · Sevilla, Sevilla'
        },
        profile:
            'Soy alumna de 4.º de ESO, con interés por la tecnología y el aprendizaje colaborativo. Me gusta ayudar a mis compañeros y participar en proyectos del colegio. Quiero seguir desarrollando mis habilidades de comunicación, organización y trabajo en equipo.',
        skills: [
            'Comunicación y escucha activa',
            'Trabajo en equipo',
            'Organización del estudio',
            'Resolución de problemas',
            'Programación con Arduino'
        ],
        education: [
            {
                id: 'edu-1',
                date: 'Curso 2026–2027 · En curso',
                title: 'Educación Secundaria Obligatoria',
                center: 'Colegio Altair · 4.º ESO - Grupo B',
                description: 'Actualmente cursando 4.º de ESO.'
            },
            {
                id: 'edu-2',
                date: 'Julio 2026',
                title: 'Taller de robótica y programación',
                center: 'Campus tecnológico de verano',
                description:
                    'Diseño y programación de un robot con Arduino. Participación en un proyecto en equipo para resolver retos de lógica y automatización.'
            }
        ],
        experience: [
            {
                id: 'exp-1',
                date: 'Septiembre 2026 – Actualidad · Voluntariado',
                role: 'Apoyo escolar entre compañeros',
                organization: 'Colegio Altair',
                description:
                    'Acompañamiento a alumnos de 1.º de ESO en sus tareas y organización del estudio. Desarrollo de habilidades de comunicación y trabajo en equipo.'
            },
            {
                id: 'exp-2',
                date: 'Octubre 2025 – Junio 2026 · Experiencia formativa',
                role: 'Colaboración en la biblioteca escolar',
                organization: 'Colegio Altair',
                description:
                    'Apoyo en la organización del catálogo y en el préstamo de libros. Colaboración en actividades de animación a la lectura para Primaria.'
            }
        ]
    };

    let cvData = null;
    let activeConfirmCallback = null;
    let lastFocusedElement = null;

    /* ======================================================================
       UTILIDADES DE DATOS Y SEGURIDAD
       ====================================================================== */

    function cloneDefaultData() {
        return JSON.parse(JSON.stringify(FIGMA_DEFAULT_DATA));
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function generateId(prefix) {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    }

    function loadCvData() {
        try {
            const raw = localStorage.getItem(CV_STORAGE_KEY);
            if (!raw) {
                const initial = cloneDefaultData();
                localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(initial));
                return initial;
            }
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.personal || !parsed.contact || !Array.isArray(parsed.skills)) {
                throw new Error('Estructura de CV incompleta');
            }
            return parsed;
        } catch (err) {
            const fallback = cloneDefaultData();
            localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(fallback));
            return fallback;
        }
    }

    function saveCvData() {
        localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cvData));
    }

    /* ======================================================================
       NOTIFICACIONES FLOTANTES (TOAST)
       ====================================================================== */

    function showToast(message, variant) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast toast--' + (variant || 'success');
        toast.textContent = message;
        container.appendChild(toast);

        window.setTimeout(function () {
            toast.classList.add('is-leaving');
            window.setTimeout(function () {
                toast.remove();
            }, 220);
        }, 2800);
    }

    /* ======================================================================
       GESTIÓN DE MODALES ACCESIBLES
       ====================================================================== */

    function openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        lastFocusedElement = document.activeElement;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';

        const firstFocusable = modal.querySelector('input:not([type="hidden"]), textarea, button:not(.modal-close)');
        if (firstFocusable) {
            window.setTimeout(function () {
                firstFocusable.focus();
            }, 40);
        }
    }

    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal || modal.hidden) return;
        modal.hidden = true;

        const anyOpen = document.querySelector('.modal-backdrop:not([hidden])');
        if (!anyOpen) {
            document.body.style.overflow = '';
        }

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
            lastFocusedElement = null;
        }
    }

    function openConfirmModal(options) {
        const eyebrow = document.getElementById('modal-confirm-eyebrow');
        const title = document.getElementById('modal-confirm-title');
        const msg = document.getElementById('modal-confirm-message');
        const acceptBtn = document.getElementById('btn-confirm-accept');

        if (eyebrow) eyebrow.textContent = options.eyebrow || 'CONFIRMACIÓN';
        if (title) title.textContent = options.title || '¿Estás seguro?';
        if (msg) msg.textContent = options.message || 'Esta acción actualizará tus datos.';
        if (acceptBtn) acceptBtn.textContent = options.acceptLabel || 'Sí, confirmar';

        activeConfirmCallback = typeof options.onConfirm === 'function' ? options.onConfirm : null;
        openModal('modal-confirm');
    }

    /* ======================================================================
       RENDERIZADO DEL DOCUMENTO CV
       ====================================================================== */

    function syncHeaderUser() {
        const headerName = document.getElementById('header-user-name');
        const headerGroup = document.getElementById('header-user-group');
        if (headerName) headerName.textContent = cvData.personal.name;
        if (headerGroup) headerGroup.textContent = cvData.personal.group || '4.º ESO · Grupo B';
    }

    function renderPersonalAndContact() {
        const nameEl = document.getElementById('cv-name');
        const subtitleEl = document.getElementById('cv-subtitle');
        const toolbarHeading = document.getElementById('toolbar-student-heading');
        const contactList = document.getElementById('cv-contact-list');

        if (nameEl) nameEl.textContent = cvData.personal.name;
        if (subtitleEl) subtitleEl.textContent = cvData.personal.subtitle;
        if (toolbarHeading) toolbarHeading.textContent = 'Panel de Gestión - ' + cvData.personal.name;
        syncHeaderUser();

        if (!contactList) return;

        const contactFields = [
            {
                label: 'Móvil',
                value: cvData.contact.mobile,
                icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>'
            },
            {
                label: 'Fijo',
                value: cvData.contact.landline,
                icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>'
            },
            {
                label: 'Email',
                value: cvData.contact.emailPrimary,
                icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>'
            },
            {
                label: 'Email 2',
                value: cvData.contact.emailSecondary,
                icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>'
            },
            {
                label: 'Domicilio',
                value: cvData.contact.address,
                icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle></svg>'
            }
        ];

        contactList.innerHTML = contactFields
            .filter(function (field) {
                return field.value && field.value.trim() !== '';
            })
            .map(function (field) {
                return (
                    '<li class="contact-item">' +
                    '<span class="contact-item__icon" aria-hidden="true">' + field.icon + '</span>' +
                    '<div class="contact-item__content">' +
                    '<span class="contact-item__label">' + escapeHtml(field.label) + '</span>' +
                    '<span class="contact-item__value">' + escapeHtml(field.value) + '</span>' +
                    '</div>' +
                    '</li>'
                );
            })
            .join('');
    }

    function renderSkills() {
        const list = document.getElementById('cv-skills-list');
        if (!list) return;

        if (!cvData.skills.length) {
            list.innerHTML = '<li class="empty-state-light">Sin habilidades añadidas. Pulsa "+ Añadir" para incluir tus competencias.</li>';
            return;
        }

        list.innerHTML = cvData.skills
            .map(function (skill, index) {
                return (
                    '<li class="skill-pill">' +
                    '<span class="skill-pill__text" data-action="edit-skill" data-index="' + index + '" title="Pulsa para editar esta habilidad">' +
                    escapeHtml(skill) +
                    '</span>' +
                    '<button type="button" class="skill-pill__remove no-print" data-action="delete-skill" data-index="' + index + '" aria-label="Eliminar habilidad ' + escapeHtml(skill) + '" title="Eliminar">&times;</button>' +
                    '</li>'
                );
            })
            .join('');
    }

    function renderModalSkillsPreview() {
        const container = document.getElementById('modal-skills-pills');
        if (!container) return;

        if (!cvData.skills.length) {
            container.innerHTML = '<span class="text-secondary">Todavía no has añadido habilidades.</span>';
            return;
        }

        container.innerHTML = cvData.skills
            .map(function (skill, index) {
                return (
                    '<span class="modal-skill-pill">' +
                    '<span>' + escapeHtml(skill) + '</span>' +
                    '<button type="button" class="modal-skill-pill__del" data-modal-delete-skill="' + index + '" aria-label="Quitar ' + escapeHtml(skill) + '">&times;</button>' +
                    '</span>'
                );
            })
            .join('');
    }

    function renderProfile() {
        const profileEl = document.getElementById('cv-profile-text');
        if (!profileEl) return;
        profileEl.textContent = cvData.profile || 'Añade un breve extracto sobre tu perfil académico y objetivos.';
    }

    function renderEducation() {
        const container = document.getElementById('cv-education-list');
        if (!container) return;

        if (!cvData.education.length) {
            container.innerHTML = '<div class="empty-state">No hay formación académica registrada. Pulsa "+ Añadir Formación" para crear un registro.</div>';
            return;
        }

        container.innerHTML = cvData.education
            .map(function (item) {
                return (
                    '<article class="timeline-item" data-id="' + escapeHtml(item.id) + '">' +
                    '<div class="timeline-item__top">' +
                    '<div>' +
                    '<span class="timeline-item__date">' + escapeHtml(item.date) + '</span>' +
                    '<h4 class="timeline-item__title">' + escapeHtml(item.title) + '</h4>' +
                    '<p class="timeline-item__org">' + escapeHtml(item.center) + '</p>' +
                    '</div>' +
                    '<div class="timeline-item__actions no-print">' +
                    '<button type="button" class="btn-item-action" data-action="edit-education" data-id="' + escapeHtml(item.id) + '" aria-label="Editar formación ' + escapeHtml(item.title) + '">Editar</button>' +
                    '<button type="button" class="btn-item-action btn-item-action--danger" data-action="delete-education" data-id="' + escapeHtml(item.id) + '" aria-label="Eliminar formación ' + escapeHtml(item.title) + '">Eliminar</button>' +
                    '</div>' +
                    '</div>' +
                    (item.description ? '<p class="timeline-item__desc">' + escapeHtml(item.description) + '</p>' : '') +
                    '</article>'
                );
            })
            .join('');
    }

    function renderExperience() {
        const container = document.getElementById('cv-experience-list');
        if (!container) return;

        if (!cvData.experience.length) {
            container.innerHTML = '<div class="empty-state">No hay experiencia ni voluntariado registrado. Pulsa "+ Añadir Experiencia" para crear un registro.</div>';
            return;
        }

        container.innerHTML = cvData.experience
            .map(function (item) {
                return (
                    '<article class="timeline-item" data-id="' + escapeHtml(item.id) + '">' +
                    '<div class="timeline-item__top">' +
                    '<div>' +
                    '<span class="timeline-item__date">' + escapeHtml(item.date) + '</span>' +
                    '<h4 class="timeline-item__title">' + escapeHtml(item.role) + '</h4>' +
                    '<p class="timeline-item__org">' + escapeHtml(item.organization) + '</p>' +
                    '</div>' +
                    '<div class="timeline-item__actions no-print">' +
                    '<button type="button" class="btn-item-action" data-action="edit-experience" data-id="' + escapeHtml(item.id) + '" aria-label="Editar experiencia ' + escapeHtml(item.role) + '">Editar</button>' +
                    '<button type="button" class="btn-item-action btn-item-action--danger" data-action="delete-experience" data-id="' + escapeHtml(item.id) + '" aria-label="Eliminar experiencia ' + escapeHtml(item.role) + '">Eliminar</button>' +
                    '</div>' +
                    '</div>' +
                    (item.description ? '<p class="timeline-item__desc">' + escapeHtml(item.description) + '</p>' : '') +
                    '</article>'
                );
            })
            .join('');
    }

    function renderAll() {
        renderPersonalAndContact();
        renderSkills();
        renderProfile();
        renderEducation();
        renderExperience();
    }

    /* ======================================================================
       APERTURA Y GUARDADO DE FORMULARIOS CRUD
       ====================================================================== */

    function openContactModal() {
        document.getElementById('input-name').value = cvData.personal.name || '';
        document.getElementById('input-group').value = cvData.personal.group || '';
        document.getElementById('input-subtitle').value = cvData.personal.subtitle || '';
        document.getElementById('input-mobile').value = cvData.contact.mobile || '';
        document.getElementById('input-landline').value = cvData.contact.landline || '';
        document.getElementById('input-email-primary').value = cvData.contact.emailPrimary || '';
        document.getElementById('input-email-secondary').value = cvData.contact.emailSecondary || '';
        document.getElementById('input-address').value = cvData.contact.address || '';
        openModal('modal-contact');
    }

    function openProfileModal() {
        const textarea = document.getElementById('input-profile');
        const counter = document.getElementById('profile-char-count');
        textarea.value = cvData.profile || '';
        if (counter) counter.textContent = textarea.value.length + ' / 600';
        openModal('modal-profile');
    }

    function openSkillModal(editIndex) {
        const indexInput = document.getElementById('input-skill-index');
        const nameInput = document.getElementById('input-skill-name');
        const titleEl = document.getElementById('modal-skill-title');
        const saveBtn = document.getElementById('btn-save-skill');

        const isEditing = typeof editIndex === 'number' && editIndex >= 0 && editIndex < cvData.skills.length;
        indexInput.value = isEditing ? String(editIndex) : '-1';
        nameInput.value = isEditing ? cvData.skills[editIndex] : '';
        titleEl.textContent = isEditing ? 'Editar Habilidad' : 'Añadir Habilidad';
        saveBtn.textContent = isEditing ? 'Actualizar Habilidad' : 'Añadir Habilidad';

        renderModalSkillsPreview();
        openModal('modal-skill');
    }

    function openEducationModal(eduId) {
        const item = eduId ? cvData.education.find(function (e) { return e.id === eduId; }) : null;
        document.getElementById('input-edu-id').value = item ? item.id : '';
        document.getElementById('input-edu-date').value = item ? item.date : '';
        document.getElementById('input-edu-title').value = item ? item.title : '';
        document.getElementById('input-edu-center').value = item ? item.center : '';
        document.getElementById('input-edu-description').value = item ? item.description : '';
        document.getElementById('modal-education-title').textContent = item ? 'Editar Formación Académica' : 'Añadir Formación Académica';
        document.getElementById('btn-save-education').textContent = item ? 'Guardar Cambios' : 'Añadir Formación';
        openModal('modal-education');
    }

    function openExperienceModal(expId) {
        const item = expId ? cvData.experience.find(function (e) { return e.id === expId; }) : null;
        document.getElementById('input-exp-id').value = item ? item.id : '';
        document.getElementById('input-exp-date').value = item ? item.date : '';
        document.getElementById('input-exp-role').value = item ? item.role : '';
        document.getElementById('input-exp-org').value = item ? item.organization : '';
        document.getElementById('input-exp-description').value = item ? item.description : '';
        document.getElementById('modal-experience-title').textContent = item ? 'Editar Experiencia / Voluntariado' : 'Añadir Experiencia / Voluntariado';
        document.getElementById('btn-save-experience').textContent = item ? 'Guardar Cambios' : 'Añadir Experiencia';
        openModal('modal-experience');
    }

    function exportCvToPdf() {
        const previousTitle = document.title;
        document.title = 'CV - ' + (cvData.personal.name || 'Lucía García') + ' - Colegio Altair';
        window.print();
        window.setTimeout(function () {
            document.title = previousTitle;
        }, 500);
    }

    /* ======================================================================
       EVENTOS E INICIALIZACIÓN
       ====================================================================== */

    function bindEvents() {
        // Barra de herramientas
        document.getElementById('btn-download-pdf').addEventListener('click', exportCvToPdf);

        document.getElementById('btn-share-cv').addEventListener('click', function () {
            openModal('modal-share');
        });

        document.getElementById('btn-reset-figma').addEventListener('click', function () {
            openConfirmModal({
                eyebrow: 'CURRÍCULUM · RESTAURAR DATOS',
                title: '¿Restaurar datos originales de Figma?',
                message: 'Se perderán todos los cambios personalizados y el CV volverá a los datos iniciales de Lucía García.',
                acceptLabel: 'Sí, restaurar',
                onConfirm: function () {
                    cvData = cloneDefaultData();
                    saveCvData();
                    renderAll();
                    showToast('Datos originales de Figma restaurados correctamente.', 'info');
                }
            });
        });

        // Botones de edición y adición de secciones
        document.getElementById('btn-edit-contact').addEventListener('click', openContactModal);
        document.getElementById('btn-edit-profile').addEventListener('click', openProfileModal);
        document.getElementById('btn-add-skill').addEventListener('click', function () {
            openSkillModal(-1);
        });
        document.getElementById('btn-add-education').addEventListener('click', function () {
            openEducationModal(null);
        });
        document.getElementById('btn-add-experience').addEventListener('click', function () {
            openExperienceModal(null);
        });

        // Contador de caracteres en Perfil
        const profileInput = document.getElementById('input-profile');
        const profileCounter = document.getElementById('profile-char-count');
        profileInput.addEventListener('input', function () {
            if (profileCounter) {
                profileCounter.textContent = profileInput.value.length + ' / 600';
            }
        });

        // Delegación de eventos en Habilidades (editar al pulsar texto, eliminar con ×)
        document.getElementById('cv-skills-list').addEventListener('click', function (e) {
            const target = e.target.closest('[data-action]');
            if (!target) return;
            const action = target.dataset.action;
            const index = Number(target.dataset.index);

            if (action === 'edit-skill') {
                openSkillModal(index);
            } else if (action === 'delete-skill') {
                const removed = cvData.skills[index];
                cvData.skills.splice(index, 1);
                saveCvData();
                renderSkills();
                showToast('Habilidad "' + removed + '" eliminada.', 'warning');
            }
        });

        // Eliminar habilidad desde las etiquetas dentro del modal de habilidades
        document.getElementById('modal-skills-pills').addEventListener('click', function (e) {
            const btn = e.target.closest('[data-modal-delete-skill]');
            if (!btn) return;
            const index = Number(btn.dataset.modalDeleteSkill);
            const removed = cvData.skills[index];
            cvData.skills.splice(index, 1);
            saveCvData();
            renderSkills();
            renderModalSkillsPreview();
            showToast('Habilidad "' + removed + '" eliminada.', 'warning');
        });

        // Delegación de eventos en Formación Académica
        document.getElementById('cv-education-list').addEventListener('click', function (e) {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const id = btn.dataset.id;

            if (action === 'edit-education') {
                openEducationModal(id);
            } else if (action === 'delete-education') {
                const item = cvData.education.find(function (entry) { return entry.id === id; });
                openConfirmModal({
                    eyebrow: 'FORMACIÓN ACADÉMICA · ELIMINAR',
                    title: '¿Eliminar este registro?',
                    message: 'Se eliminará "' + (item ? item.title : 'esta formación') + '" de tu currículum.',
                    acceptLabel: 'Sí, eliminar',
                    onConfirm: function () {
                        cvData.education = cvData.education.filter(function (entry) { return entry.id !== id; });
                        saveCvData();
                        renderEducation();
                        showToast('Formación académica eliminada.', 'warning');
                    }
                });
            }
        });

        // Delegación de eventos en Experiencia / Voluntariado
        document.getElementById('cv-experience-list').addEventListener('click', function (e) {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const id = btn.dataset.id;

            if (action === 'edit-experience') {
                openExperienceModal(id);
            } else if (action === 'delete-experience') {
                const item = cvData.experience.find(function (entry) { return entry.id === id; });
                openConfirmModal({
                    eyebrow: 'EXPERIENCIA · ELIMINAR',
                    title: '¿Eliminar este registro?',
                    message: 'Se eliminará "' + (item ? item.role : 'esta experiencia') + '" de tu currículum.',
                    acceptLabel: 'Sí, eliminar',
                    onConfirm: function () {
                        cvData.experience = cvData.experience.filter(function (entry) { return entry.id !== id; });
                        saveCvData();
                        renderExperience();
                        showToast('Experiencia eliminada.', 'warning');
                    }
                });
            }
        });

        // Envío de formulario: Datos personales y de contacto
        document.getElementById('form-contact').addEventListener('submit', function (e) {
            e.preventDefault();
            const name = document.getElementById('input-name').value.trim();
            const group = document.getElementById('input-group').value.trim();
            const subtitle = document.getElementById('input-subtitle').value.trim();
            const mobile = document.getElementById('input-mobile').value.trim();
            const landline = document.getElementById('input-landline').value.trim();
            const emailPrimary = document.getElementById('input-email-primary').value.trim();
            const emailSecondary = document.getElementById('input-email-secondary').value.trim();
            const address = document.getElementById('input-address').value.trim();

            if (!name || !subtitle || !mobile || !emailPrimary) {
                showToast('Completa los campos obligatorios marcados con *.', 'warning');
                return;
            }

            cvData.personal.name = name;
            cvData.personal.group = group || cvData.personal.group;
            cvData.personal.subtitle = subtitle;
            cvData.contact.mobile = mobile;
            cvData.contact.landline = landline;
            cvData.contact.emailPrimary = emailPrimary;
            cvData.contact.emailSecondary = emailSecondary;
            cvData.contact.address = address;

            saveCvData();
            renderPersonalAndContact();
            closeModal('modal-contact');
            showToast('Datos personales y de contacto actualizados.', 'success');
        });

        // Envío de formulario: Extracto de Perfil
        document.getElementById('form-profile').addEventListener('submit', function (e) {
            e.preventDefault();
            const text = document.getElementById('input-profile').value.trim();
            if (!text) {
                showToast('El extracto de perfil no puede quedar vacío.', 'warning');
                return;
            }

            cvData.profile = text;
            saveCvData();
            renderProfile();
            closeModal('modal-profile');
            showToast('Extracto de perfil guardado correctamente.', 'success');
        });

        // Envío de formulario: Añadir / Editar Habilidad
        document.getElementById('form-skill').addEventListener('submit', function (e) {
            e.preventDefault();
            const index = Number(document.getElementById('input-skill-index').value);
            const value = document.getElementById('input-skill-name').value.trim();

            if (!value) {
                showToast('Escribe el nombre de la habilidad.', 'warning');
                return;
            }

            const duplicateIndex = cvData.skills.findIndex(function (s) {
                return s.toLowerCase() === value.toLowerCase();
            });

            if (duplicateIndex !== -1 && duplicateIndex !== index) {
                showToast('Esa habilidad ya está en tu lista.', 'warning');
                return;
            }

            if (index >= 0 && index < cvData.skills.length) {
                cvData.skills[index] = value;
                showToast('Habilidad actualizada.', 'success');
            } else {
                cvData.skills.push(value);
                showToast('Habilidad "' + value + '" añadida.', 'success');
            }

            saveCvData();
            renderSkills();
            closeModal('modal-skill');
        });

        // Envío de formulario: Añadir / Editar Formación Académica
        document.getElementById('form-education').addEventListener('submit', function (e) {
            e.preventDefault();
            const id = document.getElementById('input-edu-id').value.trim();
            const date = document.getElementById('input-edu-date').value.trim();
            const title = document.getElementById('input-edu-title').value.trim();
            const center = document.getElementById('input-edu-center').value.trim();
            const description = document.getElementById('input-edu-description').value.trim();

            if (!date || !title || !center) {
                showToast('Completa Fecha/Curso, Título y Centro.', 'warning');
                return;
            }

            if (id) {
                const idx = cvData.education.findIndex(function (item) { return item.id === id; });
                if (idx !== -1) {
                    cvData.education[idx] = { id: id, date: date, title: title, center: center, description: description };
                }
                showToast('Formación académica actualizada.', 'success');
            } else {
                cvData.education.unshift({
                    id: generateId('edu'),
                    date: date,
                    title: title,
                    center: center,
                    description: description
                });
                showToast('Nueva formación académica añadida.', 'success');
            }

            saveCvData();
            renderEducation();
            closeModal('modal-education');
        });

        // Envío de formulario: Añadir / Editar Experiencia / Voluntariado
        document.getElementById('form-experience').addEventListener('submit', function (e) {
            e.preventDefault();
            const id = document.getElementById('input-exp-id').value.trim();
            const date = document.getElementById('input-exp-date').value.trim();
            const role = document.getElementById('input-exp-role').value.trim();
            const organization = document.getElementById('input-exp-org').value.trim();
            const description = document.getElementById('input-exp-description').value.trim();

            if (!date || !role || !organization) {
                showToast('Completa Fecha, Puesto y Centro/Organización.', 'warning');
                return;
            }

            if (id) {
                const idx = cvData.experience.findIndex(function (item) { return item.id === id; });
                if (idx !== -1) {
                    cvData.experience[idx] = { id: id, date: date, role: role, organization: organization, description: description };
                }
                showToast('Experiencia actualizada.', 'success');
            } else {
                cvData.experience.unshift({
                    id: generateId('exp'),
                    date: date,
                    role: role,
                    organization: organization,
                    description: description
                });
                showToast('Nueva experiencia añadida.', 'success');
            }

            saveCvData();
            renderExperience();
            closeModal('modal-experience');
        });

        // Modal Compartir Documento
        document.getElementById('btn-share-gmail').addEventListener('click', function () {
            const subject = encodeURIComponent('Currículum Vitae - ' + cvData.personal.name + ' (Colegio Altair)');
            const body = encodeURIComponent(
                'Hola,\n\nComparto el currículum académico de ' + cvData.personal.name + ' (' + cvData.personal.subtitle + ').\n\nEnlace: ' + window.location.href
            );
            window.open('mailto:?subject=' + subject + '&body=' + body, '_blank');
            closeModal('modal-share');
            showToast('Abriendo cliente de correo...', 'info');
        });

        document.getElementById('btn-share-whatsapp').addEventListener('click', function () {
            const text = encodeURIComponent('Currículum Vitae de ' + cvData.personal.name + ' - Colegio Altair: ' + window.location.href);
            window.open('https://wa.me/?text=' + text, '_blank', 'noopener,noreferrer');
            closeModal('modal-share');
            showToast('Abriendo WhatsApp...', 'info');
        });

        document.getElementById('btn-share-copy').addEventListener('click', function () {
            const url = window.location.href;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(function () {
                    closeModal('modal-share');
                    showToast('Enlace copiado al portapapeles.', 'success');
                }).catch(function () {
                    closeModal('modal-share');
                    showToast('Enlace listo: ' + url, 'info');
                });
            } else {
                closeModal('modal-share');
                showToast('Enlace listo: ' + url, 'info');
            }
        });

        // Aceptar en modal de confirmación
        document.getElementById('btn-confirm-accept').addEventListener('click', function () {
            const cb = activeConfirmCallback;
            activeConfirmCallback = null;
            closeModal('modal-confirm');
            if (cb) cb();
        });

        // Cerrar modales con el botón, clic en el fondo oscuro o tecla Escape
        document.addEventListener('click', function (e) {
            const closeBtn = e.target.closest('[data-close-modal]');
            if (closeBtn) {
                closeModal(closeBtn.dataset.closeModal);
                return;
            }
            if (e.target.classList.contains('modal-backdrop')) {
                closeModal(e.target.id);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                const openModals = document.querySelectorAll('.modal-backdrop:not([hidden])');
                if (openModals.length) {
                    closeModal(openModals[openModals.length - 1].id);
                }
            }
        });

        // Sincronizar nombre y grupo de la cabecera cuando js/main.js termine de inyectar header.html
        window.addEventListener('altair:componentsLoaded', syncHeaderUser);
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (!window.AltairAuth || !window.AltairAuth.requireAuth()) {
            return;
        }
        cvData = loadCvData();
        renderAll();
        bindEvents();
    });
})();
