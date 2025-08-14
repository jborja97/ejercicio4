// server.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

import authRoutes from './routes/auth.js';
import productosRoutes from './routes/productos.js';
import carritoRoutes from './routes/carrito.js';
import pedidosRoutes from './routes/pedidos.js';

const app = express();
app.use(cors());
app.use(express.json());

// servir carpeta uploads estática
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// rutas
app.use('/auth', authRoutes);
app.use('/productos', productosRoutes);
app.use('/carrito', carritoRoutes);
app.use('/pedidos', pedidosRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`));
