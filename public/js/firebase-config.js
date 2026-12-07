import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Credenciales de Firebase Firestore
const firebaseConfig = {
    apiKey: "AIzaSyD-ba0pM4kchcV8u4Ksp6H0f4pQ8pFGLuU",
    authDomain: "clubmanagerweb.firebaseapp.com",
    projectId: "clubmanagerweb",
    storageBucket: "clubmanagerweb.firebasestorage.app",
    messagingSenderId: "908882328539",
    appId: "1:908882328539:web:8e34d448f3d85d226e0a7e",
    measurementId: "G-1YTV927Q57"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Calcular la siguiente matrícula consecutiva consultando directamente la colección 'socios' en Firestore
async function calcularSiguienteMatriculaEnFirestore() {
    const prefijo = `${new Date().getFullYear()}-`;
    let maxConsecutivo = 0;
    try {
        const snapshot = await getDocs(collection(db, "socios"));
        snapshot.docs.forEach((docSnap) => {
            const data = docSnap.data();
            const mat = String(data.matricula || "").trim();
            if (mat.startsWith(prefijo)) {
                const num = parseInt(mat.replace(prefijo, ""), 10);
                if (!isNaN(num) && num > maxConsecutivo) {
                    maxConsecutivo = num;
                }
            }
        });
        if (maxConsecutivo === 0 && snapshot.size > 0) {
            maxConsecutivo = snapshot.size;
        }
    } catch (e) {
        console.error("Error leyendo matrículas en Firestore:", e);
    }
    return `${prefijo}${String(maxConsecutivo + 1).padStart(4, "0")}`;
}

// Interceptor de peticiones /api/ hacia Firebase Firestore
const originalFetch = window.fetch;
window.fetch = async function (url, options = {}) {
    if (typeof url === "string" && url.startsWith("/api/")) {
        const method = (options.method || "GET").toUpperCase();
        const body = options.body ? JSON.parse(options.body) : {};
        const urlSinQuery = url.split("?")[0];
        const partes = urlSinQuery.split("/");
        const coleccion = partes[2];
        const id = partes[3];

        try {
            // 1. Login de administrador (acceso exclusivo admin)
            if (coleccion === "login" && method === "POST") {
                const usuarioIngresado = String(body.username || "").trim().toLowerCase();
                const passIngresada = String(body.password || "");

                if (usuarioIngresado === "admin_java" && passIngresada === "1234") {
                    return new Response(
                        JSON.stringify({
                            success: true,
                            role: "admin",
                            user: { username: "admin_java" }
                        }),
                        { status: 200 }
                    );
                }

                return new Response(
                    JSON.stringify({
                        success: false,
                        message: "Usuario o contraseña de administrador incorrectos."
                    }),
                    { status: 401 }
                );
            }

            // 2. Generador automático y consecutivo de matrículas
            if (coleccion === "socios" && id === "siguiente-matricula" && method === "GET") {
                const matricula = await calcularSiguienteMatriculaEnFirestore();
                return new Response(JSON.stringify({ matricula }), { status: 200 });
            }

            // 3. Actualización de socios / alumnos
            if (coleccion === "socios" && method === "PUT" && id) {
                const datosSocio = { ...body };
                delete datosSocio.id;
                await updateDoc(doc(db, "socios", id), datosSocio);
                return new Response(JSON.stringify({ success: true }), { status: 200 });
            }

            // 4. Mapeo de alumnos con evaluaciones
            if (coleccion === "alumnos-evaluaciones" && method === "GET") {
                const snapshot = await getDocs(collection(db, "socios"));
                const datos = snapshot.docs.map((d) => {
                    const data = d.data();
                    return {
                        ...data,
                        id: d.id,
                        inscripcion_id: d.id,
                        nombre: data.nombre || "Sin nombre",
                        matricula: data.matricula || "S/M",
                        carrera: data.carrera || "General",
                        club_nombre: data.club_nombre || "Sin Club Asignado",
                        grupo: data.grupo || "Grupo A - Matutino",
                        asistencia_porcentaje: data.asistencia_porcentaje ?? 0,
                        calificacion_proyecto: data.calificacion_proyecto ?? 0,
                        estatus_evaluacion: data.estatus_evaluacion || "En Curso",
                        observaciones: data.observaciones || ""
                    };
                });
                return new Response(JSON.stringify(datos), { status: 200 });
            }

            // 5. Lectura general de colecciones (clubes, profesores, socios)
            if (method === "GET") {
                const snapshot = await getDocs(collection(db, coleccion));
                const datos = snapshot.docs.map((d) => {
                    const data = d.data();
                    if (coleccion === "clubes") {
                        return {
                            id: d.id,
                            ...data,
                            cupo_actual: Number(data.cupo_actual) || 0,
                            cupo_limite: Number(data.cupo_limite) || 30
                        };
                    }
                    return { id: d.id, ...data };
                });
                return new Response(JSON.stringify(datos), { status: 200 });
            }

            // 6. Creación de documentos en Firestore
            if (method === "POST") {
                if (coleccion === "clubes") {
                    body.cupo_actual = Number(body.cupo_actual) || 0;
                    body.cupo_limite = Number(body.cupo_limite) || 30;
                    if (!body.imagen_url || !body.imagen_url.startsWith("http")) {
                        body.imagen_url = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80";
                    }
                }
                if (coleccion === "profesores") {
                    body.password = body.password && String(body.password).trim()
                        ? String(body.password).trim()
                        : "docente123";
                }
                const docRef = await addDoc(collection(db, coleccion), body);
                return new Response(JSON.stringify({ success: true, id: docRef.id }), { status: 200 });
            }

            // 7. Actualización de documentos existentes en Firestore (clubes, profesores y cambio de clave)
            if (method === "PUT" && id) {
                if (coleccion === "clubes") {
                    body.cupo_actual = Number(body.cupo_actual) || 0;
                    body.cupo_limite = Number(body.cupo_limite) || 30;
                }
                const datosActualizar = { ...body };
                delete datosActualizar.id;
                await updateDoc(doc(db, coleccion, id), datosActualizar);
                return new Response(JSON.stringify({ success: true }), { status: 200 });
            }

            // 8. Eliminación de documentos en Firestore
            if (method === "DELETE" && id) {
                await deleteDoc(doc(db, coleccion, id));
                return new Response(JSON.stringify({ success: true }), { status: 200 });
            }
        } catch (error) {
            console.error("Error en petición a Firebase Firestore:", error);
            return new Response(JSON.stringify({ success: false, error: error.message }), { status: 500 });
        }
    }

    return originalFetch(url, options);
};

// Función auxiliar opcional para precargar datos iniciales desde consola si la BD está vacía
window.cargarDatosInicialesEnNube = async function () {
    const clubesIniciales = [
        {
            nombre: "Club de Robótica",
            categoria: "Académico",
            horario: "Martes y Jueves 16:00 - 18:00",
            cupo_limite: 25,
            cupo_actual: 0,
            profesor_nombre: "Ing. Roberto Méndez",
            descripcion: "Diseño y programación de sistemas embebidos y robots autónomos para competencias universitarias.",
            imagen_url: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=600&q=80"
        },
        {
            nombre: "Fútbol Estudiantil",
            categoria: "Deportes",
            horario: "Lunes y Miércoles 16:00 - 18:00",
            cupo_limite: 30,
            cupo_actual: 0,
            profesor_nombre: "Lic. Carlos Hernández",
            descripcion: "Entrenamiento físico, técnica en cancha y preparación para torneos interuniversitarios.",
            imagen_url: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=600&q=80"
        },
        {
            nombre: "Taller de Teatro y Oratoria",
            categoria: "Cultural",
            horario: "Viernes 12:00 - 15:00",
            cupo_limite: 20,
            cupo_actual: 0,
            profesor_nombre: "Mtra. Elena Morales",
            descripcion: "Desarrollo de expresión escénica, dominio del público y montaje de obras teatrales.",
            imagen_url: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=600&q=80"
        }
    ];

    try {
        for (const club of clubesIniciales) {
            await addDoc(collection(db, "clubes"), club);
        }
        alert("Datos iniciales cargados en Firebase Firestore.");
        location.reload();
    } catch (error) {
        alert("Error al precargar los datos: " + error.message);
    }
};

export { db, collection, getDocs, addDoc, updateDoc, deleteDoc, doc };
