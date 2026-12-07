let currentTab = 'inicio';
let allClubes = [];
let allProfesores = [];
let allSocios = [];
let selectedCategory = 'Todos';
let selectedCalifCategory = 'Todos';
let userRole = 'admin';
let loginMode = 'admin';
let profesorActual = null;
let alumnoActual = null;
let asistenciaBorrador = {};
let mostrarHuerfanosPendientes = false;
let menuAbiertoClubId = null;
let pasoClubActual = 1;

const fondosLogin = [
    'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1400&q=80',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=80',
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1400&q=80',
    'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1400&q=80'
];
let indiceFondoLogin = 0;

function renderIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

function iniciarSlideshowLogin() {
    const bg = document.getElementById('login-bg-slideshow');
    if (!bg) return;
    bg.style.backgroundImage = `url('${fondosLogin[0]}')`;
    setInterval(() => {
        indiceFondoLogin = (indiceFondoLogin + 1) % fondosLogin.length;
        bg.style.backgroundImage = `url('${fondosLogin[indiceFondoLogin]}')`;
    }, 5000);
}

function normalizarListaRespuesta(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.data)) return data.data;
    return [];
}

function normalizarCategoria(cat) {
    return (cat || 'General').replace('Académica', 'Académico').trim();
}

function obtenerUsuarioProfesor(profesor) {
    if (profesor && profesor.usuario && String(profesor.usuario).trim()) {
        return String(profesor.usuario).trim();
    }
    const baseEmail = ((profesor && profesor.email) || '').split('@')[0].trim().toLowerCase();
    const primerNombre = ((profesor && profesor.nombre) || 'docente')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .trim()
        .split(/\s+/)[0] || 'docente';

    return baseEmail || `prof.${primerNombre}`;
}

function seleccionarModoLogin(modo) {
    loginMode = modo;
    const tabAdmin = document.getElementById('login-tab-admin');
    const tabProf = document.getElementById('login-tab-profesor');
    const userLabel = document.getElementById('login-user-label');
    const userInput = document.getElementById('username');
    const submitBtn = document.getElementById('login-submit-btn');
    const errorEl = document.getElementById('login-error');

    if (errorEl) errorEl.innerText = '';

    if (modo === 'profesor') {
        if (tabProf) tabProf.className = 'py-2.5 px-3 rounded-xl text-[13px] font-bold bg-indigo-600 text-white shadow-md transition-all flex items-center justify-center gap-1.5';
        if (tabAdmin) tabAdmin.className = 'py-2.5 px-3 rounded-xl text-[13px] font-bold text-[var(--text-secondary)] hover:text-white transition-all flex items-center justify-center gap-1.5';
        if (userLabel) userLabel.innerText = 'Usuario o Correo del Profesor';
        if (userInput) userInput.placeholder = 'Ingresa tu usuario o correo';
        if (submitBtn) submitBtn.innerHTML = `<i data-lucide="log-in" class="w-4 h-4"></i><span>Ingresar como Profesor</span>`;
    } else {
        if (tabAdmin) tabAdmin.className = 'py-2.5 px-3 rounded-xl text-[13px] font-bold bg-indigo-600 text-white shadow-md transition-all flex items-center justify-center gap-1.5';
        if (tabProf) tabProf.className = 'py-2.5 px-3 rounded-xl text-[13px] font-bold text-[var(--text-secondary)] hover:text-white transition-all flex items-center justify-center gap-1.5';
        if (userLabel) userLabel.innerText = 'Usuario Administrador';
        if (userInput) userInput.placeholder = 'Ingresa tu usuario';
        if (submitBtn) submitBtn.innerHTML = `<i data-lucide="log-in" class="w-4 h-4"></i><span>Ingresar como Administrador</span>`;
    }
    renderIcons();
}

// === MODAL CAMBIO DE CONTRASEÑA PARA PROFESOR ===
function abrirModalClaveProfesor() {
    if (userRole !== 'profesor' || !profesorActual) return;
    const nombreEl = document.getElementById('clave-prof-nombre');
    if (nombreEl) nombreEl.innerText = `Prof. ${profesorActual.nombre || ''}`;
    const actualEl = document.getElementById('clave-actual-prof');
    const nuevaEl = document.getElementById('clave-nueva-prof');
    const confEl = document.getElementById('clave-confirmar-prof');
    const msgEl = document.getElementById('clave-prof-mensaje');
    if (actualEl) actualEl.value = '';
    if (nuevaEl) nuevaEl.value = '';
    if (confEl) confEl.value = '';
    if (msgEl) {
        msgEl.innerText = '';
        msgEl.className = 'text-[13px] font-semibold min-h-[1.25rem]';
    }
    const modal = document.getElementById('cambiar-clave-profesor-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
    renderIcons();
}

function cerrarModalClaveProfesor() {
    const modal = document.getElementById('cambiar-clave-profesor-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function guardarNuevaClaveProfesor(e) {
    e.preventDefault();
    if (!profesorActual) return;

    const actualInput = document.getElementById('clave-actual-prof').value;
    const nuevaInput = document.getElementById('clave-nueva-prof').value.trim();
    const confirmarInput = document.getElementById('clave-confirmar-prof').value.trim();
    const msgEl = document.getElementById('clave-prof-mensaje');

    const claveRegistrada = profesorActual.password ? String(profesorActual.password) : 'docente123';
    if (actualInput !== claveRegistrada) {
        if (msgEl) {
            msgEl.className = 'text-rose-400 text-[13px] font-semibold min-h-[1.25rem]';
            msgEl.innerText = 'La contraseña actual no coincide.';
        }
        return;
    }

    if (nuevaInput.length < 4 || nuevaInput !== confirmarInput) {
        if (msgEl) {
            msgEl.className = 'text-rose-400 text-[13px] font-semibold min-h-[1.25rem]';
            msgEl.innerText = 'Verifica que la nueva contraseña tenga al menos 4 caracteres y coincida.';
        }
        return;
    }

    try {
        const res = await fetch(`/api/profesores/${profesorActual.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...profesorActual,
                password: nuevaInput
            })
        });

        if (!res.ok) {
            if (msgEl) {
                msgEl.className = 'text-rose-400 text-[13px] font-semibold min-h-[1.25rem]';
                msgEl.innerText = 'No se pudo actualizar la contraseña.';
            }
            return;
        }

        profesorActual.password = nuevaInput;
        await fetchProfesores();
        if (msgEl) {
            msgEl.className = 'text-emerald-400 text-[13px] font-semibold min-h-[1.25rem]';
            msgEl.innerText = 'Contraseña actualizada correctamente.';
        }
        setTimeout(() => cerrarModalClaveProfesor(), 800);
    } catch (err) {
        if (msgEl) {
            msgEl.className = 'text-rose-400 text-[13px] font-semibold min-h-[1.25rem]';
            msgEl.innerText = 'Error de conexión al guardar.';
        }
    }
}

async function obtenerSiguienteMatricula() {
    try {
        const res = await fetch('/api/socios/siguiente-matricula');
        if (res.ok) {
            const data = await res.json();
            if (data.matricula) return data.matricula;
        }
    } catch (err) {
        console.error("Error al consultar siguiente matrícula:", err);
    }
    return `${new Date().getFullYear()}-0001`;
}

document.addEventListener('DOMContentLoaded', () => {
    renderIcons();
    iniciarSlideshowLogin();
    actualizarVistaPago();

    document.addEventListener('click', (e) => {
        if (menuAbiertoClubId && !e.target.closest('[data-club-menu-wrapper]')) {
            menuAbiertoClubId = null;
            renderClubes();
        }
    });

    const inputFechaLista = document.getElementById('lista-fecha');
    if (inputFechaLista) {
        inputFechaLista.value = new Date().toISOString().split('T')[0];
    }

    const selectAsignarProf = document.getElementById('asignar-profesor-select');
    if (selectAsignarProf) {
        selectAsignarProf.addEventListener('mousedown', () => actualizarSelectoresDeProfesores());
        selectAsignarProf.addEventListener('focus', () => actualizarSelectoresDeProfesores());
    }

    const selectAsignarClub = document.getElementById('asignar-club-select');
    if (selectAsignarClub) {
        selectAsignarClub.addEventListener('mousedown', () => actualizarSelectoresDeClubes());
        selectAsignarClub.addEventListener('focus', () => actualizarSelectoresDeClubes());
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('username').value.trim();
            const passwordInput = document.getElementById('password').value;
            const errorEl = document.getElementById('login-error');
            if (errorEl) errorEl.innerText = '';

            if (!passwordInput) {
                if (errorEl) errorEl.innerText = 'Ingresa tu contraseña.';
                return;
            }

            if (loginMode === 'profesor') {
                try {
                    const res = await fetch('/api/profesores');
                    allProfesores = normalizarListaRespuesta(await res.json());

                    const userNorm = usernameInput.toLowerCase();
                    const profEncontrado = allProfesores.find(p => {
                        const usuarioAsignado = obtenerUsuarioProfesor(p).toLowerCase();
                        const coincideUser = usuarioAsignado === userNorm ||
                            (p.email && p.email.trim().toLowerCase() === userNorm);
                        const claveBD = p.password ? String(p.password) : 'docente123';
                        return coincideUser && claveBD === passwordInput;
                    });

                    if (!profEncontrado) {
                        if (errorEl) errorEl.innerText = 'Usuario o contraseña de profesor incorrectos.';
                        return;
                    }

                    userRole = 'profesor';
                    profesorActual = profEncontrado;
                    alumnoActual = null;
                    document.getElementById('login-screen').classList.add('hidden');
                    document.getElementById('dashboard-screen').classList.remove('hidden');
                    configurarInterfazPorRol();
                    await loadAllData();
                } catch (err) {
                    if (errorEl) errorEl.innerText = 'Error al validar acceso del profesor.';
                }
                return;
            }

            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: usernameInput, password: passwordInput })
                });
                const data = await res.json();

                if (data.success) {
                    userRole = 'admin';
                    profesorActual = null;
                    alumnoActual = null;
                    document.getElementById('login-screen').classList.add('hidden');
                    document.getElementById('dashboard-screen').classList.remove('hidden');
                    configurarInterfazPorRol();
                    await loadAllData();
                } else {
                    if (errorEl) errorEl.innerText = data.message || 'Usuario o contraseña incorrectos.';
                }
            } catch (err) {
                if (errorEl) errorEl.innerText = 'Error al conectar con el servidor.';
            }
        });
    }
});

function obtenerClubesVisiblesPorRol() {
    if (userRole === 'profesor' && profesorActual) {
        return allClubes.filter(c =>
            String(c.profesor_id) === String(profesorActual.id) ||
            (c.profesor_nombre && c.profesor_nombre.trim().toLowerCase() === (profesorActual.nombre || '').trim().toLowerCase())
        );
    }
    return allClubes;
}

function obtenerSociosVisiblesPorRol() {
    if (userRole === 'profesor' && profesorActual) {
        const misClubes = obtenerClubesVisiblesPorRol();
        return allSocios.filter(s => {
            if (esAlumnoHuerfanoPendiente(s)) return false;
            const clubDeAlumno = obtenerClubDeAlumno(s);
            if (clubDeAlumno) {
                return misClubes.some(mc => String(mc.id) === String(clubDeAlumno.id));
            }
            const profAlumno = (s.profesor_nombre || '').trim().toLowerCase();
            return profAlumno && profAlumno === (profesorActual.nombre || '').trim().toLowerCase();
        });
    }
    return allSocios;
}

function entrarComoUsuario() {
    document.getElementById('preregistro-form').reset();
    const modal = document.getElementById('preregistro-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function cerrarPreRegistro() {
    const modal = document.getElementById('preregistro-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function buscarRegistroAlumnoExistente(email, nombre) {
    const emailNorm = (email || '').trim().toLowerCase();
    const nombreNorm = (nombre || '').trim().toLowerCase();

    if (emailNorm) {
        const porCorreo = allSocios.find(s => (s.email || '').trim().toLowerCase() === emailNorm);
        if (porCorreo) return porCorreo;
    }
    if (nombreNorm) {
        return allSocios.find(s => (s.nombre || '').trim().toLowerCase() === nombreNorm) || null;
    }
    return null;
}

async function procesarPreRegistro(e) {
    e.preventDefault();

    const nombre = document.getElementById('pre-nombre').value.trim();
    const carrera = document.getElementById('pre-carrera').value.trim();
    const email = document.getElementById('pre-email').value.trim();
    const telefono = document.getElementById('pre-telefono').value.trim();

    if (allSocios.length === 0) {
        try {
            const resLista = await fetch('/api/socios');
            allSocios = normalizarListaRespuesta(await resLista.json());
        } catch (_) {}
    }

    const existente = buscarRegistroAlumnoExistente(email, nombre);
    const matriculaPrevia = (existente && existente.matricula && existente.matricula !== 'Pendiente de inscripción')
        ? existente.matricula
        : '';

    alumnoActual = {
        id: existente ? existente.id : null,
        nombre,
        matricula: matriculaPrevia,
        carrera,
        email,
        telefono
    };

    try {
        if (existente && existente.id) {
            await fetch(`/api/socios/${existente.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...existente,
                    nombre,
                    carrera,
                    email,
                    telefono
                })
            });
        } else {
            const res = await fetch('/api/socios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre,
                    matricula: 'Pendiente de inscripción',
                    carrera,
                    email,
                    telefono,
                    club_nombre: 'Pre-registrado (Sin club aún)',
                    grupo: 'Sin grupo',
                    estatus: 'Pre-registrado',
                    sesiones_predefinidas: 16,
                    sesiones_asistidas: 0,
                    asistencia_porcentaje: 0,
                    historial_asistencias: {},
                    avance_formativo: 'En progreso - Avance constante',
                    evidencia_aula: '',
                    actividades_entregadas: 'Pendiente',
                    calificacion_actividades: 0,
                    tipo_actividad: '',
                    nombre_proyecto: '',
                    calificacion_proyecto: 0,
                    calificacion_final: 0,
                    estatus_evaluacion: 'En Curso',
                    observaciones: 'Pre-registro en línea completado'
                })
            });
            const data = await res.json();
            if (data.success && data.id) {
                alumnoActual.id = data.id;
            }
        }
    } catch (err) {
        console.error("Error al guardar pre-registro en Firestore:", err);
    }

    userRole = 'usuario';
    profesorActual = null;
    cerrarPreRegistro();
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');
    configurarInterfazPorRol();
    await Promise.all([fetchAlumnos(), fetchClubes(), fetchProfesores()]);
}

function configurarInterfazPorRol() {
    const navInicio = document.getElementById('nav-inicio');
    const navClubesLabel = document.getElementById('nav-clubes-label');
    const navGrupos = document.getElementById('nav-grupos');
    const navGruposLabel = document.getElementById('nav-grupos-label');
    const navCalificaciones = document.getElementById('nav-calificaciones');
    const navProfesores = document.getElementById('nav-profesores');
    const navAlumnos = document.getElementById('nav-alumnos');
    const navMiInscripcion = document.getElementById('nav-mi-inscripcion');
    const addBtn = document.getElementById('add-btn');
    const roleBadge = document.getElementById('role-badge');
    const profBanner = document.getElementById('profesor-resumen-banner');
    const btnCambiarClaveProf = document.getElementById('btn-cambiar-clave-profesor');

    if (userRole === 'usuario') {
        if (navInicio) navInicio.classList.add('hidden');
        if (navClubesLabel) navClubesLabel.innerText = 'Clubes Estudiantiles';
        if (navGrupos) navGrupos.classList.add('hidden');
        if (navCalificaciones) navCalificaciones.classList.add('hidden');
        if (navProfesores) navProfesores.classList.add('hidden');
        if (navAlumnos) navAlumnos.classList.add('hidden');
        if (navMiInscripcion) navMiInscripcion.classList.remove('hidden');
        if (addBtn) addBtn.classList.add('hidden');
        if (profBanner) profBanner.classList.add('hidden');
        if (btnCambiarClaveProf) {
            btnCambiarClaveProf.classList.add('hidden');
            btnCambiarClaveProf.classList.remove('flex');
        }
        if (roleBadge) roleBadge.innerText = alumnoActual && alumnoActual.matricula ? `ALUMNO: ${alumnoActual.matricula}` : 'PORTAL ALUMNO';

        switchTab('clubes');
        document.getElementById('section-subtitle').innerText = alumnoActual
            ? `Bienvenido(a), ${alumnoActual.nombre} (${alumnoActual.carrera}) — Elige un club para inscribirte`
            : 'Explora los talleres disponibles para inscribirte';
    } else if (userRole === 'profesor') {
        if (navInicio) navInicio.classList.add('hidden');
        if (navClubesLabel) navClubesLabel.innerText = 'Mis Clubes Asignados';
        if (navGrupos) navGrupos.classList.remove('hidden');
        if (navGruposLabel) navGruposLabel.innerText = 'Pase de Lista';
        if (navCalificaciones) navCalificaciones.classList.remove('hidden');
        if (navProfesores) navProfesores.classList.add('hidden');
        if (navAlumnos) navAlumnos.classList.add('hidden');
        if (navMiInscripcion) navMiInscripcion.classList.add('hidden');
        if (addBtn) addBtn.classList.add('hidden');
        if (profBanner) profBanner.classList.remove('hidden');
        if (btnCambiarClaveProf) {
            btnCambiarClaveProf.classList.remove('hidden');
            btnCambiarClaveProf.classList.add('flex');
        }
        if (roleBadge) roleBadge.innerText = `PROF. ${(profesorActual?.nombre || 'DOCENTE').toUpperCase()}`;

        const bannerTit = document.getElementById('profesor-banner-titulo');
        const bannerSub = document.getElementById('profesor-banner-subtitulo');
        if (bannerTit) bannerTit.innerText = `Bienvenido(a), Prof. ${profesorActual?.nombre || ''}`;
        if (bannerSub) bannerSub.innerText = `Especialidad: ${profesorActual?.especialidad || 'Docente de Taller'} • Acceso exclusivo a tus clubes, asistencia y calificaciones.`;

        switchTab('clubes');
    } else {
        if (navInicio) navInicio.classList.remove('hidden');
        if (navClubesLabel) navClubesLabel.innerText = 'Clubes Estudiantiles';
        if (navGrupos) navGrupos.classList.remove('hidden');
        if (navGruposLabel) navGruposLabel.innerText = 'Grupos';
        if (navCalificaciones) navCalificaciones.classList.remove('hidden');
        if (navProfesores) navProfesores.classList.remove('hidden');
        if (navAlumnos) navAlumnos.classList.remove('hidden');
        if (navMiInscripcion) navMiInscripcion.classList.add('hidden');
        if (profBanner) profBanner.classList.add('hidden');
        if (btnCambiarClaveProf) {
            btnCambiarClaveProf.classList.add('hidden');
            btnCambiarClaveProf.classList.remove('flex');
        }
        if (roleBadge) roleBadge.innerText = 'PANEL ADMIN';

        switchTab('inicio');
    }
    renderIcons();
}

async function loadAllData() {
    await Promise.all([
        fetchProfesores(),
        fetchAlumnos(),
        fetchClubes()
    ]);
    actualizarSelectoresDeProfesores();
    actualizarSelectoresDeClubes();
    renderDashboardInicio();
}

function esAlumnoHuerfanoPendiente(alumno) {
    const sinMatricula = !alumno.matricula || alumno.matricula === 'Pendiente de inscripción';
    const sinClub = !alumno.club_nombre ||
        alumno.club_nombre.includes('Sin club') ||
        alumno.club_nombre === 'Sin Club Asignado' ||
        alumno.club_nombre === 'Sin Club';
    return alumno.estatus === 'Pre-registrado' || (sinMatricula && sinClub);
}

function contarInscritosDeClub(club) {
    return allSocios.filter(alumno => {
        if (esAlumnoHuerfanoPendiente(alumno)) return false;
        const clubAlumno = (alumno.club_nombre || '').trim().toLowerCase();
        const nombreClubActual = (club.nombre || '').trim().toLowerCase();
        return String(alumno.club_id) === String(club.id) || (nombreClubActual && clubAlumno === nombreClubActual);
    }).length;
}

function renderDashboardInicio() {
    if (userRole !== 'admin') return;

    const totalClubes = allClubes.length;
    const alumnosActivos = allSocios.filter(a => !esAlumnoHuerfanoPendiente(a));
    const totalInscritos = alumnosActivos.length;

    let capacidadTotal = 0;
    let ocupadosTotal = 0;
    let clubesSinProfe = 0;

    allClubes.forEach(c => {
        const limite = Number(c.cupo_limite) || 30;
        const ocupados = contarInscritosDeClub(c);
        capacidadTotal += limite;
        ocupadosTotal += ocupados;
        if (!c.profesor_nombre || c.profesor_nombre === 'Sin asignar') {
            clubesSinProfe++;
        }
    });

    const cuposDisponibles = Math.max(0, capacidadTotal - ocupadosTotal);

    const elClubes = document.getElementById('dash-clubes-activos');
    const elInscritos = document.getElementById('dash-alumnos-inscritos');
    const elCupos = document.getElementById('dash-cupos-disponibles');
    const elCuposDetalle = document.getElementById('dash-cupos-detalle');

    if (elClubes) elClubes.innerText = String(totalClubes);
    if (elInscritos) elInscritos.innerText = String(totalInscritos);
    if (elCupos) elCupos.innerText = String(cuposDisponibles);
    if (elCuposDetalle) elCuposDetalle.innerText = `${ocupadosTotal} ocupados de ${capacidadTotal} totales`;

    const alumnosBajaAsist = alumnosActivos.filter(a => {
        const stats = calcularEstadoAsistenciaAlumno(a);
        return stats.porcentajeCiclo < 80;
    });

    const alumnosPendientesEval = alumnosActivos.filter(a => {
        const califAct = Number(a.calificacion_actividades) || 0;
        const califProy = Number(a.calificacion_proyecto) || 0;
        const califFinal = Number(a.calificacion_final ?? califProy) || 0;
        return califAct === 0 && califProy === 0 && califFinal === 0;
    });

    const alertasCont = document.getElementById('dashboard-alertas-lista');
    if (!alertasCont) return;

    alertasCont.innerHTML = `
        <div class="bg-[var(--bg-input)] border ${alumnosBajaAsist.length > 0 ? 'border-amber-500/35' : 'border-[var(--border-subtle)]'} rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[13px] font-bold uppercase text-amber-300 flex items-center gap-1.5">
                        <i data-lucide="user-x" class="w-4 h-4"></i>
                        <span>Asistencia &lt; 80%</span>
                    </span>
                    <span class="badge-warning text-[13px] font-extrabold px-2.5 py-0.5 rounded-full">${alumnosBajaAsist.length}</span>
                </div>
                <p class="text-[13px] text-[var(--text-secondary)]">
                    ${alumnosBajaAsist.length > 0
                        ? `${alumnosBajaAsist.length} alumno(s) aún no alcanzan el 80% de sesiones para acreditar.`
                        : 'Todos los alumnos activos cumplen con ≥ 80% de asistencia.'}
                </p>
            </div>
            <button type="button" onclick="switchTab('grupos')" class="w-full py-2 px-3 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-slate-700 border border-[var(--border-strong)] text-[13px] font-bold text-white transition-all flex items-center justify-center gap-1.5">
                <span>Ver Grupos</span>
                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
        </div>

        <div class="bg-[var(--bg-input)] border ${clubesSinProfe > 0 ? 'border-rose-500/35' : 'border-[var(--border-subtle)]'} rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[13px] font-bold uppercase text-rose-300 flex items-center gap-1.5">
                        <i data-lucide="user-minus" class="w-4 h-4"></i>
                        <span>Clubes sin Profesor</span>
                    </span>
                    <span class="${clubesSinProfe > 0 ? 'badge-danger' : 'badge-success'} text-[13px] font-extrabold px-2.5 py-0.5 rounded-full">${clubesSinProfe}</span>
                </div>
                <p class="text-[13px] text-[var(--text-secondary)]">
                    ${clubesSinProfe > 0
                        ? `${clubesSinProfe} club(es) no tienen docente asignado todavía.`
                        : 'Todos los clubes cuentan con un profesor asignado.'}
                </p>
            </div>
            <button type="button" onclick="switchTab('profesores')" class="w-full py-2 px-3 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-slate-700 border border-[var(--border-strong)] text-[13px] font-bold text-white transition-all flex items-center justify-center gap-1.5">
                <span>Ir a Profesores</span>
                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
        </div>

        <div class="bg-[var(--bg-input)] border ${alumnosPendientesEval.length > 0 ? 'border-[var(--color-accent-border)]' : 'border-[var(--border-subtle)]'} rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[13px] font-bold uppercase text-indigo-300 flex items-center gap-1.5">
                        <i data-lucide="clipboard-edit" class="w-4 h-4"></i>
                        <span>Pendientes de Evaluar</span>
                    </span>
                    <span class="badge-accent text-[13px] font-extrabold px-2.5 py-0.5 rounded-full">${alumnosPendientesEval.length}</span>
                </div>
                <p class="text-[13px] text-[var(--text-secondary)]">
                    ${alumnosPendientesEval.length > 0
                        ? `${alumnosPendientesEval.length} alumno(s) sin calificación formativa o sumativa registrada.`
                        : 'Todos los alumnos inscritos tienen evaluación registrada.'}
                </p>
            </div>
            <button type="button" onclick="switchTab('calificaciones')" class="w-full py-2 px-3 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-slate-700 border border-[var(--border-strong)] text-[13px] font-bold text-white transition-all flex items-center justify-center gap-1.5">
                <span>Ir a Calificaciones</span>
                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
        </div>
    `;
    renderIcons();
}

async function switchTab(tab) {
    currentTab = tab;
    menuAbiertoClubId = null;
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    const targetSection = document.getElementById(`tab-${tab}`);
    if (targetSection) targetSection.classList.remove('hidden');

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('bg-indigo-600', 'text-white', 'shadow-lg', 'shadow-indigo-500/25');
        btn.classList.add('text-[var(--text-muted)]');
    });
    const activeNav = document.getElementById(`nav-${tab}`);
    if (activeNav) {
        activeNav.classList.add('bg-indigo-600', 'text-white', 'shadow-lg', 'shadow-indigo-500/25');
        activeNav.classList.remove('text-[var(--text-muted)]');
    }

    const titleMap = {
        inicio: {
            icon: 'layout-dashboard',
            title: 'Panel de Inicio',
            sub: 'Resumen operativo de clubes, matrícula y alertas pendientes',
            btn: null
        },
        clubes: {
            icon: 'trophy',
            title: userRole === 'profesor' ? 'Mis Clubes Asignados' : 'Clubes Estudiantiles',
            sub: userRole === 'usuario'
                ? (alumnoActual ? `Bienvenido(a), ${alumnoActual.nombre} (${alumnoActual.carrera}) — Selecciona un club para inscribirte` : 'Explora los talleres disponibles por ciclo y grupo')
                : (userRole === 'profesor'
                    ? `Clubes y grupos bajo la dirección de Prof. ${profesorActual?.nombre || ''}`
                    : 'Gestiona los talleres, profesores asignados, grupos, sesiones predefinidas y cupos'),
            btn: userRole === 'admin' ? 'Nuevo Club' : null
        },
        grupos: {
            icon: userRole === 'profesor' ? 'clipboard-check' : 'users',
            title: userRole === 'profesor' ? 'Pase de Lista de mis Clubes' : 'Grupos de Alumnos',
            sub: userRole === 'profesor'
                ? 'Control de asistencia y rúbrica de los alumnos inscritos en tus clubes asignados'
                : 'Consulta los grupos formados por club, su docente asignado, asistencia y avance de alumnos',
            btn: null
        },
        calificaciones: {
            icon: 'bar-chart-3',
            title: userRole === 'profesor' ? 'Calificaciones de mis Alumnos' : 'Calificaciones y Evidencias',
            sub: userRole === 'profesor'
                ? 'Evaluación formativa en aula (60%) y calificación sumativa de cierre (40%) de tus alumnos'
                : 'Evaluación formativa en aula (60%) y calificación sumativa de cierre (40%) por categoría y grupo',
            btn: null
        },
        profesores: {
            icon: 'briefcase',
            title: 'Profesores y Asignación',
            sub: 'Vincula docentes con clubes y grupos, y gestiona sus credenciales y currículum (CV)',
            btn: null
        },
        alumnos: {
            icon: 'users',
            title: 'Alumnos y Diplomas',
            sub: 'Registro con matrícula consecutiva y seguimiento de asistencia + calificación final',
            btn: null
        },
        'mi-inscripcion': {
            icon: 'file-check',
            title: 'Mi Inscripción y Diploma',
            sub: 'Comprobante oficial, avance de sesiones y descarga de Diploma',
            btn: null
        }
    };

    if (titleMap[tab]) {
        const titleContainer = document.getElementById('section-title');
        if (titleContainer) {
            titleContainer.innerHTML = `<i data-lucide="${titleMap[tab].icon}" class="w-6 h-6 text-indigo-400 shrink-0"></i><span>${titleMap[tab].title}</span>`;
        }
        document.getElementById('section-subtitle').innerText = titleMap[tab].sub;

        const addBtn = document.getElementById('add-btn');
        if (titleMap[tab].btn && userRole === 'admin') {
            addBtn.innerHTML = `<i data-lucide="plus" class="w-4 h-4"></i><span>${titleMap[tab].btn}</span>`;
            addBtn.classList.remove('hidden');
        } else {
            addBtn.classList.add('hidden');
        }
    }

    document.getElementById('global-search').value = '';
    renderIcons();

    if (tab === 'inicio') {
        await Promise.all([fetchClubes(), fetchAlumnos()]);
        renderDashboardInicio();
    } else if (tab === 'profesores') {
        await Promise.all([fetchProfesores(), fetchClubes()]);
        actualizarSelectoresDeProfesores();
        actualizarSelectoresDeClubes();
        renderProfesores();
    } else if (tab === 'grupos') {
        await Promise.all([fetchClubes(), fetchAlumnos()]);
        actualizarSelectoresDeClubes();
        renderTablaPaseLista();
    } else if (tab === 'calificaciones') {
        await Promise.all([fetchClubes(), fetchAlumnos()]);
        actualizarSelectoresDeClubes();
        renderSeccionesCalificaciones();
    } else if (tab === 'alumnos') {
        await Promise.all([fetchClubes(), fetchAlumnos()]);
        actualizarSelectoresDeClubes();
        renderAlumnos();
    } else if (tab === 'clubes') {
        await Promise.all([fetchAlumnos(), fetchClubes()]);
    } else {
        filterCurrentTab();
    }
}

function seleccionarPortadaClub(boton) {
    if (!boton) return;
    const url = boton.getAttribute('data-url');
    const etiqueta = boton.getAttribute('data-label') || 'Portada seleccionada';

    const inputImg = document.getElementById('club-imagen');
    if (inputImg) inputImg.value = url;

    const labelEl = document.getElementById('portada-seleccionada-label');
    if (labelEl) labelEl.innerText = etiqueta;

    document.querySelectorAll('.portada-btn').forEach(btn => {
        btn.classList.remove('ring-2', 'ring-indigo-500');
        btn.classList.add('opacity-70');
    });
    boton.classList.add('ring-2', 'ring-indigo-500');
    boton.classList.remove('opacity-70');
}

function sincronizarGaleriaPortadaPorUrl(urlActual) {
    const botones = Array.from(document.querySelectorAll('.portada-btn'));
    if (botones.length === 0) return;

    const coincidencia = botones.find(b => b.getAttribute('data-url') === urlActual);
    if (coincidencia) {
        seleccionarPortadaClub(coincidencia);
    } else {
        document.querySelectorAll('.portada-btn').forEach(btn => {
            btn.classList.remove('ring-2', 'ring-indigo-500');
            btn.classList.add('opacity-70');
        });
        const labelEl = document.getElementById('portada-seleccionada-label');
        if (labelEl) labelEl.innerText = 'Personalizada';
    }
}

function validarPasoClub(pasoOrigen) {
    if (pasoOrigen === 1) {
        const nombre = document.getElementById('club-nombre').value.trim();
        const grupo = document.getElementById('club-grupo').value.trim();
        const ciclo = document.getElementById('club-ciclo').value.trim();
        if (!nombre || !grupo || !ciclo) {
            alert("Completa el nombre del club, grupo y ciclo escolar para avanzar al Paso 2.");
            return false;
        }
    }
    if (pasoOrigen === 2) {
        const sesiones = Number(document.getElementById('club-sesiones').value) || 0;
        const cupo = Number(document.getElementById('club-cupo').value) || 0;
        const horario = document.getElementById('club-horario').value.trim();
        if (sesiones < 1 || cupo < 1 || !horario) {
            alert("Indica las sesiones predefinidas, el cupo máximo y el horario para avanzar al Paso 3.");
            return false;
        }
    }
    return true;
}

function irAPasoClub(pasoDestino) {
    if (pasoDestino > pasoClubActual) {
        for (let p = pasoClubActual; p < pasoDestino; p++) {
            if (!validarPasoClub(p)) return;
        }
    }

    pasoClubActual = pasoDestino;

    const s1 = document.getElementById('club-step-1');
    const s2 = document.getElementById('club-step-2');
    const s3 = document.getElementById('club-step-3');
    if (s1) s1.classList.toggle('hidden', pasoDestino !== 1);
    if (s2) s2.classList.toggle('hidden', pasoDestino !== 2);
    if (s3) s3.classList.toggle('hidden', pasoDestino !== 3);

    const activoCls = 'badge-accent py-2 px-3 rounded-xl transition-all';
    const inactivoCls = 'bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-secondary)] py-2 px-3 rounded-xl transition-all';

    const ind1 = document.getElementById('club-step-ind-1');
    const ind2 = document.getElementById('club-step-ind-2');
    const ind3 = document.getElementById('club-step-ind-3');
    if (ind1) ind1.className = pasoDestino === 1 ? activoCls : inactivoCls;
    if (ind2) ind2.className = pasoDestino === 2 ? activoCls : inactivoCls;
    if (ind3) ind3.className = pasoDestino === 3 ? activoCls : inactivoCls;

    const subtitulos = {
        1: 'Paso 1 de 3 — Datos generales, grupo y ciclo',
        2: 'Paso 2 de 3 — Duración, sesiones, horario, cupo y portada',
        3: 'Paso 3 de 3 — Docente asignado, fechas, descripción y requisitos'
    };
    const subEl = document.getElementById('club-step-subtitle');
    if (subEl) subEl.innerText = subtitulos[pasoDestino] || subtitulos[1];

    renderIcons();
}

async function fetchClubes() {
    try {
        const res = await fetch('/api/clubes');
        const data = await res.json();
        allClubes = normalizarListaRespuesta(data);
        actualizarSelectoresDeClubes();
        renderClubes();
        renderProfesores();
        renderDashboardInicio();
    } catch (err) {
        console.error("Error al cargar clubes:", err);
    }
}

function actualizarSelectoresDeClubes() {
    const clubesVisibles = obtenerClubesVisiblesPorRol();

    const opcionesClubesId = clubesVisibles.map(c =>
        `<option value="${c.id}">${c.nombre} — ${c.grupo || 'Grupo A - Matutino'} (${Number(c.sesiones_predefinidas) || 16} ses.)</option>`
    ).join('');

    const opcionesClubesNombre = clubesVisibles.map(c =>
        `<option value="${c.nombre}">${c.nombre} (${c.grupo || 'Grupo A - Matutino'})</option>`
    ).join('');

    const selectLista = document.getElementById('lista-club-filtro');
    if (selectLista) {
        const valorPrevio = selectLista.value;
        selectLista.innerHTML = `<option value="Todos">Todos los Clubes</option>` + opcionesClubesNombre;
        if (valorPrevio && Array.from(selectLista.options).some(o => o.value === valorPrevio)) {
            selectLista.value = valorPrevio;
        }
    }

    const selectCalifClub = document.getElementById('calif-club-filtro');
    if (selectCalifClub) {
        const valorPrevioCalif = selectCalifClub.value;
        selectCalifClub.innerHTML = `<option value="Todos">Todos mis Clubes y Talleres</option>` + opcionesClubesNombre;
        if (valorPrevioCalif && Array.from(selectCalifClub.options).some(o => o.value === valorPrevioCalif)) {
            selectCalifClub.value = valorPrevioCalif;
        }
    }

    const selectAlumno = document.getElementById('alumno-club-select');
    if (selectAlumno) {
        selectAlumno.innerHTML = `<option value="">Asignar a Club y Grupo...</option>` + opcionesClubesId;
    }

    const selectAsignarClub = document.getElementById('asignar-club-select');
    if (selectAsignarClub) {
        const prevClub = selectAsignarClub.value;
        selectAsignarClub.innerHTML = `<option value="">Seleccionar Club...</option>` + allClubes.map(c =>
            `<option value="${c.id}">${c.nombre} — ${c.grupo || 'Grupo A - Matutino'}</option>`
        ).join('');
        if (prevClub) selectAsignarClub.value = prevClub;
    }
}

function actualizarSelectoresDeProfesores() {
    const opcionesProf = allProfesores.map(p =>
        `<option value="${p.id}">${p.nombre} (${p.especialidad || 'Docente'})</option>`
    ).join('');

    const selectModalClub = document.getElementById('club-profesor');
    if (selectModalClub) {
        const prev = selectModalClub.value;
        selectModalClub.innerHTML = `<option value="">Sin profesor asignado aún...</option>` + opcionesProf;
        if (prev) selectModalClub.value = prev;
    }

    const selectAsignarProf = document.getElementById('asignar-profesor-select');
    if (selectAsignarProf) {
        const prevAsignar = selectAsignarProf.value;
        selectAsignarProf.innerHTML = `<option value="">Seleccionar Profesor...</option>` + opcionesProf;
        if (prevAsignar) selectAsignarProf.value = prevAsignar;
    }
}

function toggleMenuClub(event, clubId) {
    event.stopPropagation();
    menuAbiertoClubId = String(menuAbiertoClubId) === String(clubId) ? null : String(clubId);
    renderClubes();
}

function abrirDetalleClub(clubId) {
    const c = allClubes.find(item => String(item.id) === String(clubId));
    if (!c) return;

    const cupoLimite = Number(c.cupo_limite) || 30;
    const cupoActual = contarInscritosDeClub(c);
    const disponibility = Math.max(0, cupoLimite - cupoActual);
    const badgeColor = disponibility > 5 ? 'badge-success' : 'badge-danger';
    const imgUrl = (c.imagen_url && c.imagen_url.startsWith('http'))
        ? c.imagen_url
        : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80';

    const sesionesPredef = Number(c.sesiones_predefinidas) || 16;
    const minAsistencias = Math.ceil(sesionesPredef * 0.8);
    const fechasTexto = (c.fecha_inicio || c.fecha_fin)
        ? `${c.fecha_inicio || 'Por definir'} al ${c.fecha_fin || 'Por definir'}`
        : 'Periodo en curso';

    document.getElementById('det-club-img').src = imgUrl;
    document.getElementById('det-club-img').alt = c.nombre;
    document.getElementById('det-club-cat').innerText = normalizarCategoria(c.categoria);
    document.getElementById('det-club-nombre').innerText = c.nombre;

    const cuposBadge = document.getElementById('det-club-cupos-badge');
    cuposBadge.className = `text-[13px] font-bold px-3 py-1 rounded-full shrink-0 ${badgeColor}`;
    cuposBadge.innerText = `${cupoActual}/${cupoLimite} ocupados (${disponibility} disp.)`;

    document.getElementById('det-club-desc').innerText = c.descripcion || 'Sin descripción registrada.';
    document.getElementById('det-club-prof').innerText = c.profesor_nombre && c.profesor_nombre !== 'Sin asignar' ? c.profesor_nombre : 'Sin asignar';
    document.getElementById('det-club-horario').innerText = c.horario || 'Por definir';
    document.getElementById('det-club-grupo').innerText = c.grupo || 'Grupo A - Matutino';
    document.getElementById('det-club-ciclo').innerText = c.ciclo || 'Ciclo 2026-3 (Septiembre - Diciembre)';
    document.getElementById('det-club-sesiones').innerText = `${sesionesPredef} sesiones (mín. ${minAsistencias} asistencias)`;
    document.getElementById('det-club-fechas').innerText = fechasTexto;
    document.getElementById('det-club-req').innerText = c.requisitos || 'Abierto a estudiantes activos.';

    const accionesDet = document.getElementById('det-club-acciones');
    if (userRole === 'admin') {
        accionesDet.innerHTML = `
            <button type="button" onclick="cerrarDetalleClub(); editClub('${c.id}')" class="px-4 py-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-slate-700 border border-[var(--border-strong)] text-white font-bold inline-flex items-center gap-1.5">
                <i data-lucide="pencil" class="w-4 h-4 text-indigo-300"></i>
                <span>Editar Club</span>
            </button>
            <button type="button" onclick="cerrarDetalleClub()" class="cm-btn-primary px-5 py-2 font-bold">Cerrar</button>
        `;
    } else if (userRole === 'profesor') {
        accionesDet.innerHTML = `
            <button type="button" onclick="cerrarDetalleClub(); irAPaseListaDeClub('${c.nombre.replace(/'/g, "\\'")}')" class="cm-btn-primary px-5 py-2 font-bold inline-flex items-center gap-1.5">
                <i data-lucide="clipboard-check" class="w-4 h-4"></i>
                <span>Pasar Lista del Club</span>
            </button>
            <button type="button" onclick="cerrarDetalleClub()" class="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold">Cerrar</button>
        `;
    } else {
        accionesDet.innerHTML = `
            <button type="button" onclick="cerrarDetalleClub()" class="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold">Cerrar</button>
            <button type="button" onclick="cerrarDetalleClub(); abrirModalInscripcion('${c.id}', '${c.nombre.replace(/'/g, "\\'")}')" ${disponibility <= 0 ? 'disabled' : ''} class="px-5 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 ${disponibility > 0 ? 'cm-btn-primary' : 'bg-slate-700 text-[var(--text-muted)] cursor-not-allowed'}">
                <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                <span>${disponibility > 0 ? 'Inscribirme' : 'Cupo Lleno'}</span>
            </button>
        `;
    }

    const modal = document.getElementById('club-detalle-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

async function irAPaseListaDeClub(clubNombre) {
    await switchTab('grupos');
    const selectClub = document.getElementById('lista-club-filtro');
    if (selectClub) {
        selectClub.value = clubNombre;
        renderTablaPaseLista();
    }
}

async function irACalificacionesDeClub(clubNombre) {
    await switchTab('calificaciones');
    const selectClub = document.getElementById('calif-club-filtro');
    if (selectClub) {
        selectClub.value = clubNombre;
        renderSeccionesCalificaciones();
    }
}

function cerrarDetalleClub() {
    const modal = document.getElementById('club-detalle-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function cerrarDetalleClubAlFondo(event) {
    if (event.target && event.target.id === 'club-detalle-modal') {
        cerrarDetalleClub();
    }
}

function renderClubes() {
    const grid = document.getElementById('clubes-grid');
    if (!grid) return;
    const query = document.getElementById('global-search').value.toLowerCase();

    const baseClubes = obtenerClubesVisiblesPorRol();

    const filtered = baseClubes.filter(c => {
        const catNormalizada = normalizarCategoria(c.categoria);
        const matchCategory = selectedCategory === 'Todos' || catNormalizada === selectedCategory;
        const matchQuery = (c.nombre || '').toLowerCase().includes(query) ||
                           (c.descripcion && c.descripcion.toLowerCase().includes(query)) ||
                           (c.profesor_nombre && c.profesor_nombre.toLowerCase().includes(query)) ||
                           (c.grupo && c.grupo.toLowerCase().includes(query));
        return matchCategory && matchQuery;
    });

    if (filtered.length === 0 && userRole === 'profesor') {
        grid.innerHTML = `
            <div class="col-span-full cm-surface p-10 text-center space-y-2">
                <i data-lucide="folder-open" class="w-10 h-10 text-[var(--text-muted)] mx-auto"></i>
                <h4 class="text-base font-bold text-white">No tienes clubes asignados en esta vista</h4>
                <p class="text-[13px] text-[var(--text-secondary)]">Solicita al administrador que te asigne un club o cambia el filtro de categoría.</p>
            </div>
        `;
        renderIcons();
        return;
    }

    grid.innerHTML = filtered.map(c => {
        const cupoLimite = Number(c.cupo_limite) || 30;
        const cupoActual = contarInscritosDeClub(c);
        const disponibility = Math.max(0, cupoLimite - cupoActual);
        const percentage = Math.min(100, Math.round((cupoActual / cupoLimite) * 100));
        const badgeColor = disponibility > 5 ? 'badge-success' : 'badge-danger';
        const imgUrl = (c.imagen_url && c.imagen_url.startsWith('http'))
            ? c.imagen_url
            : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80';

        const sinProfesor = !c.profesor_nombre || c.profesor_nombre === 'Sin asignar';
        const profesorHtml = sinProfesor
            ? `<span class="badge-warning px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1"><i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Sin asignar</span>`
            : `<span class="text-white font-semibold">${c.profesor_nombre}</span>`;

        const menuAbierto = String(menuAbiertoClubId) === String(c.id);

        let accionesTarjeta = '';
        if (userRole === 'admin') {
            accionesTarjeta = `
                <button type="button" onclick="abrirDetalleClub('${c.id}')" class="font-semibold text-indigo-300 hover:text-indigo-200 flex items-center gap-1.5 py-1.5 px-3 rounded-lg hover:bg-[var(--color-accent-soft)] transition-all">
                    <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                    <span>Ver detalle</span>
                </button>
                <div class="relative" data-club-menu-wrapper>
                    <button type="button" onclick="toggleMenuClub(event, '${c.id}')" aria-label="Más opciones del club" class="p-2 rounded-lg text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-surface-elevated)] border border-transparent hover:border-[var(--border-strong)] transition-all">
                        <i data-lucide="more-horizontal" class="w-4 h-4"></i>
                    </button>
                    <div class="${menuAbierto ? 'block' : 'hidden'} absolute right-0 bottom-10 z-30 w-44 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl shadow-2xl py-1.5 text-[13px]">
                        <button type="button" onclick="menuAbiertoClubId = null; editClub('${c.id}')" class="w-full px-3.5 py-2 text-left text-indigo-300 hover:bg-[var(--bg-surface-elevated)] font-semibold flex items-center gap-2">
                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                            <span>Editar</span>
                        </button>
                        <button type="button" onclick="menuAbiertoClubId = null; deleteRecord('clubes', '${c.id}')" class="w-full px-3.5 py-2 text-left text-rose-400 hover:bg-rose-500/10 font-semibold flex items-center gap-2">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            <span>Eliminar</span>
                        </button>
                    </div>
                </div>
            `;
        } else if (userRole === 'profesor') {
            accionesTarjeta = `
                <button type="button" onclick="irAPaseListaDeClub('${c.nombre.replace(/'/g, "\\'")}')" class="cm-btn-primary px-3.5 py-2 font-bold inline-flex items-center gap-1.5">
                    <i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i>
                    <span>Pase de Lista</span>
                </button>
                <button type="button" onclick="irACalificacionesDeClub('${c.nombre.replace(/'/g, "\\'")}')" class="px-3.5 py-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-slate-700 border border-[var(--border-strong)] text-indigo-200 font-bold inline-flex items-center gap-1.5 transition-all">
                    <i data-lucide="bar-chart-3" class="w-3.5 h-3.5"></i>
                    <span>Calificar</span>
                </button>
            `;
        } else {
            accionesTarjeta = `
                <button type="button" onclick="abrirModalInscripcion('${c.id}', '${c.nombre.replace(/'/g, "\\'")}')" ${disponibility <= 0 ? 'disabled' : ''} class="w-full font-bold text-center py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-2 ${disponibility > 0 ? 'cm-btn-primary' : 'bg-slate-700 text-[var(--text-muted)] cursor-not-allowed'}">
                    <i data-lucide="${disponibility > 0 ? 'check-circle-2' : 'ban'}" class="w-4 h-4"></i>
                    <span>${disponibility > 0 ? 'Inscribirme al Club' : 'Cupo Lleno'}</span>
                </button>
            `;
        }

        return `
        <div class="cm-surface overflow-visible hover:border-indigo-500/50 transition-all duration-300 flex flex-col group">
            <div onclick="abrirDetalleClub('${c.id}')" class="relative h-44 overflow-hidden rounded-t-2xl cursor-pointer">
                <img src="${imgUrl}" alt="${c.nombre}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent"></div>
                <span class="badge-accent absolute top-3 left-3 bg-slate-950/90 backdrop-blur-md text-[13px] font-bold px-3 py-1 rounded-full">
                    ${normalizarCategoria(c.categoria)}
                </span>
                <span class="absolute top-3 right-3 bg-slate-950/90 backdrop-blur-md text-[13px] font-bold px-3 py-1 rounded-full ${badgeColor}">
                    ${disponibility > 0 ? `${disponibility} cupos` : 'Lleno'}
                </span>
            </div>

            <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                    <h3 onclick="abrirDetalleClub('${c.id}')" class="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors cursor-pointer">${c.nombre}</h3>
                    <span class="text-[13px] text-indigo-300 font-semibold block mt-0.5">${c.grupo || 'Grupo A - Matutino'}</span>
                </div>

                <div class="space-y-2 text-[13px] text-[var(--text-secondary)] bg-[var(--bg-input)] p-3.5 rounded-2xl border border-[var(--border-subtle)]">
                    <div class="flex items-center gap-2"><i data-lucide="user" class="w-4 h-4 text-[var(--text-muted)] shrink-0"></i> <strong>Profesor:</strong> ${profesorHtml}</div>
                    <div class="flex items-center gap-2"><i data-lucide="clock" class="w-4 h-4 text-[var(--text-muted)] shrink-0"></i> <strong>Horario:</strong> <span>${c.horario || 'Por definir'}</span></div>
                </div>

                <div>
                    <div class="flex justify-between text-[13px] font-semibold mb-1.5">
                        <span class="text-[var(--text-muted)]">Alumnos Inscritos</span>
                        <span class="text-indigo-300 font-bold">${cupoActual} / ${cupoLimite}</span>
                    </div>
                    <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div class="bg-indigo-500 h-full rounded-full transition-all duration-500" style="width: ${percentage}%"></div>
                    </div>
                </div>

                <div class="pt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] text-[13px]">
                    ${accionesTarjeta}
                </div>
            </div>
        </div>
        `;
    }).join('');
    renderIcons();
}

function obtenerClubDeAlumno(alumno) {
    return allClubes.find(c =>
        String(c.id) === String(alumno.club_id) ||
        (alumno.club_nombre && alumno.club_nombre.includes(c.nombre))
    ) || null;
}

function calcularEstadoAsistenciaAlumno(alumno, historialExtra = null) {
    const historial = historialExtra || alumno.historial_asistencias || {};
    const clubInfo = obtenerClubDeAlumno(alumno);

    const sesionesPredefinidas = Number(clubInfo?.sesiones_predefinidas) || Number(alumno.sesiones_predefinidas) || 16;
    const minSesionesRequeridas = Math.ceil(sesionesPredefinidas * 0.8);

    const fechas = Object.keys(historial);
    let asistenciasContadas = 0;
    fechas.forEach(f => {
        if (historial[f] === 'presente') asistenciasContadas += 1;
        if (historial[f] === 'retardo') asistenciasContadas += 0.5;
    });

    if (fechas.length === 0 && typeof alumno.sesiones_asistidas === 'number') {
        asistenciasContadas = alumno.sesiones_asistidas;
    }

    const porcentajeCiclo = Math.min(100, Math.round((asistenciasContadas / sesionesPredefinidas) * 100));
    const tieneDerechoProyecto = asistenciasContadas >= minSesionesRequeridas || porcentajeCiclo >= 80;
    const sesionesFaltantes = Math.max(0, minSesionesRequeridas - asistenciasContadas);

    return {
        sesionesPredefinidas,
        minSesionesRequeridas,
        sesionesImpartidas: fechas.length,
        asistenciasContadas,
        porcentajeCiclo,
        tieneDerechoProyecto,
        sesionesFaltantes
    };
}

function obtenerAlumnosFiltradosPaseLista() {
    const grupoFiltro = document.getElementById('lista-grupo-filtro')?.value || 'Todos';
    const clubFiltro = document.getElementById('lista-club-filtro')?.value || 'Todos';
    const query = (document.getElementById('global-search')?.value || '').toLowerCase();

    const baseSocios = obtenerSociosVisiblesPorRol();

    return baseSocios.filter(s => {
        if (esAlumnoHuerfanoPendiente(s)) {
            return false;
        }
        const clubInfo = obtenerClubDeAlumno(s);
        const grupoAlumno = clubInfo?.grupo || s.grupo || 'Grupo A - Matutino';
        const clubAlumno = clubInfo?.nombre || s.club_nombre || '';
        const matchGrupo = grupoFiltro === 'Todos' || grupoAlumno === grupoFiltro;
        const matchClub = clubFiltro === 'Todos' || clubAlumno.includes(clubFiltro);
        const matchQuery = (s.nombre || '').toLowerCase().includes(query) ||
                           (s.matricula || '').toLowerCase().includes(query) ||
                           clubAlumno.toLowerCase().includes(query);
        return matchGrupo && matchClub && matchQuery;
    });
}

function renderTablaPaseLista() {
    const tbody = document.getElementById('pase-lista-tbody');
    if (!tbody) return;

    const esProfesor = userRole === 'profesor';

    const controlesPaseProf = document.getElementById('controles-pase-lista-profesor');
    if (controlesPaseProf) {
        controlesPaseProf.classList.toggle('hidden', !esProfesor);
        controlesPaseProf.classList.toggle('flex', esProfesor);
    }

    const tituloGrupos = document.getElementById('grupos-seccion-titulo');
    const subtituloGrupos = document.getElementById('grupos-seccion-subtitulo');
    if (tituloGrupos) {
        tituloGrupos.innerText = esProfesor ? 'Pase de Lista por Grupo' : 'Grupos y Alumnos por Club';
    }
    if (subtituloGrupos) {
        subtituloGrupos.innerText = esProfesor
            ? 'Registra la asistencia diaria de tus alumnos y revisa su avance hacia la acreditación.'
            : 'Consulta los grupos formados por taller, su docente asignado, asistencia acumulada y calificación.';
    }

    const fechaInput = document.getElementById('lista-fecha');
    const fechaSeleccionada = fechaInput?.value || new Date().toISOString().split('T')[0];
    const thFecha = document.getElementById('th-fecha-actual');
    if (thFecha) {
        thFecha.innerText = esProfesor ? fechaSeleccionada : 'Grupo y Docente';
    }

    const thRubrica = document.getElementById('th-rubrica-cierre');
    if (thRubrica) {
        thRubrica.innerText = esProfesor ? 'Rúbrica / Proyecto Final' : 'Calificación y Avance';
    }

    const clubFiltro = document.getElementById('lista-club-filtro')?.value || 'Todos';
    const infoBanner = document.getElementById('info-sesiones-ciclo');
    if (infoBanner) {
        const clubObj = obtenerClubesVisiblesPorRol().find(c => c.nombre === clubFiltro);
        if (!esProfesor) {
            infoBanner.innerHTML = `<span><strong>Consulta de Grupos:</strong> Revisa los alumnos inscritos por club y grupo, su docente asignado, asistencia acumulada y calificación actual.</span>`;
        } else if (clubObj) {
            const ses = Number(clubObj.sesiones_predefinidas) || 16;
            const min = Math.ceil(ses * 0.8);
            infoBanner.innerHTML = `<span><strong>${clubObj.nombre} (${clubObj.grupo || 'Grupo A'} • Prof. ${clubObj.profesor_nombre || 'Sin asignar'}):</strong> <strong>${ses} sesiones predefinidas</strong> (mín. <strong>${min} asistencias</strong> = 80%) para acreditar la Rúbrica (30% Asistencia + 30% Actividades + 40% Proyecto Final).</span>`;
        } else {
            infoBanner.innerHTML = `<span><strong>Regla de Acreditación:</strong> Puedes registrar evaluaciones formativas en cualquier momento. Al cubrir el <strong>80% de las sesiones predefinidas</strong> y obtener <strong>≥ 70 puntos</strong> se habilita el Diploma.</span>`;
        }
    }

    const alumnos = obtenerAlumnosFiltradosPaseLista();

    let presentesHoy = 0;
    let conDerechoProyecto = 0;
    let listosDiploma = 0;

    if (alumnos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-10 text-center text-[var(--text-muted)] text-sm">
                    No hay alumnos inscritos en este grupo o club todavía.
                </td>
            </tr>
        `;
        document.getElementById('kpi-lista-total').innerText = '0';
        document.getElementById('kpi-lista-presentes').innerText = '0';
        document.getElementById('kpi-lista-derecho-proyecto').innerText = '0';
        document.getElementById('kpi-lista-diplomas').innerText = '0';
        return;
    }

    tbody.innerHTML = alumnos.map(a => {
        const clubInfo = obtenerClubDeAlumno(a);
        const grupoActual = clubInfo?.grupo || a.grupo || 'Grupo A - Matutino';
        const clubActual = clubInfo?.nombre || a.club_nombre || 'Sin Club';
        const docenteActual = clubInfo?.profesor_nombre || a.profesor_nombre || 'Sin asignar';

        const historial = a.historial_asistencias || {};
        const keyBorrador = `${a.id}_${fechaSeleccionada}`;
        const estadoHoy = asistenciaBorrador[keyBorrador] || historial[fechaSeleccionada] || '';

        if (estadoHoy === 'presente' || estadoHoy === 'retardo') presentesHoy++;

        const historialSimulado = { ...historial };
        if (estadoHoy) historialSimulado[fechaSeleccionada] = estadoHoy;

        const stats = calcularEstadoAsistenciaAlumno(a, historialSimulado);
        if (stats.tieneDerechoProyecto) conDerechoProyecto++;

        const califFinal = Number(a.calificacion_final ?? a.calificacion_proyecto) || 0;
        const actividadesOk = a.actividades_entregadas && a.actividades_entregadas.startsWith('Sí');
        const aptoDiplomaCompleto = stats.tieneDerechoProyecto && califFinal >= 70 && actividadesOk;
        if (aptoDiplomaCompleto) listosDiploma++;

        const badgeAsist = stats.tieneDerechoProyecto ? 'badge-success' : 'badge-warning';

        const btnPresenteClass = estadoHoy === 'presente'
            ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:border-emerald-500/50 hover:text-emerald-300';

        const btnRetardoClass = estadoHoy === 'retardo'
            ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-md'
            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:border-amber-500/50 hover:text-amber-300';

        const btnFaltaClass = estadoHoy === 'falta'
            ? 'bg-rose-600 text-white border-rose-400 shadow-md'
            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:border-rose-500/50 hover:text-rose-300';

        const tieneNota = (Number(a.calificacion_actividades) || 0) > 0 || (Number(a.calificacion_proyecto) || 0) > 0 || califFinal > 0;
        const resumenEval = tieneNota
            ? `<span class="block text-[13px] font-bold ${califFinal >= 70 && stats.tieneDerechoProyecto ? 'text-emerald-300' : 'text-amber-300'} mt-1">Nota: ${califFinal}/100 ${!stats.tieneDerechoProyecto ? '(Asist. < 80%)' : ''}</span>`
            : `<span class="block text-[13px] text-[var(--text-muted)] mt-1">${stats.tieneDerechoProyecto ? 'Asist. ≥ 80% lista' : `Faltan ${stats.sesionesFaltantes} asist.`}</span>`;

        const celdaGrupoPase = esProfesor
            ? `
                <div class="flex items-center justify-center gap-1.5">
                    <button type="button" onclick="marcarAsistenciaAlumno('${a.id}', 'presente')" class="px-2.5 py-1.5 rounded-lg border text-[13px] font-bold transition-all inline-flex items-center gap-1 ${btnPresenteClass}">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i>
                        <span>Presente</span>
                    </button>
                    <button type="button" onclick="marcarAsistenciaAlumno('${a.id}', 'retardo')" class="px-2.5 py-1.5 rounded-lg border text-[13px] font-bold transition-all inline-flex items-center gap-1 ${btnRetardoClass}">
                        <i data-lucide="clock" class="w-3.5 h-3.5"></i>
                        <span>Retardo</span>
                    </button>
                    <button type="button" onclick="marcarAsistenciaAlumno('${a.id}', 'falta')" class="px-2.5 py-1.5 rounded-lg border text-[13px] font-bold transition-all inline-flex items-center gap-1 ${btnFaltaClass}">
                        <i data-lucide="x" class="w-3.5 h-3.5"></i>
                        <span>Falta</span>
                    </button>
                </div>
            `
            : `
                <div class="text-center text-[13px]">
                    <span class="font-bold text-indigo-300 block">${grupoActual}</span>
                    <span class="text-[var(--text-muted)] block">Docente: ${docenteActual}</span>
                </div>
            `;

        const celdaProyecto = esProfesor
            ? `
                <button type="button" onclick="abrirModalEvalProyecto('${a.id}')" class="w-full text-left px-3 py-2 rounded-xl bg-[var(--color-accent-soft)] hover:bg-indigo-500/25 border border-[var(--color-accent-border)] text-[13px] font-bold text-indigo-200 transition-all">
                    <span class="flex items-center gap-1.5"><i data-lucide="pencil" class="w-3.5 h-3.5"></i> ${tieneNota ? 'Editar Calificación' : 'Asignar Calificación'}</span>
                    ${resumenEval}
                </button>
            `
            : `
                <div class="text-[13px]">
                    <span class="font-bold ${tieneNota ? 'text-white' : 'text-[var(--text-muted)]'} block">${tieneNota ? `Nota: ${califFinal}/100` : 'Sin calificación'}</span>
                    <span class="text-[var(--text-muted)] block">${a.estatus_evaluacion || 'En Curso'}</span>
                </div>
            `;

        let celdaDiploma = '';
        if (!stats.tieneDerechoProyecto) {
            celdaDiploma = `<span class="px-2.5 py-1 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-muted)] font-semibold inline-flex items-center gap-1"><i data-lucide="lock" class="w-3.5 h-3.5"></i> Asist. &lt; 80%</span>`;
        } else if (!aptoDiplomaCompleto) {
            celdaDiploma = `<span class="badge-warning px-2.5 py-1 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1"><i data-lucide="clock" class="w-3.5 h-3.5"></i> Falta rúbrica</span>`;
        } else {
            celdaDiploma = `
                <button type="button" onclick="generarYAbrirDiploma('${a.id}')" class="cm-btn-primary px-3 py-1.5 text-[13px] inline-flex items-center gap-1.5">
                    <i data-lucide="award" class="w-3.5 h-3.5"></i>
                    <span>${a.folio_diploma ? 'Ver Diploma' : 'Generar Diploma'}</span>
                </button>
            `;
        }

        return `
        <tr class="transition-colors">
            <td class="px-4 py-4"><span class="matricula-code">${a.matricula || 'S/M'}</span></td>
            <td class="px-4 py-4">
                <span class="font-bold text-white block">${a.nombre}</span>
                <span class="text-[13px] text-[var(--text-secondary)] block">${clubActual} (${grupoActual})</span>
            </td>
            <td class="px-4 py-4">
                <div class="flex items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-[13px] font-bold ${badgeAsist}">
                        ${stats.asistenciasContadas} / ${stats.sesionesPredefinidas} ses. (${stats.porcentajeCiclo}%)
                    </span>
                </div>
                <div class="w-36 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1.5">
                    <div class="${stats.tieneDerechoProyecto ? 'bg-emerald-400' : 'bg-amber-400'} h-full rounded-full" style="width: ${stats.porcentajeCiclo}%"></div>
                </div>
                <span class="block text-[13px] text-[var(--text-muted)] mt-0.5">Mín. requerido: ${stats.minSesionesRequeridas} ses. (80%)</span>
            </td>
            <td class="px-4 py-4">
                ${celdaGrupoPase}
            </td>
            <td class="px-4 py-4">
                ${celdaProyecto}
            </td>
            <td class="px-4 py-4 text-right">
                ${celdaDiploma}
            </td>
        </tr>
        `;
    }).join('');

    document.getElementById('kpi-lista-total').innerText = String(alumnos.length);
    document.getElementById('kpi-lista-presentes').innerText = String(presentesHoy);
    document.getElementById('kpi-lista-derecho-proyecto').innerText = String(conDerechoProyecto);
    document.getElementById('kpi-lista-diplomas').innerText = String(listosDiploma);
    renderIcons();
}

function marcarAsistenciaAlumno(alumnoId, estado) {
    if (userRole !== 'profesor') return;
    const fechaSeleccionada = document.getElementById('lista-fecha').value || new Date().toISOString().split('T')[0];
    asistenciaBorrador[`${alumnoId}_${fechaSeleccionada}`] = estado;
    renderTablaPaseLista();
}

function marcarTodosPresentes() {
    if (userRole !== 'profesor') return;
    const fechaSeleccionada = document.getElementById('lista-fecha').value || new Date().toISOString().split('T')[0];
    const alumnos = obtenerAlumnosFiltradosPaseLista();
    alumnos.forEach(a => {
        asistenciaBorrador[`${a.id}_${fechaSeleccionada}`] = 'presente';
    });
    renderTablaPaseLista();
}

async function guardarPaseDeLista() {
    if (userRole !== 'profesor') return;
    const fechaSeleccionada = document.getElementById('lista-fecha').value || new Date().toISOString().split('T')[0];
    const alumnos = obtenerAlumnosFiltradosPaseLista();
    let actualizados = 0;

    for (const alumno of alumnos) {
        const keyBorrador = `${alumno.id}_${fechaSeleccionada}`;
        const estadoMarcado = asistenciaBorrador[keyBorrador];

        if (estadoMarcado) {
            const historialActualizado = {
                ...(alumno.historial_asistencias || {}),
                [fechaSeleccionada]: estadoMarcado
            };

            const stats = calcularEstadoAsistenciaAlumno(alumno, historialActualizado);
            const califAct = Number(alumno.calificacion_actividades) || 0;
            const califProy = Number(alumno.calificacion_proyecto) || 0;
            const notaFinalRecalculada = (califAct > 0 || califProy > 0)
                ? Math.round((stats.porcentajeCiclo * 0.30) + (califAct * 0.30) + (califProy * 0.40))
                : 0;

            const actOk = alumno.actividades_entregadas && alumno.actividades_entregadas.startsWith('Sí');

            let estatusEval = 'En Curso';
            if (stats.tieneDerechoProyecto && notaFinalRecalculada >= 70 && actOk) {
                estatusEval = alumno.folio_diploma ? 'Acreditado - Diploma Emitido' : 'Acreditado - Listo para Diploma';
            } else if (stats.tieneDerechoProyecto) {
                estatusEval = 'Con Derecho a Rúbrica';
            }

            await fetch(`/api/socios/${alumno.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    historial_asistencias: historialActualizado,
                    sesiones_predefinidas: stats.sesionesPredefinidas,
                    sesiones_asistidas: stats.asistenciasContadas,
                    asistencia_porcentaje: stats.porcentajeCiclo,
                    calificacion_final: notaFinalRecalculada,
                    estatus_evaluacion: estatusEval
                })
            });

            delete asistenciaBorrador[keyBorrador];
            actualizados++;
        }
    }

    await fetchAlumnos();
    renderTablaPaseLista();
    if (currentTab === 'calificaciones') renderSeccionesCalificaciones();

    const banner = document.getElementById('lista-guardado-banner');
    if (banner) {
        banner.innerText = actualizados > 0
            ? `Pase de lista del ${fechaSeleccionada} guardado en Firebase Firestore (${actualizados} alumnos actualizados).`
            : `Marca Presente, Retardo o Falta en los alumnos antes de guardar el pase del ${fechaSeleccionada}.`;
        banner.classList.remove('hidden');
        setTimeout(() => banner.classList.add('hidden'), 5000);
    }
}

function seleccionarCategoriaCalif(categoria, btnElement) {
    selectedCalifCategory = categoria;
    document.querySelectorAll('.calif-cat-btn').forEach(btn => {
        btn.classList.remove('bg-indigo-600', 'text-white');
        btn.classList.add('bg-[var(--bg-input)]', 'text-[var(--text-secondary)]', 'border', 'border-[var(--border-subtle)]');
    });
    if (btnElement) {
        btnElement.classList.remove('bg-[var(--bg-input)]', 'text-[var(--text-secondary)]', 'border', 'border-[var(--border-subtle)]');
        btnElement.classList.add('bg-indigo-600', 'text-white');
    }
    renderSeccionesCalificaciones();
}

async function refrescarDatosCalificaciones() {
    await Promise.all([fetchClubes(), fetchAlumnos()]);
    actualizarSelectoresDeClubes();
    renderSeccionesCalificaciones();
}

function evaluarNivelSeguimientoAlumno(alumno, stats) {
    const califAct = Number(alumno.calificacion_actividades) || 0;
    const califProy = Number(alumno.calificacion_proyecto) || 0;
    const califFinal = Number(alumno.calificacion_final ?? califProy) || 0;
    const actividadesOk = alumno.actividades_entregadas && alumno.actividades_entregadas.startsWith('Sí');
    const tieneEvaluacion = califAct > 0 || califProy > 0 || califFinal > 0;

    if (stats.tieneDerechoProyecto && actividadesOk && califFinal >= 70) {
        return {
            codigo: 'acreditado',
            etiqueta: 'Periodo Acreditado',
            detalle: `Nota Final ${califFinal}/100 • Asist. ${stats.porcentajeCiclo}%`,
            badgeClass: 'badge-success'
        };
    }

    if ((tieneEvaluacion && califFinal >= 80) || (stats.porcentajeCiclo >= 80 && califAct >= 75)) {
        return {
            codigo: 'meta',
            etiqueta: 'Buen Ritmo / Sobresaliente',
            detalle: tieneEvaluacion ? `Promedio actual ${califFinal}/100` : `Asistencia óptima (${stats.porcentajeCiclo}%)`,
            badgeClass: 'badge-accent'
        };
    }

    if (tieneEvaluacion && califFinal < 60) {
        return {
            codigo: 'riesgo',
            etiqueta: 'Riesgo de No Acreditar',
            detalle: `Nota baja (${califFinal}/100) y asist. ${stats.porcentajeCiclo}%`,
            badgeClass: 'badge-danger'
        };
    }

    return {
        codigo: 'atencion',
        etiqueta: stats.tieneDerechoProyecto ? 'Pendiente de Evaluación' : 'Requiere Atención',
        detalle: stats.tieneDerechoProyecto
            ? 'Ya cumple ≥ 80% asist.; falta calificar'
            : `Asist. ${stats.porcentajeCiclo}% (${stats.asistenciasContadas}/${stats.sesionesPredefinidas} ses.)`,
        badgeClass: 'badge-warning'
    };
}

function renderSeccionesCalificaciones() {
    const container = document.getElementById('calificaciones-secciones-container');
    if (!container) return;

    const grupoFiltro = document.getElementById('calif-grupo-filtro')?.value || 'Todos';
    const clubFiltro = document.getElementById('calif-club-filtro')?.value || 'Todos';
    const estadoFiltro = document.getElementById('calif-estado-filtro')?.value || 'Todos';
    const query = (document.getElementById('global-search')?.value || '').toLowerCase();

    const alumnosInscritos = obtenerSociosVisiblesPorRol().filter(s => !esAlumnoHuerfanoPendiente(s));

    const registrosProcesados = alumnosInscritos.map(alumno => {
        const clubInfo = obtenerClubDeAlumno(alumno);
        const categoriaClub = normalizarCategoria(clubInfo?.categoria || 'Académico');
        const nombreClub = clubInfo?.nombre || alumno.club_nombre || 'Sin Club Asignado';
        const grupoClub = clubInfo?.grupo || alumno.grupo || 'Grupo A - Matutino';
        const profesorClub = clubInfo?.profesor_nombre || alumno.profesor_nombre || 'Sin docente asignado';
        const stats = calcularEstadoAsistenciaAlumno(alumno);
        const seguimiento = evaluarNivelSeguimientoAlumno(alumno, stats);

        return {
            alumno,
            clubInfo,
            categoriaClub,
            nombreClub,
            grupoClub,
            profesorClub,
            stats,
            seguimiento
        };
    }).filter(item => {
        const matchCat = selectedCalifCategory === 'Todos' || item.categoriaClub === selectedCalifCategory;
        const matchGrupo = grupoFiltro === 'Todos' || item.grupoClub === grupoFiltro;
        const matchClub = clubFiltro === 'Todos' || item.nombreClub.includes(clubFiltro);
        const matchEstado = estadoFiltro === 'Todos' || item.seguimiento.codigo === estadoFiltro;
        const matchQuery = (item.alumno.nombre || '').toLowerCase().includes(query) ||
                           (item.alumno.matricula || '').toLowerCase().includes(query) ||
                           item.nombreClub.toLowerCase().includes(query) ||
                           item.grupoClub.toLowerCase().includes(query);
        return matchCat && matchGrupo && matchClub && matchEstado && matchQuery;
    });

    const gruposMap = new Map();
    registrosProcesados.forEach(item => {
        const clave = `${item.categoriaClub}__${item.nombreClub}__${item.grupoClub}`;
        if (!gruposMap.has(clave)) {
            gruposMap.set(clave, {
                categoria: item.categoriaClub,
                club: item.nombreClub,
                grupo: item.grupoClub,
                profesor: item.profesorClub,
                items: []
            });
        }
        gruposMap.get(clave).items.push(item);
    });

    let totalBuenRitmo = 0;
    let totalAtencionRiesgo = 0;
    let totalAcreditados = 0;
    registrosProcesados.forEach(r => {
        if (r.seguimiento.codigo === 'acreditado') {
            totalAcreditados++;
            totalBuenRitmo++;
        } else if (r.seguimiento.codigo === 'meta') {
            totalBuenRitmo++;
        } else {
            totalAtencionRiesgo++;
        }
    });

    const kpiSec = document.getElementById('kpi-calif-secciones');
    const kpiForm = document.getElementById('kpi-calif-formativa');
    const kpiSum = document.getElementById('kpi-calif-sumativa');
    const kpiAcred = document.getElementById('kpi-calif-acreditados');
    if (kpiSec) kpiSec.innerText = String(gruposMap.size);
    if (kpiForm) kpiForm.innerText = String(totalBuenRitmo);
    if (kpiSum) kpiSum.innerText = String(totalAtencionRiesgo);
    if (kpiAcred) kpiAcred.innerText = String(totalAcreditados);

    if (gruposMap.size === 0) {
        container.innerHTML = `
            <div class="cm-surface p-10 text-center space-y-2">
                <i data-lucide="inbox" class="w-10 h-10 text-[var(--text-muted)] mx-auto"></i>
                <h4 class="text-base font-bold text-white">No se encontraron alumnos con los filtros seleccionados</h4>
                <p class="text-[13px] text-[var(--text-muted)]">Prueba cambiando la categoría, el grupo o el nivel de avance.</p>
            </div>
        `;
        renderIcons();
        return;
    }

    const iconoCategoria = (cat) => {
        if (cat === 'Deportes') return 'trophy';
        if (cat === 'Cultural') return 'palette';
        return 'book-open';
    };

    container.innerHTML = Array.from(gruposMap.values()).map(seccion => {
        const filasHtml = seccion.items.map(({ alumno, stats, seguimiento }) => {
            const califAct = Number(alumno.calificacion_actividades) || 0;
            const califProy = Number(alumno.calificacion_proyecto) || 0;
            const califFinal = Number(alumno.calificacion_final ?? califProy) || 0;
            const tieneNota = califAct > 0 || califProy > 0 || califFinal > 0;

            const ptsAsist = (stats.porcentajeCiclo * 0.30).toFixed(1);
            const ptsAct = (califAct * 0.30).toFixed(1);
            const ptsSum = (califProy * 0.40).toFixed(1);

            const avanceTexto = alumno.avance_formativo || 'Sin registro formativo';
            const evidenciaAula = alumno.evidencia_aula
                ? `<span class="block text-[13px] text-[var(--text-muted)] mt-0.5 line-clamp-1" title="${alumno.evidencia_aula}">${alumno.evidencia_aula}</span>`
                : '';

            const sumativaTexto = alumno.nombre_proyecto
                ? `<span class="font-bold text-white block">${califProy}/100 (${ptsSum} pts)</span>
                   <span class="text-[13px] text-[var(--text-muted)] block">${alumno.tipo_actividad || 'Cierre'}: ${alumno.nombre_proyecto}</span>`
                : `<span class="text-[13px] text-[var(--text-muted)]">${califProy > 0 ? `${califProy}/100 (${ptsSum} pts)` : 'Sin nota de cierre'}</span>`;

            const actividadesOk = alumno.actividades_entregadas && alumno.actividades_entregadas.startsWith('Sí');
            const aptoDiploma = stats.tieneDerechoProyecto && actividadesOk && califFinal >= 70;

            return `
            <tr class="transition-colors">
                <td class="px-4 py-4">
                    <span class="font-bold text-white block">${alumno.nombre}</span>
                    <span class="matricula-code mt-1">${alumno.matricula || 'S/M'}</span>
                    <span class="text-[13px] text-[var(--text-muted)] block mt-0.5">${alumno.carrera || ''}</span>
                </td>
                <td class="px-4 py-4">
                    <span class="px-2.5 py-0.5 rounded-full text-[13px] font-bold ${stats.tieneDerechoProyecto ? 'badge-success' : 'badge-warning'}">
                        ${stats.porcentajeCiclo}% (${stats.asistenciasContadas}/${stats.sesionesPredefinidas} ses.)
                    </span>
                    <span class="block text-[13px] text-[var(--text-muted)] mt-1">Aporte: <strong>${ptsAsist} / 30 pts</strong></span>
                </td>
                <td class="px-4 py-4">
                    <span class="font-bold text-indigo-300 block text-[13px]">Act: ${califAct}/100 (${ptsAct} pts)</span>
                    <span class="text-[13px] text-[var(--text-secondary)] block">${avanceTexto}</span>
                    ${evidenciaAula}
                </td>
                <td class="px-4 py-4 text-[13px]">
                    ${sumativaTexto}
                </td>
                <td class="px-4 py-4">
                    <div class="flex items-center gap-2 mb-1">
                        <span class="font-mono text-sm font-extrabold ${califFinal >= 70 ? 'text-emerald-400' : (tieneNota ? 'text-amber-300' : 'text-[var(--text-muted)]')}">
                            ${califFinal}/100
                        </span>
                    </div>
                    <span class="inline-block px-2.5 py-0.5 rounded-full text-[13px] font-bold ${seguimiento.badgeClass}">
                        ${seguimiento.etiqueta}
                    </span>
                    <span class="block text-[13px] text-[var(--text-muted)] mt-0.5">${seguimiento.detalle}</span>
                </td>
                <td class="px-4 py-4 text-right whitespace-nowrap space-y-1.5">
                    <button type="button" onclick="abrirModalEvalProyecto('${alumno.id}')" class="cm-btn-primary px-3.5 py-2 text-[13px] inline-flex items-center gap-1.5 ml-auto">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        <span>${tieneNota ? 'Editar Nota' : 'Calificar'}</span>
                    </button>
                    ${aptoDiploma ? `
                        <button type="button" onclick="generarYAbrirDiploma('${alumno.id}')" class="badge-success px-3 py-1 rounded-xl text-[13px] font-bold transition-all block ml-auto">
                            Ver Diploma
                        </button>
                    ` : ''}
                </td>
            </tr>
            `;
        }).join('');

        return `
        <div class="cm-surface overflow-hidden">
            <div class="bg-[var(--bg-input)] px-6 py-4 border-b border-[var(--border-strong)] flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div class="flex items-center gap-3">
                    <div class="p-2.5 bg-[var(--color-accent-soft)] border border-[var(--color-accent-border)] rounded-xl text-indigo-400">
                        <i data-lucide="${iconoCategoria(seccion.categoria)}" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="badge-accent text-[13px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
                                ${seccion.categoria}
                            </span>
                            <h4 class="text-base font-extrabold text-white">${seccion.club}</h4>
                            <span class="text-[13px] font-bold text-indigo-300">• ${seccion.grupo}</span>
                        </div>
                        <p class="text-[13px] text-[var(--text-secondary)] mt-0.5">Docente: <strong class="text-white">${seccion.profesor}</strong> • ${seccion.items.length} alumno(s) en esta sección</p>
                    </div>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left min-w-[1020px]">
                    <thead>
                        <tr>
                            <th class="px-4 py-3">Alumno y Matrícula</th>
                            <th class="px-4 py-3">Asistencia (30%)</th>
                            <th class="px-4 py-3">Evaluación Formativa (30% + Aula)</th>
                            <th class="px-4 py-3">Evaluación Sumativa (40%)</th>
                            <th class="px-4 py-3">Nota Final y Seguimiento</th>
                            <th class="px-4 py-3 text-right">Acción</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-700/50">
                        ${filasHtml}
                    </tbody>
                </table>
            </div>
        </div>
        `;
    }).join('');
    renderIcons();
}

function abrirModalEvalProyecto(alumnoId) {
    const alumno = allSocios.find(s => String(s.id) === String(alumnoId));
    if (!alumno) return;

    const stats = calcularEstadoAsistenciaAlumno(alumno);

    document.getElementById('eval-socio-id').value = alumno.id;
    document.getElementById('eval-porcentaje-asistencia-num').value = stats.porcentajeCiclo;
    document.getElementById('eval-alumno-nombre').innerText = `${alumno.nombre} (${alumno.matricula}) — ${alumno.club_nombre}`;
    document.getElementById('eval-asistencia-badge').innerText = `${stats.asistenciasContadas} / ${stats.sesionesPredefinidas} sesiones (${stats.porcentajeCiclo}%)`;

    const selectAvance = document.getElementById('eval-avance-formativo');
    if (selectAvance) {
        selectAvance.value = alumno.avance_formativo || 'En progreso - Avance constante';
    }

    const inputEvidenciaAula = document.getElementById('eval-evidencia-aula');
    if (inputEvidenciaAula) {
        inputEvidenciaAula.value = alumno.evidencia_aula || '';
    }

    document.getElementById('eval-actividades-status').value = alumno.actividades_entregadas && alumno.actividades_entregadas !== 'Pendiente'
        ? alumno.actividades_entregadas
        : 'Sí - Actividades Completadas';
    document.getElementById('eval-calif-actividades').value = alumno.calificacion_actividades ?? '';
    document.getElementById('eval-tipo-actividad').value = alumno.tipo_actividad || 'Proyecto Final Integrador';
    document.getElementById('eval-calificacion').value = alumno.calificacion_proyecto || '';
    document.getElementById('eval-nombre-proyecto').value = alumno.nombre_proyecto || '';
    document.getElementById('eval-observaciones').value = alumno.observaciones || '';

    const evidenciasGuardadas = Array.isArray(alumno.evidencias_actividades)
        ? alumno.evidencias_actividades
        : ['Prácticas en sesión', 'Participación / Equipo'];
    document.querySelectorAll('input[name="evidencia-check"]').forEach(chk => {
        chk.checked = evidenciasGuardadas.includes(chk.value);
    });

    recalcularRubricaEnVivo();

    const modal = document.getElementById('eval-proyecto-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function manejarCambioStatusActividades() {
    const status = document.getElementById('eval-actividades-status').value;
    const inputAct = document.getElementById('eval-calif-actividades');
    if (status.startsWith('No')) {
        inputAct.value = 0;
    }
    recalcularRubricaEnVivo();
}

function recalcularRubricaEnVivo() {
    const pctAsist = Number(document.getElementById('eval-porcentaje-asistencia-num').value) || 0;
    const califAct = Math.min(100, Math.max(0, Number(document.getElementById('eval-calif-actividades').value) || 0));
    const califProy = Math.min(100, Math.max(0, Number(document.getElementById('eval-calificacion').value) || 0));
    const statusAct = document.getElementById('eval-actividades-status').value;

    const ptsAsist = pctAsist * 0.30;
    const ptsAct = califAct * 0.30;
    const ptsProy = califProy * 0.40;
    const notaFinal = Math.round(ptsAsist + ptsAct + ptsProy);

    document.getElementById('eval-puntos-asistencia').innerText = `Asist: ${ptsAsist.toFixed(1)} / 30 pts`;
    document.getElementById('eval-puntos-actividades').innerText = `${ptsAct.toFixed(1)} / 30 pts`;
    document.getElementById('eval-puntos-proyecto').innerText = `Cierre: ${ptsProy.toFixed(1)} / 40 pts`;
    document.getElementById('eval-nota-final-numero').innerText = `${notaFinal} / 100`;

    const resultBox = document.getElementById('eval-resultado-box');
    const dictamenTexto = document.getElementById('eval-dictamen-texto');
    const notaNumEl = document.getElementById('eval-nota-final-numero');

    const cumpleAsistencia = pctAsist >= 80;
    const acreditado = cumpleAsistencia && statusAct.startsWith('Sí') && notaFinal >= 70;

    if (acreditado) {
        resultBox.className = 'rounded-2xl p-4 border badge-success flex flex-col md:flex-row md:items-center justify-between gap-2';
        dictamenTexto.innerHTML = `<span class="text-emerald-300 font-bold">ACREDITADO — Cumple ≥ 80% de asistencia, actividades y nota ≥ 70. Diploma habilitado.</span>`;
        notaNumEl.className = 'text-2xl font-extrabold text-emerald-400 font-mono';
    } else if (!cumpleAsistencia) {
        resultBox.className = 'rounded-2xl p-4 border badge-warning flex flex-col md:flex-row md:items-center justify-between gap-2';
        dictamenTexto.innerHTML = `<span class="text-amber-300 font-bold">EVALUACIÓN EN CURSO — Puedes guardar sus notas ahora, pero requiere ≥ 80% de asistencia (actual: ${pctAsist}%) y nota ≥ 70 para liberar el Diploma.</span>`;
        notaNumEl.className = 'text-2xl font-extrabold text-amber-300 font-mono';
    } else {
        resultBox.className = 'rounded-2xl p-4 border badge-danger flex flex-col md:flex-row md:items-center justify-between gap-2';
        dictamenTexto.innerHTML = `<span class="text-rose-300 font-bold">NO ACREDITADO AÚN — Requiere actividades completadas ("Sí") y calificación final ≥ 70.</span>`;
        notaNumEl.className = 'text-2xl font-extrabold text-rose-400 font-mono';
    }
}

function cerrarModalEvalProyecto() {
    const modal = document.getElementById('eval-proyecto-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function guardarEvaluacionProyecto(e) {
    e.preventDefault();
    const socioId = document.getElementById('eval-socio-id').value;
    const alumno = allSocios.find(s => String(s.id) === String(socioId));
    if (!alumno) return;

    const avanceFormativo = document.getElementById('eval-avance-formativo')?.value || 'En progreso - Avance constante';
    const evidenciaAula = document.getElementById('eval-evidencia-aula')?.value.trim() || '';
    const actividadesStatus = document.getElementById('eval-actividades-status').value;
    const califActividades = Number(document.getElementById('eval-calif-actividades').value) || 0;
    const tipoActividad = document.getElementById('eval-tipo-actividad').value;
    const califProyecto = Number(document.getElementById('eval-calificacion').value) || 0;
    const nombreProyecto = document.getElementById('eval-nombre-proyecto').value.trim();
    const observaciones = document.getElementById('eval-observaciones').value.trim();

    const evidenciasSeleccionadas = Array.from(document.querySelectorAll('input[name="evidencia-check"]:checked')).map(c => c.value);

    const stats = calcularEstadoAsistenciaAlumno(alumno);
    const notaFinal = Math.round((stats.porcentajeCiclo * 0.30) + (califActividades * 0.30) + (califProyecto * 0.40));
    const actividadesOk = actividadesStatus.startsWith('Sí');
    const acreditado = stats.tieneDerechoProyecto && actividadesOk && notaFinal >= 70;

    const estatusEval = acreditado
        ? (alumno.folio_diploma ? 'Acreditado - Diploma Emitido' : 'Acreditado - Listo para Diploma')
        : (!stats.tieneDerechoProyecto ? 'Evaluación Formativa Registrada' : 'No Acreditado en Rúbrica');

    await fetch(`/api/socios/${socioId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            avance_formativo: avanceFormativo,
            evidencia_aula: evidenciaAula,
            actividades_entregadas: actividadesStatus,
            calificacion_actividades: califActividades,
            evidencias_actividades: evidenciasSeleccionadas,
            tipo_actividad: tipoActividad,
            nombre_proyecto: nombreProyecto,
            calificacion_proyecto: califProyecto,
            calificacion_final: notaFinal,
            observaciones,
            estatus_evaluacion: estatusEval
        })
    });

    cerrarModalEvalProyecto();
    await fetchAlumnos();
    renderTablaPaseLista();
    renderSeccionesCalificaciones();
}

async function generarYAbrirDiploma(alumnoId) {
    const alumno = allSocios.find(s => String(s.id) === String(alumnoId));
    if (!alumno) return;

    const stats = calcularEstadoAsistenciaAlumno(alumno);
    const califFinal = Number(alumno.calificacion_final ?? alumno.calificacion_proyecto) || 0;
    const actividadesOk = alumno.actividades_entregadas && alumno.actividades_entregadas.startsWith('Sí');

    if (!stats.tieneDerechoProyecto || !actividadesOk || califFinal < 70) {
        alert("Para emitir el Diploma el alumno debe tener ≥ 80% de asistencia en las sesiones predefinidas y aprobar la rúbrica (actividades completadas y calificación final ≥ 70).");
        return;
    }

    let folioCertificado = alumno.folio_diploma;
    if (!folioCertificado) {
        const anio = new Date().getFullYear();
        folioCertificado = `CERT-${anio}-${Math.floor(100000 + Math.random() * 900000)}`;
        await fetch(`/api/socios/${alumno.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                folio_diploma: folioCertificado,
                estatus_evaluacion: 'Acreditado - Diploma Emitido'
            })
        });
        alumno.folio_diploma = folioCertificado;
        alumno.estatus_evaluacion = 'Acreditado - Diploma Emitido';
        renderAlumnos();
        renderTablaPaseLista();
        renderSeccionesCalificaciones();
    }

    const clubInfo = obtenerClubDeAlumno(alumno);

    const profesorFirma = clubInfo?.profesor_nombre || alumno.profesor_nombre || 'Instructor Responsable del Taller';
    const cicloTexto = alumno.ciclo_asignado || clubInfo?.ciclo || 'Ciclo 2026-3 (Septiembre - Diciembre)';
    const grupoTexto = clubInfo?.grupo || alumno.grupo || 'Grupo A - Matutino';
    const fechaHoy = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });

    document.getElementById('dip-alumno-nombre').innerText = alumno.nombre;
    document.getElementById('dip-alumno-matricula').innerText = alumno.matricula || '2026-0001';
    document.getElementById('dip-alumno-carrera').innerText = alumno.carrera || 'Programa Educativo';
    document.getElementById('dip-club-nombre').innerText = clubInfo?.nombre || alumno.club_nombre || 'Taller Estudiantil';
    document.getElementById('dip-grupo').innerText = grupoTexto;
    document.getElementById('dip-ciclo').innerText = cicloTexto;
    document.getElementById('dip-asistencia').innerText = `${stats.asistenciasContadas} / ${stats.sesionesPredefinidas} sesiones (${stats.porcentajeCiclo}%)`;
    document.getElementById('dip-proyecto-info').innerText = `Rúbrica Acreditada: ${alumno.tipo_actividad || 'Proyecto Final'} ("${alumno.nombre_proyecto || 'Acreditado'}") — Calificación Final: ${califFinal}/100`;
    document.getElementById('dip-profesor-firma').innerText = profesorFirma;
    document.getElementById('dip-folio').innerText = folioCertificado;
    document.getElementById('dip-fecha').innerText = fechaHoy;

    const modal = document.getElementById('diploma-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function cerrarModalDiploma() {
    const modal = document.getElementById('diploma-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function irAPasoInscripcion(paso) {
    const step1 = document.getElementById('insc-step-1');
    const step2 = document.getElementById('insc-step-2');
    const step3 = document.getElementById('inscripcion-recibo');
    const ind1 = document.getElementById('step-ind-1');
    const ind2 = document.getElementById('step-ind-2');
    const ind3 = document.getElementById('step-ind-3');

    if (paso === 2) {
        const nombre = document.getElementById('insc-alumno-nombre').value.trim();
        const carrera = document.getElementById('insc-alumno-carrera').value.trim();
        const email = document.getElementById('insc-alumno-email').value.trim();
        const telefono = document.getElementById('insc-alumno-telefono').value.trim();
        if (!nombre || !carrera || !email || !telefono) {
            alert("Completa nombre, carrera, correo y teléfono para continuar al Paso 2.");
            return;
        }
    }

    if (step1) step1.classList.toggle('hidden', paso !== 1);
    if (step2) step2.classList.toggle('hidden', paso !== 2);
    if (step3) step3.classList.toggle('hidden', paso !== 3);

    const activoCls = 'badge-accent py-1.5 px-2 rounded-xl';
    const inactivoCls = 'bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-secondary)] py-1.5 px-2 rounded-xl';

    if (ind1) ind1.className = paso === 1 ? activoCls : inactivoCls;
    if (ind2) ind2.className = paso === 2 ? activoCls : inactivoCls;
    if (ind3) ind3.className = paso === 3 ? activoCls : inactivoCls;

    renderIcons();
}

function actualizarVistaPago() {
    const selectMetodo = document.getElementById('insc-metodo-pago');
    const contenedor = document.getElementById('detalle-pago-dinamico');
    const inputRef = document.getElementById('insc-referencia-pago');
    if (!selectMetodo || !contenedor) return;

    const metodo = selectMetodo.value;
    const folioAuto = 'UTTAB-' + Math.floor(100000 + Math.random() * 900000);

    if (metodo.includes('SPEI')) {
        if (inputRef) inputRef.value = folioAuto;
        contenedor.innerHTML = `
            <p class="text-indigo-300 font-bold">Datos de Referencia (Simulación SPEI — Sin cargo real):</p>
            <p><strong>Banco:</strong> BBVA México &nbsp;|&nbsp; <strong>CLABE:</strong> <span class="font-mono text-white">012790001184920315</span></p>
            <p><strong>Beneficiario:</strong> Patronato de Clubes Estudiantiles UTTAB</p>
            <p class="text-emerald-300 font-semibold">Referencia numérica asignada: <span class="font-mono">${folioAuto}</span></p>
        `;
    } else if (metodo.includes('Tarjeta')) {
        if (inputRef) inputRef.value = 'AUTH-' + Math.floor(1000 + Math.random() * 9000);
        contenedor.innerHTML = `
            <p class="text-indigo-300 font-bold mb-1.5">Terminal Simulada (Sin cargo real):</p>
            <div class="grid grid-cols-1 gap-2">
                <input type="text" maxlength="19" placeholder="4555 •••• •••• 8821" class="cm-input w-full px-2.5 py-1.5 text-[13px] font-mono">
                <div class="grid grid-cols-2 gap-2">
                    <input type="text" maxlength="5" placeholder="MM/AA (09/29)" class="cm-input w-full px-2.5 py-1.5 text-[13px] font-mono">
                    <input type="password" maxlength="3" placeholder="CVV (•••)" class="cm-input w-full px-2.5 py-1.5 text-[13px] font-mono">
                </div>
            </div>
        `;
    } else {
        const lineaCaptura = `${folioAuto}-2026`;
        if (inputRef) inputRef.value = lineaCaptura;
        contenedor.innerHTML = `
            <p class="text-indigo-300 font-bold">Línea de Captura Simulada (Caja Escolar — Sin cargo real):</p>
            <p class="font-mono text-sm font-extrabold text-white">${lineaCaptura}</p>
            <p class="text-[var(--text-muted)]">Folio académico de prueba para comprobar el flujo de inscripción.</p>
        `;
    }
}

async function abrirModalInscripcion(clubId, clubNombre) {
    document.getElementById('form-inscripcion-alumno').reset();
    document.getElementById('form-inscripcion-alumno').classList.remove('hidden');
    document.getElementById('insc-club-id').value = clubId;
    document.getElementById('insc-club-nombre').innerText = `Taller seleccionado: ${clubNombre}`;

    actualizarVistaPago();
    irAPasoInscripcion(1);

    const inputInscMat = document.getElementById('insc-alumno-matricula');
    inputInscMat.value = 'Calculando...';

    if (alumnoActual) {
        document.getElementById('insc-alumno-nombre').value = alumnoActual.nombre;
        document.getElementById('insc-alumno-carrera').value = alumnoActual.carrera;
        document.getElementById('insc-alumno-email').value = alumnoActual.email;
        document.getElementById('insc-alumno-telefono').value = alumnoActual.telefono;
    }

    const modal = document.getElementById('inscripcion-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();

    const matriculaConsecutiva = (alumnoActual && alumnoActual.matricula)
        ? alumnoActual.matricula
        : await obtenerSiguienteMatricula();
    inputInscMat.value = matriculaConsecutiva;
}

function cerrarModalInscripcion() {
    const modal = document.getElementById('inscripcion-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    irAPasoInscripcion(1);
}

function verComprobanteEnPortal() {
    cerrarModalInscripcion();
    switchTab('mi-inscripcion');
}

async function confirmarInscripcionAlumno(e) {
    e.preventDefault();
    const clubId = document.getElementById('insc-club-id').value;
    const club = allClubes.find(c => String(c.id) === String(clubId));
    if (!club) return;

    const nombre = document.getElementById('insc-alumno-nombre').value.trim();
    const matriculaFinal = document.getElementById('insc-alumno-matricula').value.trim();
    const carrera = document.getElementById('insc-alumno-carrera').value.trim();
    const email = document.getElementById('insc-alumno-email').value.trim();
    const telefono = document.getElementById('insc-alumno-telefono').value.trim();
    const metodoPago = document.getElementById('insc-metodo-pago').value;
    const referenciaPago = document.getElementById('insc-referencia-pago').value.trim();
    const folio = `CM-${Math.floor(100000 + Math.random() * 900000)}`;
    const fechaRegistro = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
    const cicloClub = club.ciclo || 'Ciclo 2026-3 (Septiembre - Diciembre)';
    const grupoClub = club.grupo || 'Grupo A - Matutino';
    const sesionesClub = Number(club.sesiones_predefinidas) || 16;

    const profe = allProfesores.find(p => p.nombre === club.profesor_nombre);
    const contactoProfe = profe
        ? `${profe.nombre} (${profe.email || 'Sin correo'} | Tel: ${profe.telefono || 'Coordinación'})`
        : `${club.profesor_nombre || 'Coordinación de Clubes'} (clubes.estudiantiles@universidad.edu.mx)`;

    const datosInscripcion = {
        nombre,
        matricula: matriculaFinal,
        carrera,
        email,
        telefono,
        club_id: club.id,
        club_nombre: club.nombre,
        grupo: grupoClub,
        ciclo_asignado: cicloClub,
        profesor_nombre: club.profesor_nombre || 'Instructor Asignado',
        folio_inscripcion: folio,
        metodo_pago: metodoPago,
        referencia_pago: referenciaPago,
        estatus_pago: 'Simulación Académica ($150.00 MXN)',
        estatus: 'Activo',
        sesiones_predefinidas: sesionesClub,
        sesiones_asistidas: 0,
        asistencia_porcentaje: 0,
        historial_asistencias: {},
        avance_formativo: 'En progreso - Avance constante',
        evidencia_aula: '',
        actividades_entregadas: 'Pendiente',
        calificacion_actividades: 0,
        tipo_actividad: '',
        nombre_proyecto: '',
        calificacion_proyecto: 0,
        calificacion_final: 0,
        estatus_evaluacion: 'En Curso',
        observaciones: `Inscrito en ${grupoClub} | ${cicloClub} (${sesionesClub} sesiones predefinidas) | Folio: ${folio}`
    };

    try {
        let socioIdGuardado = alumnoActual?.id || null;
        if (!socioIdGuardado) {
            const existente = buscarRegistroAlumnoExistente(email, nombre);
            if (existente) socioIdGuardado = existente.id;
        }

        if (socioIdGuardado) {
            await fetch(`/api/socios/${socioIdGuardado}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosInscripcion)
            });
            if (alumnoActual) {
                alumnoActual.id = socioIdGuardado;
                alumnoActual.matricula = matriculaFinal;
            }
            const roleBadge = document.getElementById('role-badge');
            if (roleBadge) roleBadge.innerText = `ALUMNO: ${matriculaFinal}`;
        } else {
            const res = await fetch('/api/socios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosInscripcion)
            });
            const data = await res.json();
            socioIdGuardado = data.id;
            if (alumnoActual) {
                alumnoActual.id = data.id;
                alumnoActual.matricula = matriculaFinal;
            }
        }

        await fetchAlumnos();

        const cupoRealActualizado = contarInscritosDeClub(club);
        await fetch(`/api/clubes/${clubId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...club, cupo_actual: cupoRealActualizado })
        });

        document.getElementById('form-inscripcion-alumno').classList.add('hidden');
        irAPasoInscripcion(3);
        document.getElementById('recibo-notificacion-msg').innerText =
            `Registro simulado guardado para ${email} / ${telefono} (sin cargo real).`;

        const htmlComprobante = `
            <div class="badge-warning rounded-xl px-3 py-2 text-[13px] font-semibold">
                <strong>Simulación Académica sin cargo real:</strong> Comprobante generado únicamente para fines escolares.
            </div>
            <div class="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span class="text-[var(--text-muted)]">Folio Oficial:</span>
                <span class="font-mono font-extrabold text-indigo-300">${folio}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Matrícula Asignada:</span>
                <span class="matricula-code">${matriculaFinal}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Alumno:</span>
                <span class="font-bold text-white">${nombre} (${carrera})</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Club y Grupo:</span>
                <span class="font-bold text-indigo-300">${club.nombre} — ${grupoClub}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Ciclo y Sesiones Predefinidas:</span>
                <span class="text-white font-semibold">${cicloClub} (${sesionesClub} sesiones)</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Requisitos de Diploma:</span>
                <span class="font-semibold text-emerald-300">≥ 80% Asistencia + Rúbrica Aprobada (≥ 70)</span>
            </div>
            <div class="flex justify-between">
                <span class="text-[var(--text-muted)]">Estado de Pago:</span>
                <span class="font-bold text-emerald-400">Simulación Académica ($150.00 MXN - ${metodoPago} / ${referenciaPago})</span>
            </div>
            <div class="pt-2 border-t border-[var(--border-subtle)]">
                <span class="text-[var(--text-muted)] block mb-1">Contacto Directo del Instructor:</span>
                <span class="font-semibold text-white">${contactoProfe}</span>
            </div>
        `;

        document.getElementById('recibo-detalle-box').innerHTML = htmlComprobante;

        document.getElementById('alumno-comprobante-container').innerHTML = `
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 mb-4">
                <div>
                    <span class="badge-success text-[13px] font-bold uppercase px-2.5 py-1 rounded-full">Inscripción Activa</span>
                    <h3 class="text-xl font-extrabold text-white mt-2">Comprobante de Inscripción — ${club.nombre}</h3>
                    <p class="text-[13px] text-[var(--text-muted)]">Emitido el ${fechaRegistro} | Simulación académica sin cargo real</p>
                </div>
                <div class="flex flex-wrap gap-2">
                    ${socioIdGuardado ? `<button type="button" onclick="generarYAbrirDiploma('${socioIdGuardado}')" class="cm-btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-1.5"><i data-lucide="award" class="w-4 h-4"></i> Ver Diploma / Certificado</button>` : ''}
                    <button type="button" onclick="window.print()" class="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                        <i data-lucide="printer" class="w-4 h-4"></i>
                        <span>Imprimir Comprobante</span>
                    </button>
                </div>
            </div>
            <div class="space-y-2.5 text-sm bg-[var(--bg-input)] p-5 rounded-2xl border border-[var(--border-subtle)]">
                ${htmlComprobante}
            </div>
        `;

        await fetchClubes();
        renderIcons();
    } catch (err) {
        console.error("Error al procesar inscripción:", err);
        alert("No se pudo completar la inscripción.");
    }
}

async function fetchProfesores() {
    try {
        const res = await fetch('/api/profesores');
        const data = await res.json();
        allProfesores = normalizarListaRespuesta(data);
        actualizarSelectoresDeProfesores();
        renderProfesores();
        renderDashboardInicio();
    } catch (err) {
        console.error("Error al cargar profesores:", err);
    }
}

function obtenerClubesDeProfesor(profesor) {
    return allClubes.filter(c =>
        String(c.profesor_id) === String(profesor.id) || c.profesor_nombre === profesor.nombre
    );
}

async function sincronizarResumenClubesProfesor(profesor) {
    const clubesActuales = obtenerClubesDeProfesor(profesor);
    const nombresClubes = clubesActuales.map(c => c.nombre).join(', ');
    const gruposClubes = clubesActuales.map(c => c.grupo || 'Grupo A - Matutino').join(', ');

    await fetch(`/api/profesores/${profesor.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...profesor,
            club_asignado: nombresClubes,
            grupo_asignado: gruposClubes
        })
    }).catch(err => console.warn("Error sincronizando profesor:", err));
}

function toggleGrupoPersonalizado() {
    const select = document.getElementById('asignar-grupo-select');
    const customInput = document.getElementById('asignar-grupo-custom');
    if (!select || !customInput) return;
    if (select.value === 'CUSTOM') {
        customInput.classList.remove('hidden');
        customInput.required = true;
        customInput.focus();
    } else {
        customInput.classList.add('hidden');
        customInput.required = false;
    }
}

function sincronizarGrupoAlSeleccionarClub() {
    const clubId = document.getElementById('asignar-club-select').value;
    const club = allClubes.find(c => String(c.id) === String(clubId));
    const selectGrupo = document.getElementById('asignar-grupo-select');
    const customInput = document.getElementById('asignar-grupo-custom');
    if (club && club.grupo && selectGrupo) {
        const existeOpcion = Array.from(selectGrupo.options).some(o => o.value === club.grupo);
        if (existeOpcion) {
            selectGrupo.value = club.grupo;
            if (customInput) customInput.classList.add('hidden');
        } else {
            selectGrupo.value = 'CUSTOM';
            if (customInput) {
                customInput.classList.remove('hidden');
                customInput.value = club.grupo;
            }
        }
    }
}

function prepararAsignacionProfesor(profId) {
    actualizarSelectoresDeProfesores();
    actualizarSelectoresDeClubes();
    const selectProf = document.getElementById('asignar-profesor-select');
    if (selectProf) {
        selectProf.value = String(profId);
    }
    const panel = document.getElementById('panel-asignacion-profesor');
    if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        panel.classList.add('ring-2', 'ring-indigo-400');
        setTimeout(() => panel.classList.remove('ring-2', 'ring-indigo-400'), 1800);
    }
}

async function asignarProfesorAClub(e) {
    e.preventDefault();
    const profId = document.getElementById('asignar-profesor-select').value;
    const clubId = document.getElementById('asignar-club-select').value;
    const selectGrupo = document.getElementById('asignar-grupo-select').value;
    const grupoSeleccionado = selectGrupo === 'CUSTOM'
        ? document.getElementById('asignar-grupo-custom').value.trim()
        : selectGrupo;

    const profesor = allProfesores.find(p => String(p.id) === String(profId));
    const club = allClubes.find(c => String(c.id) === String(clubId));
    if (!profesor || !club || !grupoSeleccionado) {
        alert("Selecciona un profesor, un club y un grupo válido.");
        return;
    }

    const profeAnteriorId = club.profesor_id;

    await fetch(`/api/clubes/${club.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...club,
            profesor_id: profesor.id,
            profesor_nombre: profesor.nombre,
            grupo: grupoSeleccionado
        })
    });

    club.profesor_id = profesor.id;
    club.profesor_nombre = profesor.nombre;
    club.grupo = grupoSeleccionado;

    if (profeAnteriorId && String(profeAnteriorId) !== String(profesor.id)) {
        const profeAnterior = allProfesores.find(p => String(p.id) === String(profeAnteriorId));
        if (profeAnterior) {
            await sincronizarResumenClubesProfesor(profeAnterior);
        }
    }

    await sincronizarResumenClubesProfesor(profesor);

    await Promise.all([fetchProfesores(), fetchClubes()]);
    actualizarSelectoresDeProfesores();
    actualizarSelectoresDeClubes();

    const banner = document.getElementById('asignacion-banner');
    if (banner) {
        banner.innerText = `Prof. ${profesor.nombre} asignado a "${club.nombre}" (${grupoSeleccionado}).`;
        banner.classList.remove('hidden');
        setTimeout(() => banner.classList.add('hidden'), 5000);
    }
}

async function quitarAsignacionProfesor() {
    const profId = document.getElementById('asignar-profesor-select').value;
    const clubIdSeleccionado = document.getElementById('asignar-club-select').value;
    if (!profId) {
        alert("Primero selecciona el profesor al que deseas quitarle la asignación.");
        return;
    }
    const profesor = allProfesores.find(p => String(p.id) === String(profId));
    if (!profesor) return;

    const clubesAsignados = obtenerClubesDeProfesor(profesor);
    const clubesALiberar = clubIdSeleccionado
        ? clubesAsignados.filter(c => String(c.id) === String(clubIdSeleccionado))
        : clubesAsignados;

    if (clubesALiberar.length === 0) {
        alert("El profesor seleccionado no está asignado a ese club.");
        return;
    }

    for (const c of clubesALiberar) {
        await fetch(`/api/clubes/${c.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...c,
                profesor_id: '',
                profesor_nombre: 'Sin asignar'
            })
        });
        c.profesor_id = '';
        c.profesor_nombre = 'Sin asignar';
    }

    await sincronizarResumenClubesProfesor(profesor);

    await Promise.all([fetchProfesores(), fetchClubes()]);
    actualizarSelectoresDeProfesores();
    actualizarSelectoresDeClubes();

    const banner = document.getElementById('asignacion-banner');
    if (banner) {
        banner.innerText = clubIdSeleccionado
            ? `Se liberó "${clubesALiberar[0].nombre}" de ${profesor.nombre}.`
            : `Se liberaron todas las asignaciones de ${profesor.nombre}.`;
        banner.classList.remove('hidden');
        setTimeout(() => banner.classList.add('hidden'), 4000);
    }
}

function renderProfesores() {
    actualizarSelectoresDeProfesores();
    actualizarSelectoresDeClubes();

    const tbody = document.getElementById('profesores-list');
    if (!tbody) return;
    const query = document.getElementById('global-search').value.toLowerCase();

    const filtered = allProfesores.filter(p => {
        const clubesDelProfe = obtenerClubesDeProfesor(p);
        const nombresClubes = clubesDelProfe.map(c => c.nombre.toLowerCase()).join(' ');
        return (p.nombre || '').toLowerCase().includes(query) ||
               (p.especialidad || '').toLowerCase().includes(query) ||
               nombresClubes.includes(query);
    });

    tbody.innerHTML = filtered.map(p => {
        const clubesDelProfe = obtenerClubesDeProfesor(p);
        const usuarioDocente = obtenerUsuarioProfesor(p);
        const tieneClave = Boolean(p.password && String(p.password).trim().length > 0);

        const asignacionTexto = clubesDelProfe.length > 0
            ? clubesDelProfe.map(c => `<span class="block text-white font-bold">${c.nombre} <span class="text-[var(--text-muted)] font-normal">(${c.grupo || 'Grupo A'})</span></span>`).join('')
            : `<span class="text-[var(--text-muted)]">Sin asignar</span>`;

        const estaAsignado = clubesDelProfe.length > 0;
        const estatusBadge = estaAsignado
            ? `<span class="badge-success px-2.5 py-0.5 rounded-full text-[13px] font-bold">Asignado (${clubesDelProfe.length})</span>`
            : `<span class="badge-warning px-2.5 py-0.5 rounded-full text-[13px] font-bold">Disponible</span>`;

        const tieneCV = Boolean(p.trayectoria && p.trayectoria.trim().length > 0);
        const btnCvLabel = tieneCV ? 'Ver/Editar CV' : 'Añadir CV';
        const btnCvStyle = tieneCV
            ? 'badge-accent hover:bg-indigo-500/25'
            : 'badge-warning hover:bg-amber-500/25';

        return `
        <tr class="transition-colors">
            <td class="px-5 py-4 font-mono text-[13px] text-[var(--text-muted)]">#${String(p.id).slice(0, 6)}</td>
            <td class="px-5 py-4 font-bold text-white">
                ${p.nombre}
                <span class="block text-[13px] text-[var(--text-muted)] font-normal">${p.email || 'Sin correo'} ${p.telefono ? `• ${p.telefono}` : ''}</span>
            </td>
            <td class="px-5 py-4 text-[13px]">
                <span class="font-mono font-bold text-indigo-300 block">${usuarioDocente}</span>
                <span class="text-[13px] ${tieneClave ? 'text-emerald-300' : 'text-amber-300'}">${tieneClave ? 'Clave configurada (•••)' : 'Sin clave'}</span>
            </td>
            <td class="px-5 py-4"><span class="badge-accent px-2.5 py-1 rounded-full text-[13px]">${p.especialidad || 'General'}</span></td>
            <td class="px-5 py-4 text-[13px]">${asignacionTexto}</td>
            <td class="px-5 py-4 text-[13px] space-y-1">
                ${estatusBadge}
                <span class="block text-[13px] text-[var(--text-muted)]">${p.disponibilidad || 'Horario abierto'}</span>
            </td>
            <td class="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                <button type="button" onclick="prepararAsignacionProfesor('${p.id}')" class="badge-success hover:bg-emerald-500/25 font-bold text-[13px] px-2.5 py-1.5 rounded-lg transition-all inline-flex items-center gap-1"><i data-lucide="link" class="w-3.5 h-3.5"></i> Asignar</button>
                <button type="button" onclick="openCvModal('${p.id}', ${!tieneCV})" class="font-bold text-[13px] px-2.5 py-1.5 rounded-lg transition-all inline-flex items-center gap-1 ${btnCvStyle}"><i data-lucide="file-text" class="w-3.5 h-3.5"></i> ${btnCvLabel}</button>
                <button type="button" onclick="deleteRecord('profesores', '${p.id}')" class="text-rose-400 hover:text-rose-300 font-bold text-[13px] bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 rounded-lg transition-all inline-flex items-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </td>
        </tr>
        `;
    }).join('');
    renderIcons();
}

function openCvModal(id, abrirEnEdicion = false) {
    const prof = allProfesores.find(p => String(p.id) === String(id));
    if (!prof) return;

    const usuarioDocente = obtenerUsuarioProfesor(prof);
    const clubesDelProfe = obtenerClubesDeProfesor(prof);
    const clubTexto = clubesDelProfe.length > 0
        ? clubesDelProfe.map(c => `${c.nombre} (${c.grupo || 'Grupo A'})`).join(', ')
        : 'No asignado actualmente a un club';

    const tieneCV = Boolean(prof.trayectoria && prof.trayectoria.trim().length > 0);

    document.getElementById('edit-cv-prof-id').value = prof.id;
    document.getElementById('cv-prof-nombre').innerText = prof.nombre;
    document.getElementById('cv-prof-esp').innerText = prof.especialidad || 'Especialidad no definida';
    const userVistaEl = document.getElementById('cv-prof-usuario-vista');
    if (userVistaEl) userVistaEl.innerText = usuarioDocente;
    document.getElementById('cv-prof-disp').innerText = prof.disponibilidad || 'Disponible (Horario abierto)';
    document.getElementById('cv-prof-club').innerText = clubTexto;
    document.getElementById('cv-prof-contacto').innerText = `${prof.email || 'Sin correo registrado'}  |  Tel: ${prof.telefono || 'Sin teléfono'}`;

    const linkEl = document.getElementById('cv-prof-link');
    if (prof.cv_url) {
        linkEl.href = prof.cv_url;
        linkEl.classList.remove('hidden');
    } else {
        linkEl.classList.add('hidden');
    }

    const trayectoriaEl = document.getElementById('cv-prof-trayectoria');
    const alertaSinCvEl = document.getElementById('cv-sin-registro-alerta');
    if (tieneCV) {
        trayectoriaEl.innerText = prof.trayectoria;
        trayectoriaEl.classList.remove('text-amber-300', 'italic');
        alertaSinCvEl.classList.add('hidden');
    } else {
        trayectoriaEl.innerText = 'Sin currículum o trayectoria registrada todavía.';
        trayectoriaEl.classList.add('text-amber-300', 'italic');
        alertaSinCvEl.classList.remove('hidden');
    }

    document.getElementById('edit-prof-usuario').value = usuarioDocente;
    document.getElementById('edit-prof-password').value = '';
    document.getElementById('edit-prof-especialidad').value = prof.especialidad || '';
    document.getElementById('edit-prof-disponibilidad').value = prof.disponibilidad || '';
    document.getElementById('edit-prof-telefono').value = prof.telefono || '';
    document.getElementById('edit-prof-email').value = prof.email || '';
    document.getElementById('edit-prof-cv-url').value = prof.cv_url || '';
    document.getElementById('edit-prof-trayectoria').value = prof.trayectoria || '';

    toggleModoEdicionCV(abrirEnEdicion);

    const modal = document.getElementById('cv-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function toggleModoEdicionCV(activar) {
    const viewMode = document.getElementById('cv-view-mode');
    const editForm = document.getElementById('cv-edit-form');
    if (!viewMode || !editForm) return;
    if (activar) {
        viewMode.classList.add('hidden');
        editForm.classList.remove('hidden');
    } else {
        editForm.classList.add('hidden');
        viewMode.classList.remove('hidden');
    }
}

async function guardarPerfilCVProfesor(e) {
    e.preventDefault();
    const profId = document.getElementById('edit-cv-prof-id').value;
    const prof = allProfesores.find(p => String(p.id) === String(profId));
    if (!prof) return;

    const nuevaClave = document.getElementById('edit-prof-password').value.trim();

    const actualizado = {
        ...prof,
        usuario: document.getElementById('edit-prof-usuario').value.trim(),
        password: nuevaClave ? nuevaClave : (prof.password || 'docente123'),
        especialidad: document.getElementById('edit-prof-especialidad').value.trim(),
        disponibilidad: document.getElementById('edit-prof-disponibilidad').value.trim() || 'Disponible',
        telefono: document.getElementById('edit-prof-telefono').value.trim(),
        email: document.getElementById('edit-prof-email').value.trim(),
        cv_url: document.getElementById('edit-prof-cv-url').value.trim(),
        trayectoria: document.getElementById('edit-prof-trayectoria').value.trim()
    };

    await fetch(`/api/profesores/${profId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actualizado)
    });

    await fetchProfesores();
    openCvModal(profId, false);
}

function closeCvModal() {
    const modal = document.getElementById('cv-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function saveProfesor(e) {
    e.preventDefault();
    const nombreVal = document.getElementById('prof-nombre').value.trim();
    const emailVal = document.getElementById('prof-email').value.trim();
    const dispInput = document.getElementById('prof-disponibilidad').value.trim();
    const trayInput = document.getElementById('prof-trayectoria').value.trim();
    const usuarioInput = document.getElementById('prof-usuario').value.trim();
    const passwordInput = document.getElementById('prof-password').value.trim();

    const usuarioAuto = obtenerUsuarioProfesor({ nombre: nombreVal, email: emailVal });

    const payload = {
        nombre: nombreVal,
        especialidad: document.getElementById('prof-especialidad').value.trim(),
        telefono: document.getElementById('prof-telefono').value.trim(),
        email: emailVal,
        usuario: usuarioInput || usuarioAuto,
        password: passwordInput || 'docente123',
        club_asignado: '',
        grupo_asignado: '',
        disponibilidad: dispInput || 'Disponible',
        trayectoria: trayInput
    };

    await fetch('/api/profesores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    e.target.reset();
    await fetchProfesores();
    actualizarSelectoresDeProfesores();
}

async function fetchAlumnos() {
    try {
        const res = await fetch('/api/socios');
        const data = await res.json();
        allSocios = normalizarListaRespuesta(data);
        renderAlumnos();
        renderClubes();
        renderDashboardInicio();

        const inputAdminMat = document.getElementById('alumno-matricula');
        if (inputAdminMat) {
            inputAdminMat.value = await obtenerSiguienteMatricula();
        }
    } catch (err) {
        console.error("Error al cargar alumnos:", err);
    }
}

function toggleMostrarHuerfanosAlumnos() {
    mostrarHuerfanosPendientes = !mostrarHuerfanosPendientes;
    renderAlumnos();
}

function renderAlumnos() {
    const tbody = document.getElementById('alumnos-list');
    if (!tbody) return;
    const query = document.getElementById('global-search').value.toLowerCase();

    const huerfanosPendientes = allSocios.filter(a => esAlumnoHuerfanoPendiente(a));
    const bannerEl = document.getElementById('alumnos-duplicados-banner');
    const textoBannerEl = document.getElementById('alumnos-duplicados-texto');
    const btnToggleEl = document.getElementById('btn-toggle-huerfanos');

    if (bannerEl && textoBannerEl && btnToggleEl) {
        if (huerfanosPendientes.length > 0 && !query) {
            bannerEl.classList.remove('hidden');
            textoBannerEl.innerText = mostrarHuerfanosPendientes
                ? `Mostrando ${huerfanosPendientes.length} registro(s) huérfano(s) sin club asignado.`
                : `Se ocultaron ${huerfanosPendientes.length} registro(s) pendiente(s) o duplicado(s) sin matrícula ni club.`;
            btnToggleEl.innerText = mostrarHuerfanosPendientes
                ? 'Ocultar huérfanos pendientes'
                : `Mostrar huérfanos (${huerfanosPendientes.length})`;
        } else {
            bannerEl.classList.add('hidden');
        }
    }

    const filtered = allSocios.filter(a => {
        const esHuerfano = esAlumnoHuerfanoPendiente(a);
        if (esHuerfano && !mostrarHuerfanosPendientes && !query) {
            return false;
        }
        return (a.nombre || '').toLowerCase().includes(query) ||
               (a.matricula && a.matricula.toLowerCase().includes(query)) ||
               (a.club_nombre && a.club_nombre.toLowerCase().includes(query)) ||
               (a.grupo && a.grupo.toLowerCase().includes(query));
    });

    tbody.innerHTML = filtered.map(a => {
        const clubInfo = obtenerClubDeAlumno(a);
        const nombreClub = clubInfo?.nombre || a.club_nombre || 'Sin Club';
        const grupoClub = clubInfo?.grupo || a.grupo || 'Grupo A - Matutino';
        const profClub = clubInfo?.profesor_nombre || a.profesor_nombre || 'Sin asignar';

        const stats = calcularEstadoAsistenciaAlumno(a);
        const califAct = Number(a.calificacion_actividades) || 0;
        const califProy = Number(a.calificacion_proyecto) || 0;
        const califFinal = Number(a.calificacion_final ?? califProy) || 0;
        const actividadesOk = a.actividades_entregadas && a.actividades_entregadas.startsWith('Sí');
        const aptoDiploma = stats.tieneDerechoProyecto && califFinal >= 70 && actividadesOk;

        const badgeAsist = stats.tieneDerechoProyecto ? 'badge-success' : 'badge-warning';

        let badgeDiploma = '';
        if (a.folio_diploma) {
            badgeDiploma = `<span class="badge-success px-2.5 py-1 rounded-full text-[13px] font-bold">Emitido (${a.folio_diploma})</span>`;
        } else if (aptoDiploma) {
            badgeDiploma = `<span class="badge-accent px-2.5 py-1 rounded-full text-[13px] font-bold">Listo para emitir</span>`;
        } else {
            badgeDiploma = `<span class="bg-[var(--bg-input)] text-[var(--text-muted)] px-2.5 py-1 rounded-full text-[13px] font-semibold">En proceso</span>`;
        }

        return `
        <tr class="transition-colors">
            <td class="px-5 py-4">
                <span class="matricula-code">${a.matricula || 'S/M'}</span>
            </td>
            <td class="px-5 py-4">
                <span class="font-bold text-white block">${a.nombre}</span>
                <span class="text-[13px] text-[var(--text-secondary)] block">${a.carrera || ''}</span>
                ${a.email ? `<span class="text-[13px] text-[var(--text-muted)] block">${a.email} ${a.telefono ? `• ${a.telefono}` : ''}</span>` : ''}
            </td>
            <td class="px-5 py-4 text-[13px]">
                <span class="text-indigo-300 font-bold block">${nombreClub}</span>
                <span class="text-[var(--text-secondary)] block">${grupoClub}</span>
                <span class="text-[var(--text-muted)] text-[13px] block">Docente: ${profClub}</span>
            </td>
            <td class="px-5 py-4">
                <span class="px-2.5 py-1 rounded-full text-[13px] font-bold ${badgeAsist}">
                    ${stats.asistenciasContadas} / ${stats.sesionesPredefinidas} (${stats.porcentajeCiclo}%)
                </span>
            </td>
            <td class="px-5 py-4 text-[13px]">
                ${(califAct > 0 || califProy > 0 || califFinal > 0)
                    ? `<span class="font-mono font-bold text-white block">${califFinal}/100</span>
                       <span class="text-[13px] text-[var(--text-muted)] block">Act: ${califAct} • Cierre: ${califProy}</span>`
                    : `<span class="text-[var(--text-muted)]">Pendiente</span>`}
            </td>
            <td class="px-5 py-4">
                ${badgeDiploma}
            </td>
            <td class="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                <button type="button" onclick="abrirModalEvalProyecto('${a.id}')" class="badge-accent hover:bg-indigo-500/25 font-bold text-[13px] px-2.5 py-1.5 rounded-lg transition-all inline-flex items-center gap-1"><i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i> Evaluar</button>
                ${aptoDiploma ? `<button type="button" onclick="generarYAbrirDiploma('${a.id}')" class="cm-btn-primary text-[13px] px-2.5 py-1.5 inline-flex items-center gap-1"><i data-lucide="award" class="w-3.5 h-3.5"></i> Diploma</button>` : ''}
                <button type="button" onclick="deleteRecord('socios', '${a.id}')" class="text-rose-400 hover:text-rose-300 font-bold text-[13px] bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 rounded-lg transition-all inline-flex items-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </td>
        </tr>
        `;
    }).join('');
    renderIcons();
}

async function saveAlumno(e) {
    e.preventDefault();
    const clubId = document.getElementById('alumno-club-select').value;
    const club = allClubes.find(c => String(c.id) === String(clubId));
    if (!club) {
        alert("Selecciona un club para inscribir al alumno.");
        return;
    }

    const matriculaConsecutiva = await obtenerSiguienteMatricula();
    const sesionesClub = Number(club.sesiones_predefinidas) || 16;

    const payload = {
        nombre: document.getElementById('alumno-nombre').value.trim(),
        matricula: matriculaConsecutiva,
        carrera: document.getElementById('alumno-carrera').value.trim(),
        club_id: club.id,
        club_nombre: club.nombre,
        grupo: club.grupo || 'Grupo A - Matutino',
        ciclo_asignado: club.ciclo || 'Ciclo 2026-3 (Septiembre - Diciembre)',
        profesor_nombre: club.profesor_nombre || 'Sin asignar',
        estatus: 'Activo',
        sesiones_predefinidas: sesionesClub,
        sesiones_asistidas: 0,
        asistencia_porcentaje: 0,
        historial_asistencias: {},
        avance_formativo: 'En progreso - Avance constante',
        evidencia_aula: '',
        actividades_entregadas: 'Pendiente',
        calificacion_actividades: 0,
        tipo_actividad: '',
        nombre_proyecto: '',
        calificacion_proyecto: 0,
        calificacion_final: 0,
        estatus_evaluacion: 'En Curso',
        observaciones: ''
    };

    await fetch('/api/socios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    e.target.reset();
    await fetchAlumnos();

    const cupoRealActualizado = contarInscritosDeClub(club);
    await fetch(`/api/clubes/${club.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...club, cupo_actual: cupoRealActualizado })
    });
    await fetchClubes();
}

function actualizarSesionesPorDuracion() {
    const durSelect = document.getElementById('club-duracion');
    const sesInput = document.getElementById('club-sesiones');
    if (durSelect && sesInput) {
        sesInput.value = durSelect.value;
    }
}

function openCreateModal() {
    if (userRole !== 'admin') return;
    actualizarSelectoresDeProfesores();
    document.getElementById('club-form').reset();
    document.getElementById('club-id').value = '';
    const portadaDefecto = 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80';
    document.getElementById('club-imagen').value = portadaDefecto;
    document.getElementById('club-grupo').value = 'Grupo A - Matutino';
    document.getElementById('club-ciclo').value = 'Ciclo 2026-3 (Septiembre - Diciembre)';
    document.getElementById('club-duracion').value = '16';
    document.getElementById('club-sesiones').value = '16';
    document.getElementById('club-cupo').value = '30';
    document.getElementById('modal-title').innerText = 'Crear Nuevo Club';
    sincronizarGaleriaPortadaPorUrl(portadaDefecto);
    pasoClubActual = 1;
    irAPasoClub(1);

    const modal = document.getElementById('club-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function editClub(id) {
    if (userRole !== 'admin') return;
    actualizarSelectoresDeProfesores();
    const club = allClubes.find(c => String(c.id) === String(id));
    if (!club) return;

    const portadaActual = club.imagen_url || 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80';
    const sesionesVal = String(Number(club.sesiones_predefinidas) || 16);

    document.getElementById('club-id').value = club.id;
    document.getElementById('club-nombre').value = club.nombre;
    document.getElementById('club-categoria').value = normalizarCategoria(club.categoria);
    document.getElementById('club-grupo').value = club.grupo || 'Grupo A - Matutino';
    document.getElementById('club-ciclo').value = club.ciclo || 'Ciclo 2026-3 (Septiembre - Diciembre)';

    const durSelect = document.getElementById('club-duracion');
    if (durSelect && Array.from(durSelect.options).some(o => o.value === sesionesVal)) {
        durSelect.value = sesionesVal;
    }
    document.getElementById('club-sesiones').value = sesionesVal;

    document.getElementById('club-horario').value = club.horario || '';
    document.getElementById('club-cupo').value = club.cupo_limite || 30;
    document.getElementById('club-imagen').value = portadaActual;
    sincronizarGaleriaPortadaPorUrl(portadaActual);

    const selectProf = document.getElementById('club-profesor');
    if (club.profesor_id && Array.from(selectProf.options).some(o => String(o.value) === String(club.profesor_id))) {
        selectProf.value = club.profesor_id;
    } else if (club.profesor_nombre && club.profesor_nombre !== 'Sin asignar') {
        const matchByName = allProfesores.find(p => p.nombre === club.profesor_nombre);
        selectProf.value = matchByName ? matchByName.id : '';
    } else {
        selectProf.value = '';
    }

    document.getElementById('club-inicio').value = club.fecha_inicio || '';
    document.getElementById('club-fin').value = club.fecha_fin || '';
    document.getElementById('club-descripcion').value = club.descripcion || '';
    document.getElementById('club-requisitos').value = club.requisitos || '';
    document.getElementById('modal-title').innerText = 'Editar Club';

    pasoClubActual = 1;
    irAPasoClub(1);

    const modal = document.getElementById('club-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
}

function closeModal() {
    const modal = document.getElementById('club-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function saveClub(e) {
    e.preventDefault();
    if (userRole !== 'admin') return;

    const id = document.getElementById('club-id').value;
    const selectProf = document.getElementById('club-profesor');
    const profesorId = selectProf.value;
    const profesorObj = allProfesores.find(p => String(p.id) === String(profesorId));
    const profesorNombre = profesorObj ? profesorObj.nombre : 'Sin asignar';
    const grupoSeleccionado = document.getElementById('club-grupo').value;
    const nombreClub = document.getElementById('club-nombre').value.trim();
    const sesionesPredefinidas = Math.max(1, Number(document.getElementById('club-sesiones').value) || 16);

    const payload = {
        nombre: nombreClub,
        categoria: document.getElementById('club-categoria').value,
        grupo: grupoSeleccionado,
        ciclo: document.getElementById('club-ciclo').value,
        sesiones_predefinidas: sesionesPredefinidas,
        horario: document.getElementById('club-horario').value.trim(),
        cupo_limite: Number(document.getElementById('club-cupo').value) || 30,
        imagen_url: document.getElementById('club-imagen').value.trim() || 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80',
        profesor_id: profesorId || '',
        profesor_nombre: profesorNombre,
        fecha_inicio: document.getElementById('club-inicio').value,
        fecha_fin: document.getElementById('club-fin').value,
        descripcion: document.getElementById('club-descripcion').value.trim(),
        requisitos: document.getElementById('club-requisitos').value.trim()
    };

    const clubAnterior = id ? allClubes.find(c => String(c.id) === String(id)) : null;

    if (id) {
        await fetch(`/api/clubes/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } else {
        await fetch('/api/clubes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, cupo_actual: 0 })
        });
    }

    closeModal();
    await fetchClubes();

    if (profesorObj) {
        await sincronizarResumenClubesProfesor(profesorObj);
    }
    if (clubAnterior && clubAnterior.profesor_id && String(clubAnterior.profesor_id) !== String(profesorId)) {
        const profAnterior = allProfesores.find(p => String(p.id) === String(clubAnterior.profesor_id));
        if (profAnterior) await sincronizarResumenClubesProfesor(profAnterior);
    }
    await fetchProfesores();
}

async function deleteRecord(endpoint, id) {
    if (endpoint === 'clubes' && userRole !== 'admin') return;
    if (!confirm("¿Estás seguro de eliminar este registro permanentemente de la base de datos?")) return;

    await fetch(`/api/${endpoint}/${id}`, { method: 'DELETE' });

    if (endpoint === 'clubes') await fetchClubes();
    if (endpoint === 'profesores') await fetchProfesores();
    if (endpoint === 'socios') await fetchAlumnos();
}

function filterCategory(category, btnElement) {
    selectedCategory = category;
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.classList.remove('bg-indigo-600', 'text-white');
        btn.classList.add('bg-[var(--bg-surface)]', 'text-[var(--text-secondary)]', 'border', 'border-[var(--border-subtle)]');
    });
    if (btnElement) {
        btnElement.classList.remove('bg-[var(--bg-surface)]', 'text-[var(--text-secondary)]', 'border', 'border-[var(--border-subtle)]');
        btnElement.classList.add('bg-indigo-600', 'text-white');
    }
    renderClubes();
}

function filterCurrentTab() {
    if (currentTab === 'inicio') renderDashboardInicio();
    if (currentTab === 'clubes') renderClubes();
    if (currentTab === 'grupos') renderTablaPaseLista();
    if (currentTab === 'calificaciones') renderSeccionesCalificaciones();
    if (currentTab === 'profesores') renderProfesores();
    if (currentTab === 'alumnos') renderAlumnos();
}

function logout() {
    userRole = 'admin';
    loginMode = 'admin';
    profesorActual = null;
    alumnoActual = null;
    asistenciaBorrador = {};
    menuAbiertoClubId = null;
    document.getElementById('login-form').reset();
    document.getElementById('login-error').innerText = '';
    seleccionarModoLogin('admin');
    document.getElementById('dashboard-screen').classList.add('hidden');
    document.getElementById('login-screen').classList.remove('hidden');
}
