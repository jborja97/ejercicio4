// routes/carrito.js
import express from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Obtener carrito del usuario autenticado
router.get('/', authenticate, async (req, res) => {
  const userId = req.user.id;
  const [rows] = await db.query(`
    SELECT c.id, p.id as producto_id, p.nombre, p.precio, p.imagen, c.cantidad
    FROM carrito c
    JOIN productos p ON c.producto_id = p.id
    WHERE c.usuario_id = ?
  `, [userId]);
  res.json(rows);
});

// Agregar al carrito (incrementa si ya existe)
router.post('/', authenticate, async (req, res) => {
  const userId = req.user.id;
  const { producto_id, cantidad = 1 } = req.body;
  // chequear existencia en carrito
  const [rows] = await db.query('SELECT * FROM carrito WHERE usuario_id = ? AND producto_id = ?', [userId, producto_id]);
  if (rows.length) {
    await db.query('UPDATE carrito SET cantidad = cantidad + ? WHERE id = ?', [cantidad, rows[0].id]);
    return res.json({ message: 'Cantidad actualizada' });
  }
  await db.query('INSERT INTO carrito (usuario_id, producto_id, cantidad) VALUES (?, ?, ?)', [userId, producto_id, cantidad]);
  res.json({ message: 'Producto agregado al carrito' });
});

// Quitar item del carrito (por id del carrito)
router.delete('/:id', authenticate, async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  await db.query('DELETE FROM carrito WHERE id = ? AND usuario_id = ?', [id, userId]);
  res.json({ message: 'Item eliminado' });
});

export default router;
