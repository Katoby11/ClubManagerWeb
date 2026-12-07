const express = require('express');
const cors = require('cors');
const path = require('path');

try {
  require('dotenv').config();
} catch (_) {}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const memoria = {
  clubes: [],
  profesores: [],
  socios: []
};

function normalizarColeccion(nombre) {
  if (['clubes', 'profesores', 'socios'].includes(nombre)) return nombre;
  return null;
}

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

app.get('/api/socios/siguiente-matricula', (req, res) => {
  const anio = new Date().getFullYear();
  let maxConsecutivo = 0;

  memoria.socios.forEach(s => {
    const match = String(s.matricula || '').match(new RegExp(`^${anio}-(\\d+)$`));
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxConsecutivo) maxConsecutivo = num;
    }
  });

  const siguiente = String(maxConsecutivo + 1).padStart(4, '0');
  res.json({ matricula: `${anio}-${siguiente}` });
});

app.get('/api/:coleccion', (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });
  res.json(memoria[col]);
});

app.post('/api/:coleccion', (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });
  const id = String(Date.now()) + '_' + Math.floor(Math.random() * 1000);
  memoria[col].push({ id, ...(req.body || {}) });
  res.status(201).json({ success: true, id });
});

app.put('/api/:coleccion/:id', (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });
  const idx = memoria[col].findIndex(item => String(item.id) === String(req.params.id));
  if (idx !== -1) {
    memoria[col][idx] = { ...memoria[col][idx], ...(req.body || {}), id: memoria[col][idx].id };
  }
  res.json({ success: true, id: req.params.id });
});

app.delete('/api/:coleccion/:id', (req, res) => {
  const col = normalizarColeccion(req.params.coleccion);
  if (!col) return res.status(404).json({ error: 'Colección no encontrada' });
  memoria[col] = memoria[col].filter(item => String(item.id) !== String(req.params.id));
  res.json({ success: true, id: req.params.id });
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor de ClubManagerWeb corriendo en http://localhost:${PORT}`);
});
