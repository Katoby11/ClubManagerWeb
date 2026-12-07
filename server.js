const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'clubmanagerweb';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const COLECCIONES_VALIDAS = ['clubes', 'profesores', 'socios'];

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fsVal) {
  if (!fsVal || typeof fsVal !== 'object') return null;
  if ('stringValue' in fsVal) return fsVal.stringValue;
  if ('integerValue' in fsVal) return Number(fsVal.integerValue);
  if ('doubleValue' in fsVal) return Number(fsVal.doubleValue);
  if ('booleanValue' in fsVal) return fsVal.booleanValue;
  if ('nullValue' in fsVal) return null;
  if ('arrayValue' in fsVal) {
    const arr = fsVal.arrayValue.values || [];
    return arr.map(fromFirestoreValue);
  }
  if ('mapValue' in fsVal) {
    const obj = {};
    const fields = fsVal.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function docToObject(doc) {
  const parts = (doc.name || '').split('/');
  const id = parts[parts.length - 1];
  const data = {};
  const fields = doc.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    data[k] = fromFirestoreValue(v);
  }
  return { id, ...data, ...(data.id ? {} : { id }) };
}

async function listarDocumentos(col) {
  const url = `${FIRESTORE_BASE}/${col}?pageSize=500`;
  const resp = await fetch(url);
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore GET ${col} (${resp.status}): ${errText}`);
  }
  const json = await resp.json();
  return (json.documents || []).map(docToObject);
}

async function crearDocumento(col, data) {
  const url = `${FIRESTORE_BASE}/${col}`;
  const body = {
    fields: Object.fromEntries(
      Object.entries(data || {}).map(([k, v]) => [k, toFirestoreValue(v)])
    )
  };
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore POST ${col} (${resp.status}): ${errText}`);
  }
  const created = await resp.json();
  const parts = (created.name || '').split('/');
  const id = parts[parts.length - 1];

  // Guardar también el campo id si no venía
  if (id && !data.id) {
    await actualizarDocumento(col, id, { id });
  }
  return id;
}

async function actualizarDocumento(col, id, data) {
  const entries = Object.entries(data || {});
  const params = entries.map(([k]) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const url = `${FIRESTORE_BASE}/${col}/${encodeURIComponent(id)}${params ? `?${params}` : ''}`;
  const body = {
    fields: Object.fromEntries(entries.map(([k, v]) => [k, toFirestoreValue(v)]))
  };
  const resp = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore PATCH ${col}/${id} (${resp.status}): ${errText}`);
  }
}

async function eliminarDocumento(col, id) {
  const url = `${FIRESTORE_BASE}/${col}/${encodeURIComponent(id)}`;
  const resp = await fetch(url, { method: 'DELETE' });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore DELETE ${col}/${id} (${resp.status}): ${errText}`);
  }
}

// Login de Administrador (por defecto admin / admin123, configurable en Render)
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

// Siguiente matrícula consecutiva desde Firestore (socios)
app.get('/api/socios/siguiente-matricula', async (req, res) => {
  try {
    const anio = new Date().getFullYear();
    const socios = await listarDocumentos('socios');
    let maxConsecutivo = 0;

    socios.forEach(s => {
      const match = String(s.matricula || '').match(new RegExp(`^${anio}-(\\d+)$`));
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxConsecutivo) maxConsecutivo = num;
      }
    });

    const siguiente = String(maxConsecutivo + 1).padStart(4, '0');
    res.json({ matricula: `${anio}-${siguiente}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'No se pudo calcular la siguiente matrícula.' });
  }
});

app.get('/api/:coleccion', async (req, res) => {
  const col = req.params.coleccion;
  if (!COLECCIONES_VALIDAS.includes(col)) {
    return res.status(404).json({ error: 'Colección no encontrada' });
  }
  try {
    const docs = await listarDocumentos(col);
    res.json(docs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar Firestore' });
  }
});

app.post('/api/:coleccion', async (req, res) => {
  const col = req.params.coleccion;
  if (!COLECCIONES_VALIDAS.includes(col)) {
    return res.status(404).json({ error: 'Colección no encontrada' });
  }
  try {
    const id = await crearDocumento(col, req.body || {});
    res.status(201).json({ success: true, id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al guardar en Firestore' });
  }
});

app.put('/api/:coleccion/:id', async (req, res) => {
  const col = req.params.coleccion;
  if (!COLECCIONES_VALIDAS.includes(col)) {
    return res.status(404).json({ error: 'Colección no encontrada' });
  }
  try {
    await actualizarDocumento(col, req.params.id, req.body || {});
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar en Firestore' });
  }
});

app.delete('/api/:coleccion/:id', async (req, res) => {
  const col = req.params.coleccion;
  if (!COLECCIONES_VALIDAS.includes(col)) {
    return res.status(404).json({ error: 'Colección no encontrada' });
  }
  try {
    await eliminarDocumento(col, req.params.id);
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar en Firestore' });
  }
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor de ClubManagerWeb corriendo en http://localhost:${PORT}`);
});
