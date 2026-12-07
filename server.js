const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Conexión opcional a Firebase Firestore ---
let db = null;
try {
  const admin = require('firebase-admin');
  let credential = null;

  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    credential = admin.credential.cert(parsed);
  } else {
    const keyPath = path.join(__dirname, 'serviceAccountKey.json');
    if (fs.existsSync(keyPath)) {
      const parsed = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
      credential = admin.credential.cert(parsed);
    }
  }

  if (credential) {
    if (!admin.apps.length) {
      admin.initializeApp({ credential });
    }
    db = admin.firestore();
    console.log('Conectado a Firebase Firestore.');
  } else {
    console.log('Sin credenciales de Firebase en servidor; usando respaldo en memoria.');
  }
} catch (err) {
  console.warn('No se inicializó firebase-admin, usando respaldo en memoria:', err.message);
}

// Respaldo en memoria si no hay Firestore configurado
const memoria = {
  clubes: [],
  profesores: [],
  socios: []
};

function normalizarColeccion(nombre) {
  if (nombre === 'clubes') return 'clubes';
  if (nombre === 'profesores') return 'profesores';
  if (nombre === 'socios') return 'socios';
  return null;
}

async function listarDocumentos(col) {
  if (db) {
    const snap = await db.collection(col).get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
  return memoria[col];
}

async function crearDocumento(col, data) {
  if (db) {
    const ref = await db.collection(col).add(data);
    return ref.id;
  }
  const id = String(Date.now()) + '_' + Math.floor(Math.random() * 1000);
  memoria[col].push({ id, ...data });
  return id;
}

async function actualizarDocumento(col, id, data) {
  if (db) {
    await db.collection(col).doc(String(id)).set(data, { merge: true });
    return;
  }
  const idx = memoria[col].findIndex(item => String(item.id) === String(id));
  if (idx !== -1) {
    memoria[col][idx] = { ...memoria[col][idx], ...data, id: memoria[col][idx].id };
  }
}

async function eliminarDocumento(col, id) {
  if (db) {
    await db.collection(col).doc(String(id)).delete();
    return;
  }
  memoria[col] = memoria[col].filter(item => String(item.id) !== String(id));
}

// --- Ruta de inicio de sesión de Administrador ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASS || 'admin123';

  if (username === adminUser && password === adminPass) {
    return res.json({ success: true, role: 'admin', user: username });
  }

  return res.status(401).json({
    success: false,
    message: 'Usuario o contraseña incorrectos.'
  });
});

// --- Siguiente matrícula consecutiva para socios/alumnos ---
app.get('/api/socios/siguiente-matricula', async (req, res) => {
  try {
    const anio = new Date().getFullYear();
    const socios = await listarDocumentos('socios');
    let maxConsecutivo = 0;

    socios.forEach(s => {
      const mat = String(s.matricula || '');
      const match = mat.match(new RegExp(`^${anio}-(\\d+)$`));
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxConsecutivo) maxConsecutivo = num;
      }
    });

    const siguiente = String(maxConsecutivo + 1).padStart(4, '0');
    res.json({ matricula: `${anio}-${siguiente}` });
  } catch (err) {
    res.status(500).json({ error: 'No se pudo calcular la siguiente matrícula.' });
  }
});

// --- Rutas CRUD genéricas para clubes, profesores y socios ---
app.get('/api/:coleccion', async (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });

  try {
    const items = await listarDocumentos(col);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener registros' });
  }
});

app.post('/api/:coleccion', async (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });

  try {
    const id = await crearDocumento(col, req.body || {});
    res.status(201).json({ success: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Error al crear registro' });
  }
});

app.put('/api/:coleccion/:id', async (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });

  try {
    await actualizarDocumento(col, req.params.id, req.body || {});
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar registro' });
  }
});

app.delete('/api/:coleccion/:id', async (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });

  try {
    await eliminarDocumento(col, req.params.id);
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar registro' });
  }
});

// --- Fallback para SPA ---
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor de ClubManagerWeb corriendo en http://localhost:${PORT}`);
});
