import express from 'express';
import { db } from '../db.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();

// configuración multer
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

// Obtener todos los productos
router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM productos ORDER BY id DESC');
  res.json(rows);
});

// Obtener producto por id
router.get('/:id', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'No existe' });
  res.json(rows[0]);
});

// Agregar producto (con imagen multipart/form-data)
router.post('/', upload.single('imagen'), async (req, res) => {
  try {
    const { nombre, descripcion, precio } = req.body;
    let imagenPath = null;
    if (req.file) {
      imagenPath = `/uploads/${req.file.filename}`;
    } else if (req.body.imagenUrl) {
      imagenPath = req.body.imagenUrl;
    }
    if (!nombre || !precio) return res.status(400).json({ error: 'Faltan datos' });

    await db.query(
      'INSERT INTO productos (nombre, descripcion, precio, imagen) VALUES (?, ?, ?, ?)',
      [nombre, descripcion || '', precio, imagenPath]
    );
    res.json({ message: 'Producto agregado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al guardar producto' });
  }
});

// Editar producto (mantener imagen si no se sube nueva)
router.put('/:id', upload.single('imagen'), async (req, res) => {
  const { nombre, descripcion, precio, imagenUrl } = req.body;
  const fields = [];
  const values = [];

  if (nombre) { fields.push('nombre = ?'); values.push(nombre); }
  if (descripcion) { fields.push('descripcion = ?'); values.push(descripcion); }
  if (precio) { fields.push('precio = ?'); values.push(precio); }

  if (req.file) {
    const imagenPath = `/uploads/${req.file.filename}`;
    fields.push('imagen = ?'); values.push(imagenPath);
  } else if (imagenUrl) {
    fields.push('imagen = ?'); values.push(imagenUrl);
  }

  if (!fields.length) return res.status(400).json({ error: 'Nada para actualizar' });
  values.push(req.params.id);

  const sql = `UPDATE productos SET ${fields.join(', ')} WHERE id = ?`;
  await db.query(sql, values);
  res.json({ message: 'Producto actualizado' });
});

// Eliminar producto
router.delete('/:id', async (req, res) => {
  await db.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
  res.json({ message: 'Producto eliminado' });
});

export default router;
