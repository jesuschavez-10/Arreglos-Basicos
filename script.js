document.addEventListener('DOMContentLoaded', () => {

    /* ========================================= */
    /* 1. ESTADO GLOBAL Y DATOS SIMULADOS        */
    /* (Propiedades del Mentor ordenadas por la vista) */
    /* ========================================= */

    let isAuthenticated = false; 
    let userName = 'Invitado';   

    const getMentorsData = () => [
        { 
            id: 1, 
            name: 'Ana Rodríguez', // 1. Nombre
            career: 'Ingeniería de Sistemas', // 2. Carrera/Título
            specialty: 'Desarrollo Web', // 3. Especialidad
            rating: 4.8 // 4. Puntuación
        },
        { 
            id: 2, 
            name: 'Carlos Pérez', 
            career: 'Comunicación', 
            specialty: 'Marketing Digital', 
            rating: 4.5 
        },
        { 
            id: 3, 
            name: 'Laura Gómez', 
            career: 'Diseño Multimedia', 
            specialty: 'Diseño Gráfico', 
            rating: 4.9 
        },
        { 
            id: 4, 
            name: 'Juan Díaz', 
            career: 'Finanzas', 
            specialty: 'Contabilidad', 
            rating: 4.2 
        },
    ];

    const mockMentors = getMentorsData();
    const specialties = [...new Set(mockMentors.map(m => m.specialty))];
    let currentRatingValue = 0; 


    /* ========================================= */
    /* 2. CACHE DE ELEMENTOS DEL DOM             */
    /* ========================================= */
    
    const DOM = {
        // --- SECCIÓN CENTRAL (Mentores y Búsqueda) ---
        mentorsList: document.getElementById('mentorsList'),
        filterSelect: document.getElementById('filterSelect'),
        searchInput: document.getElementById('searchInput'),
        
        // --- SECCIÓN DERECHA (Solicitar y Valorar) ---
        selectMentor: document.getElementById('selectMentor'),
        ratingMentor: document.getElementById('ratingMentor'),
        btnRequest: document.getElementById('btn-request'),
        btnSubmitRating: document.getElementById('btn-submit-rating'),
        ratingStarsContainer: document.getElementById('ratingStars'),
        
        // --- CABECERA Y LAYOUT (Autenticación) ---
        authContainer: document.getElementById('authContainer'), 
        authMessage: document.getElementById('authMessage'), 
        welcomeScreen: document.getElementById('welcomeScreen'), 
        appContent: document.getElementById('appContent'),

        // --- MODALES (Utilidades) ---
        modalTpl: document.getElementById('modalTpl'),
        registerModalTpl: document.getElementById('registerModalTpl'), 
    };
    

    /* ========================================= */
    /* 3. UTILIDADES DE LA INTERFAZ (MODALES)    */
    /* ========================================= */
    
    /** Muestra un modal dinámico (informativo o formulario de registro) */
    function showModal(title, message, isForm = false) {
        const template = isForm ? DOM.registerModalTpl : DOM.modalTpl;
        if (!template) return;
        
        const clone = document.importNode(template.content, true);
        const modalElement = clone.querySelector('.modal-backdrop');
        const contentDiv = modalElement.querySelector('#modalContent');
        const closeModalBtn = modalElement.querySelector('#closeModal');

        if (!isForm) {
            contentDiv.innerHTML = `<h3>${title}</h3><p>${message}</p>`;
        }
        
        document.body.appendChild(modalElement);
        modalElement.style.display = 'flex'; 

        const closeModal = () => modalElement.remove();

        closeModalBtn.addEventListener('click', closeModal);

        // Cierre robusto (ESC y click fuera)
        document.addEventListener('keydown', function handleEscape(e) {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', handleEscape);
            }
        });

        modalElement.addEventListener('click', (e) => {
            if (e.target === modalElement) closeModal();
        });

        return { modalElement, closeModal };
    }


    /* ========================================= */
    /* 4. FUNCIONES DE RENDERIZADO               */
    /* ========================================= */

    /** Renderiza las estrellas de valoración de un mentor */
    const renderStarsDisplay = (rating) => {
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            const isFilled = i <= Math.round(rating); 
            const starClass = isFilled ? 'filled' : '';
            starsHtml += `<span class="material-icons star ${starClass}">star</span>`;
        }
        return starsHtml;
    };

    /** Genera la tarjeta HTML de un mentor */
    function createMentorCard(mentor) {
        // La clase 'text-center' se agrega al contenedor principal 'mentor-card'
        const buttonText = isAuthenticated ? 'Contactar' : 'Iniciar Sesión para Contactar';
        const buttonClass = isAuthenticated ? 'btn-primary' : 'btn-disabled'; 
        const buttonDisabled = isAuthenticated ? '' : 'disabled'; 
        
        return `
            <div class="mentor-card text-center">
                <h4>${mentor.name}</h4>
                <p class="muted">${mentor.career}</p>
                <p><strong>Especialidad:</strong> ${mentor.specialty}</p>
                <div class="rating-display centered-stars">
                    ${renderStarsDisplay(mentor.rating)} 
                    <span class="muted">(${mentor.rating})</span>
                </div>
                <button class="btn full-width ${buttonClass}" data-mentor-id="${mentor.id}" ${buttonDisabled}>
                    ${buttonText}
                </button>
            </div>
        `;
    }

    /** Renderiza la lista completa de mentores */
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

    /** Llena los selectores de filtros (Búsqueda) y formularios (Solicitar/Valorar) */
    function populateSelects() {
        // Llenar el filtro de especialidad
        specialties.forEach(spec => {
            const option = document.createElement('option');
            option.value = spec;
            option.textContent = spec;
            if (DOM.filterSelect) DOM.filterSelect.appendChild(option);
        });

        // Llenar los selects de formularios de mentoría y valoración
        mockMentors.forEach(mentor => {
            const option = document.createElement('option');
            option.value = mentor.id;
            option.textContent = mentor.name;
            if (DOM.selectMentor) DOM.selectMentor.appendChild(option.cloneNode(true));
            if (DOM.ratingMentor) DOM.ratingMentor.appendChild(option);
        });
    }


    /* ========================================= */
    /* 5. LÓGICA DE INTERACCIÓN PRINCIPAL        */
    /* (Búsqueda, Filtro, Rating Star)           */
    /* ========================================= */

    /** Lógica de búsqueda y filtrado de mentores */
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

    /** Inicializa el sistema interactivo de valoración por estrellas (Sección Valorar Mentoría) */
    function initRatingSystem() {
        if (!DOM.ratingStarsContainer) return;
        
        // Generar las 5 estrellas (Solo si no existen)
        if (DOM.ratingStarsContainer.children.length === 0) {
            for (let i = 1; i <= 5; i++) {
                const star = document.createElement('span');
                star.classList.add('star', 'material-icons');
                star.textContent = 'star';
                star.dataset.value = i;
                DOM.ratingStarsContainer.appendChild(star);
            }
        }

        const stars = DOM.ratingStarsContainer.querySelectorAll('.star');

        const updateStarsVisual = (value) => {
            stars.forEach(star => {
                star.classList.remove('filled');
                if (parseInt(star.dataset.value) <= value) {
                    star.classList.add('filled');
                }
            });
        };
        
        // Eventos de rating
        DOM.ratingStarsContainer.addEventListener('mouseover', (e) => {
            if (e.target.classList.contains('star')) {
                updateStarsVisual(parseInt(e.target.dataset.value));
            }
        });
        DOM.ratingStarsContainer.addEventListener('mouseout', () => {
            updateStarsVisual(currentRatingValue); 
        });
        DOM.ratingStarsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('star')) {
                currentRatingValue = parseInt(e.target.dataset.value);
                updateStarsVisual(currentRatingValue); 
            }
        });
    }


    /* ========================================= */
    /* 6. MANEJADORES DE ACCIONES AUTENTICADAS   */
    /* (Solicitar, Valorar, Contactar)           */
    /* ========================================= */

    /** Maneja el envío del formulario de solicitud de mentoría */
    const handleRequestMentorship = () => {
        if (!isAuthenticated) return showModal("Acceso Denegado", "Debes iniciar sesión para enviar una solicitud de mentoría.");
            
        const mentorId = DOM.selectMentor.value;
        const date = document.getElementById('sessionDate').value;
        const mentor = mockMentors.find(m => m.id == mentorId);

        if (mentorId && date) {
            showModal("Solicitud Enviada", `Solicitud de sesión enviada a ${mentor.name} para el ${new Date(date).toLocaleString()}.`);
        } else {
            showModal("Error", "Por favor, selecciona un mentor y una fecha/hora.");
        }
    };

    /** Maneja el envío del formulario de valoración de un mentor */
    const handleSubmitRating = () => {
        if (!isAuthenticated) return showModal("Acceso Denegado", "Debes iniciar sesión para enviar una valoración.");

        const mentorId = DOM.ratingMentor.value;
        const comment = document.getElementById('ratingComment').value;
        const mentor = mockMentors.find(m => m.id == mentorId);
        
        if (mentorId && comment && currentRatingValue > 0) {
            showModal("Valoración Enviada", `Valoración de ${currentRatingValue} estrellas enviada para ${mentor.name}.`);
        } else {
            showModal("Error", "Por favor, selecciona un mentor, puntúa con estrellas y escribe un comentario.");
        }
    };

    /** Maneja el clic en el botón 'Contactar' de la tarjeta de mentor */
    const handleContactMentor = (e) => {
        const button = e.target.closest('.btn');
        if (button && button.dataset.mentorId) {
            if (!isAuthenticated) {
                showModal("Acceso Denegado", "Debes iniciar sesión para contactar a un mentor.");
                return; 
            }
            const mentor = mockMentors.find(m => m.id == button.dataset.mentorId);
            showModal("Contactar Mentor", `Simulación: Redirigiendo a un chat con ${mentor.name}.`);
        }
    };


    /* ========================================= */
    /* 7. MANEJADORES DE AUTENTICACIÓN           */
    /* ========================================= */
    
    const handleGoogleAuth = () => {
        showModal("Iniciar Sesión", "Simulación: Redirigiendo a Google Auth. ¡Sesión iniciada!");
        isAuthenticated = true; 
        userName = "Google User"; 
        updateAuthState();
    };

    /** Manejador para crear un perfil (Muestra y procesa el formulario modal) */
    const handleCreateProfile = () => {
        const { modalElement, closeModal } = showModal("Crear Perfil", "", true); 
        
        const registerForm = modalElement.querySelector('#registerForm');

        registerForm.addEventListener('submit', function (e) {
            e.preventDefault();
            
            // Recoger datos (Nombre, Email, etc.)
            const firstName = registerForm.querySelector('#regName').value.trim();
            const email = registerForm.querySelector('#regEmail').value.trim();
            const age = registerForm.querySelector('#regAge').value.trim();
            const birthYear = registerForm.querySelector('#regYear').value.trim();
            
            if (firstName && email && age && birthYear) {
                // Simular registro exitoso
                showModal("Registro Exitoso", `¡Bienvenido ${firstName}! Tu perfil ha sido creado. Ahora estás logueado y listo para comenzar.`);
                
                // Iniciar sesión y actualizar estado
                isAuthenticated = true; 
                userName = firstName; 
                closeModal(); 
                updateAuthState(); 
            } else {
                showModal("Error de Registro", "Por favor, completa todos los campos obligatorios (*).");
            }
        });
    };
    
    const handleSignOut = () => {
        showModal("Cerrar Sesión", "Has cerrado tu sesión.");
        isAuthenticated = false; 
        userName = 'Invitado';
        updateAuthState();
    };


    /* ========================================= */
    /* 8. GESTIÓN DEL ESTADO DE LA INTERFAZ (UI) */
    /* ========================================= */

    /** Función principal para actualizar la interfaz según el estado de autenticación */
    function updateAuthState() {
        if (!DOM.authContainer || !DOM.authMessage || !DOM.welcomeScreen || !DOM.appContent) return;

        // 1. CONTROL DE VISIBILIDAD DE PÁGINA
        if (isAuthenticated) {
            DOM.welcomeScreen.style.display = 'none';
            DOM.appContent.style.display = 'block'; 
        } else {
            DOM.welcomeScreen.style.display = 'flex'; 
            DOM.appContent.style.display = 'none';
        }

        // 2. INYECTAR BOTONES DE CABECERA
        if (isAuthenticated) {
            DOM.authContainer.innerHTML = `
                <span class="auth-greeting">¡Bienvenido/a, ${userName}!</span>
                <button id="btn-sign-out" class="btn btn-secondary">Cerrar Sesión</button>
            `;
            DOM.authMessage.textContent = `Tu perfil de ${userName} está activo. ¡Encuentra a tu mentor!`;
        } else {
            DOM.authContainer.innerHTML = `
                <button id="btn-create-profile" class="btn btn-secondary ghost">
                    <i class="material-icons">person_add</i> Crear perfil
                </button>
                <button id="btn-google" class="btn btn-primary">
                    <i class="material-icons">login</i> Iniciar con Google
                </button>
            `;
            DOM.authMessage.textContent = 'Inicia sesión para interactuar.';
        }
        
        // 3. RE-ADJUNTAR LISTENERS de Autenticación
        const newBtnSignOut = document.getElementById('btn-sign-out');
        const newBtnGoogle = document.getElementById('btn-google');
        const newBtnCreateProfile = document.getElementById('btn-create-profile');

        if (newBtnSignOut) {
            newBtnSignOut.addEventListener('click', handleSignOut);
        }
        if (newBtnGoogle) {
            newBtnGoogle.addEventListener('click', handleGoogleAuth);
        }
        if (newBtnCreateProfile) {
            newBtnCreateProfile.addEventListener('click', handleCreateProfile);
        }

        // 4. ACTUALIZAR ESTADO DE LA APLICACIÓN
        renderMentors(mockMentors); 
        
        // Desactivar formularios si no está logueado
        if (DOM.btnRequest) DOM.btnRequest.disabled = !isAuthenticated;
        if (DOM.btnSubmitRating) DOM.btnSubmitRating.disabled = !isAuthenticated;

        if (isAuthenticated) {
            filterAndSearch();
        }
    }


    /* ========================================= */
    /* 9. ASIGNACIÓN INICIAL DE EVENTOS          */
    /* ========================================= */
    
    function attachEventListeners() {
        // Eventos de Filtros y Búsqueda
        DOM.searchInput?.addEventListener('input', filterAndSearch);
        DOM.filterSelect?.addEventListener('change', filterAndSearch);

        // Eventos de Solicitud y Valoración (Formularios)
        DOM.btnRequest?.addEventListener('click', handleRequestMentorship);
        DOM.btnSubmitRating?.addEventListener('click', handleSubmitRating);

        // Evento de Contacto (Delegación en la lista de mentores)
        DOM.mentorsList?.addEventListener('click', handleContactMentor);
    }


    /* ========================================= */
    /* 10. FUNCIÓN DE ARRANQUE                   */
    /* ========================================= */
    
    function initializeApp() {
        populateSelects(); 
        initRatingSystem(); 
        attachEventListeners(); 
        updateAuthState(); // Inicia el flujo de autenticación/interfaz
    }

    initializeApp();
});
document.getElementById("btn-request").addEventListener("click", () => {
  const mentor = selectMentor.value;
  const fecha = sessionDate.value;

  if (!mentor || !fecha) {
    alert("Selecciona mentor y fecha");
    return;
  }

  abrirGoogleCalendar(fecha, mentor, "Asesoría académica");
});
const solicitud = {
  estudiante: usuarioActivo.email,
  mentor: selectMentor.value,
  fecha: sessionDate.value,
  estado: "pendiente"
};
function registrarMentor() {
const mentor = {
nombre: mentorName.value,
email: mentorEmail.value,
area: mentorArea.value
};


localStorage.setItem('mentorActivo', JSON.stringify(mentor));
alert('Registro de mentor exitoso');
mostrarPanelMentor();
}
function mostrarPanelMentor() {
const mentor = JSON.parse(localStorage.getItem('mentorActivo'));
if (!mentor) return;


mentorRegister.style.display = 'none';
mentorPanel.style.display = 'block';


cargarSolicitudesMentor(mentor.email);
}
/* ========================================= */
/* FIX DEFINITIVO BOTÓN CREAR PERFIL         */
/* ========================================= */

document.body.addEventListener('click', (e) => {
  const btn = e.target.closest('#btn-create-profile');
  if (!btn) return;

  const result = showModal("Crear Perfil", "", true);
  if (!result) return;

  const { modalElement, closeModal } = result;
  const registerForm = modalElement.querySelector('#registerForm');

  if (!registerForm) return;

  registerForm.addEventListener('submit', (ev) => {
    ev.preventDefault();

    const firstName = registerForm.querySelector('#regName').value.trim();
    const email = registerForm.querySelector('#regEmail').value.trim();
    const age = registerForm.querySelector('#regAge').value.trim();
    const birthYear = registerForm.querySelector('#regYear').value.trim();

    if (!firstName || !email || !age || !birthYear) {
      showModal("Error", "Completa todos los campos obligatorios");
      return;
    }

    // 🔒 respetando tu flujo actual
    isAuthenticated = true;
    userName = firstName;
    usuarioActivo = { email };

    closeModal();
    updateAuthState();
  });
});
// Mostrar panel del mentor luego del registro
document.getElementById('btnMentorRegister').addEventListener('click', () => {
  const name = mentorName.value.trim();
  const email = mentorEmail.value.trim();
  const area = mentorArea.value.trim();

  if (!name || !email || !area) return;

  const mentorPanel = document.getElementById('mentorPanel');
  const mentorRequests = document.getElementById('mentorRequests');

  // Simulación de solicitudes
  mentorRequests.innerHTML = `
    <li>Juan Pérez - Matemática I</li>
    <li>Ana Torres - Programación Básica</li>
  `;

  mentorPanel.style.display = 'block';
});

// Cerrar sesión de mentor
document.getElementById('btnMentorLogout').addEventListener('click', () => {
  document.getElementById('mentorPanel').style.display = 'none';
  document.getElementById('mentorRequests').innerHTML = '';
});
/* =============================== */
/* ACCESO Y PANEL DEL MENTOR       */
/* =============================== */

const btnMentorAccess = document.getElementById('btnMentorAccess');
const mentorPanel = document.getElementById('mentorPanel');
const mentorRequests = document.getElementById('mentorRequests');

btnMentorAccess?.addEventListener('click', () => {
  const tpl = document.getElementById('mentorModalTpl');
  document.body.append(tpl.content.cloneNode(true));

  document.getElementById('btnMentorLogin').onclick = () => {
    const name = mentorName.value.trim();
    const email = mentorEmail.value.trim();
    const area = mentorArea.value.trim();

    if (!name || !email || !area) return;

    localStorage.setItem('mentorActivo', JSON.stringify({ name, email, area }));
    document.querySelector('.modal-backdrop').remove();
    mostrarPanelMentor();
  };

  document.getElementById('closeMentorModal').onclick = () =>
    document.querySelector('.modal-backdrop').remove();
});

function mostrarPanelMentor() {
  mentorPanel.style.display = 'block';
  cargarSolicitudesMentor();
}

function cargarSolicitudesMentor() {
  mentorRequests.innerHTML = '';

  // solicitudes simuladas
  const solicitudes = [
    { estudiante: 'Juan Pérez', curso: 'Matemática I' },
    { estudiante: 'Ana Torres', curso: 'Programación Básica' }
  ];

  solicitudes.forEach(s => {
    const li = document.createElement('li');
    li.textContent = `${s.estudiante} - ${s.curso}`;
    mentorRequests.appendChild(li);
  });
}

document.getElementById('btnMentorLogout')?.addEventListener('click', () => {
  mentorPanel.style.display = 'none';
  localStorage.removeItem('mentorActivo');
});

/* Auto-login mentor */
if (localStorage.getItem('mentorActivo')) {
  mostrarPanelMentor();
}
