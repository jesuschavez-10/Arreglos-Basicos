document.addEventListener('DOMContentLoaded', () => {

    // --- 1. DATOS SIMULADOS ---
    // En una aplicación real, esta función cargaría los datos desde una API.
    const getMentorsData = () => [
        { id: 1, name: 'Ana Rodríguez', specialty: 'Desarrollo Web', career: 'Ingeniería de Sistemas', rating: 4.8 },
        { id: 2, name: 'Carlos Pérez', specialty: 'Marketing Digital', career: 'Comunicación', rating: 4.5 },
        { id: 3, name: 'Laura Gómez', specialty: 'Diseño Gráfico', career: 'Diseño Multimedia', rating: 4.9 },
        { id: 4, name: 'Juan Díaz', specialty: 'Contabilidad', career: 'Finanzas', rating: 4.2 },
    ];

    const mockMentors = getMentorsData();
    const specialties = [...new Set(mockMentors.map(m => m.specialty))];
    let currentRatingValue = 0; // Almacena la valoración seleccionada por el usuario.

    // --- 2. CACHE DE ELEMENTOS DEL DOM ---
    const DOM = {
        mentorsList: document.getElementById('mentorsList'),
        filterSelect: document.getElementById('filterSelect'),
        searchInput: document.getElementById('searchInput'),
        btnGoogle: document.getElementById('btn-google'),
        btnCreateProfile: document.getElementById('btn-create-profile'),
        modalTpl: document.getElementById('modalTpl'),
        selectMentor: document.getElementById('selectMentor'),
        ratingMentor: document.getElementById('ratingMentor'),
        btnRequest: document.getElementById('btn-request'),
        btnSubmitRating: document.getElementById('btn-submit-rating'),
        ratingStarsContainer: document.getElementById('ratingStars')
    };
    
    // --- 3. FUNCIONES DE UTILIDAD (Modal, etc.) ---

    /** Muestra un modal dinámico con cierre robusto */
    function showModal(title, message) {
        if (!DOM.modalTpl) return;
        
        const clone = document.importNode(DOM.modalTpl.content, true);
        const modalElement = clone.querySelector('.modal-backdrop');
        const contentDiv = modalElement.querySelector('#modalContent');
        const closeModalBtn = modalElement.querySelector('#closeModal');

        contentDiv.innerHTML = `<h3>${title}</h3><p>${message}</p>`;
        
        document.body.appendChild(modalElement);
        // Usar clase para animación en CSS si es necesario
        modalElement.style.display = 'flex'; 

        const closeModal = () => modalElement.remove();

        closeModalBtn.addEventListener('click', closeModal);

        // Cierre al presionar ESC (se escucha en el documento)
        document.addEventListener('keydown', function handleEscape(e) {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', handleEscape);
            }
        });

        // Cierre al hacer clic fuera del modal
        modalElement.addEventListener('click', (e) => {
            if (e.target === modalElement) closeModal();
        });
    }

    // --- 4. FUNCIONES DE RENDERIZADO ---

    /** Renderiza el HTML para mostrar las estrellas de un mentor */
    const renderStarsDisplay = (rating) => {
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            // Usar 'star' de Material Icons
            const isFilled = i <= Math.round(rating); 
            const starClass = isFilled ? 'filled' : '';
            // Se usa i <= rating - 0.5 para el relleno parcial si se desea, pero aquí es un redondeo simple
            starsHtml += `<span class="material-icons star ${starClass}">star</span>`;
        }
        return starsHtml;
    };


    /** Genera el HTML de la tarjeta de un mentor */
    function createMentorCard(mentor) {
        return `
            <div class="mentor-card">
                <h4>${mentor.name}</h4>
                <p class="muted">${mentor.career}</p>
                <p><strong>Especialidad:</strong> ${mentor.specialty}</p>
                <div class="rating-display">
                    ${renderStarsDisplay(mentor.rating)} 
                    <span class="muted">(${mentor.rating})</span>
                </div>
                <button class="btn btn-primary full-width" data-mentor-id="${mentor.id}">Contactar</button>
            </div>
        `;
    }

    /** Renderiza la lista de mentores en el contenedor */
    function renderMentors(mentors) {
        if (!DOM.mentorsList) return;
        DOM.mentorsList.innerHTML = '';

        if (mentors.length === 0) {
            DOM.mentorsList.innerHTML = '<p class="muted">No se encontraron mentores que coincidan con la búsqueda.</p>';
            return;
        }

        mentors.forEach(mentor => {
            DOM.mentorsList.innerHTML += createMentorCard(mentor);
        });
    }

    /** Llena los selects (filtros y formularios) */
    function populateSelects() {
        // Llenar el filtro de especialidad
        specialties.forEach(spec => {
            const option = document.createElement('option');
            option.value = spec;
            option.textContent = spec;
            if (DOM.filterSelect) DOM.filterSelect.appendChild(option);
        });

        // Llenar los selects de formularios
        mockMentors.forEach(mentor => {
            const option = document.createElement('option');
            option.value = mentor.id;
            option.textContent = mentor.name;
            if (DOM.selectMentor) DOM.selectMentor.appendChild(option.cloneNode(true));
            if (DOM.ratingMentor) DOM.ratingMentor.appendChild(option);
        });
    }

    // --- 5. LÓGICA DE INTERACCIÓN ---

    /** Lógica de búsqueda y filtrado */
    function filterAndSearch() {
        if (!DOM.searchInput || !DOM.filterSelect) return;
        
        const searchTerm = DOM.searchInput.value.toLowerCase();
        const selectedSpecialty = DOM.filterSelect.value;

        const filtered = mockMentors.filter(mentor => {
            const matchesSearch = mentor.name.toLowerCase().includes(searchTerm) ||
                                  mentor.career.toLowerCase().includes(searchTerm) ||
                                  mentor.specialty.toLowerCase().includes(searchTerm);
            
            const matchesFilter = selectedSpecialty === "" || mentor.specialty === selectedSpecialty;

            return matchesSearch && matchesFilter;
        });

        renderMentors(filtered);
    }

    /** Inicializa el sistema interactivo de valoración por estrellas */
    function initRatingSystem() {
        if (!DOM.ratingStarsContainer) return;
        
        // Generar las 5 estrellas
        for (let i = 1; i <= 5; i++) {
            const star = document.createElement('span');
            star.classList.add('star', 'material-icons');
            star.textContent = 'star';
            star.dataset.value = i;
            DOM.ratingStarsContainer.appendChild(star);
        }

        const stars = DOM.ratingStarsContainer.querySelectorAll('.star');

        // Función para actualizar el color visual de las estrellas
        const updateStarsVisual = (value) => {
            stars.forEach(star => {
                star.classList.remove('filled');
                if (parseInt(star.dataset.value) <= value) {
                    star.classList.add('filled');
                }
            });
        };

        // Eventos de interacción:
        
        // 1. Hover: Previsualización
        DOM.ratingStarsContainer.addEventListener('mouseover', (e) => {
            if (e.target.classList.contains('star')) {
                updateStarsVisual(parseInt(e.target.dataset.value));
            }
        });

        // 2. Mouseout: Volver al valor seleccionado
        DOM.ratingStarsContainer.addEventListener('mouseout', () => {
            updateStarsVisual(currentRatingValue); 
        });

        // 3. Click: Fijar el valor
        DOM.ratingStarsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('star')) {
                currentRatingValue = parseInt(e.target.dataset.value);
                updateStarsVisual(currentRatingValue); 
                console.log("Valoración seleccionada:", currentRatingValue);
            }
        });
    }

    // --- 6. ASIGNACIÓN DE EVENTOS ---
    
    function attachEventListeners() {
        // Autenticación
        DOM.btnGoogle?.addEventListener('click', () => showModal("Iniciar Sesión", "Simulación: Redirigiendo a Google Auth."));
        DOM.btnCreateProfile?.addEventListener('click', () => showModal("Crear Perfil", "Simulación: Redirigiendo a la página de registro."));
        
        // Búsqueda y Filtro
        DOM.searchInput?.addEventListener('input', filterAndSearch);
        DOM.filterSelect?.addEventListener('change', filterAndSearch);

        // Solicitud de Mentoría
        DOM.btnRequest?.addEventListener('click', () => {
            const mentorId = DOM.selectMentor.value;
            const date = document.getElementById('sessionDate').value;
            if (mentorId && date) {
                showModal("Solicitud Enviada", `Solicitud para el mentor ID ${mentorId} el ${new Date(date).toLocaleString()}.`);
            } else {
                showModal("Error", "Por favor, selecciona un mentor y una fecha/hora.");
            }
        });

        // Envío de Valoración
        DOM.btnSubmitRating?.addEventListener('click', () => {
            const mentorId = DOM.ratingMentor.value;
            const comment = document.getElementById('ratingComment').value;
            
            if (mentorId && comment && currentRatingValue > 0) {
                showModal("Valoración Enviada", `Valoración de ${currentRatingValue} estrellas para el mentor ID ${mentorId}.`);
            } else {
                showModal("Error", "Por favor, selecciona un mentor, puntúa con estrellas y escribe un comentario.");
            }
        });

        // Delegación de eventos para 'Contactar' en la lista de mentores
        DOM.mentorsList?.addEventListener('click', (e) => {
            const button = e.target.closest('.btn-primary');
            if (button && button.dataset.mentorId) {
                const mentor = mockMentors.find(m => m.id == button.dataset.mentorId);
                showModal("Contactar Mentor", `Mensaje preparado para ${mentor.name}. Debes iniciar sesión para continuar.`);
            }
        });
    }

    // --- 7. INICIALIZACIÓN ---
    
    /** Función principal de arranque */
    function initializeApp() {
        populateSelects(); // Llena los desplegables
        renderMentors(mockMentors); // Muestra los mentores
        initRatingSystem(); // Inicializa el sistema de estrellas
        attachEventListeners(); // Asigna todos los escuchadores de eventos
    }

    initializeApp();
});