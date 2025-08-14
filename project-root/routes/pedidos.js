// routes/pedidos.js
import express from 'express';
import { db } from '../db.js';
import { authenticate, authorizeAdmin } from '../middleware/auth.js';

const router = express.Router();

// Crear pedido desde carrito del usuario
router.post('/', authenticate, async (req, res) => {
  const userId = req.user.id;
  // obtener items del carrito
  const [items] = await db.query(`
    SELECT c.id as carrito_id, p.id as producto_id, p.precio, c.cantidad
    FROM carrito c
    JOIN productos p ON c.producto_id = p.id
    WHERE c.usuario_id = ?
  `, [userId]);

  if (!items.length) return res.status(400).json({ error: 'Carrito vacío' });

  // calcular total
  const total = items.reduce((s, i) => s + (i.precio * i.cantidad), 0);

  // crear pedido
  const [result] = await db.query('INSERT INTO pedidos (usuario_id, total) VALUES (?, ?)', [userId, total]);
  const pedidoId = result.insertId;

  // insertar detalle_pedido
  const detallePromises = items.map(i => {
    return db.query('INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio) VALUES (?, ?, ?, ?)', [pedidoId, i.producto_id, i.cantidad, i.precio]);
  });
  await Promise.all(detallePromises);

  // limpiar carrito (eliminar los items del usuario)
  await db.query('DELETE FROM carrito WHERE usuario_id = ?', [userId]);

  res.json({ message: 'Pedido creado', pedidoId });
});

// Obtener pedidos del usuario
router.get('/', authenticate, async (req, res) => {
  const userId = req.user.id;
  const [rows] = await db.query('SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY fecha DESC', [userId]);
  res.json(rows);
});

// Admin: ver todos los pedidos con detalles
router.get('/all', authenticate, authorizeAdmin, async (req, res) => {
  const [pedidos] = await db.query('SELECT p.*, u.nombre as usuario FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id ORDER BY p.fecha DESC');
  // para cada pedido, buscar detalle
  const pedidosConDetalle = await Promise.all(pedidos.map(async ped => {
    const [detalle] = await db.query('SELECT dp.*, pr.nombre, pr.imagen FROM detalle_pedido dp JOIN productos pr ON dp.producto_id = pr.id WHERE dp.pedido_id = ?', [ped.id]);
    return { ...ped, detalle };
  }));
  res.json(pedidosConDetalle);
});

// Admin cambiar estado
router.put('/:id/estado', authenticate, authorizeAdmin, async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  await db.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, id]);
  res.json({ message: 'Estado actualizado' });
});

export default router;
