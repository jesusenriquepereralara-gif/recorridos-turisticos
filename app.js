// =====================================================================
//  app.js — Servidor Express
//  Sistema de Gestión de Recorridos Turísticos
//  API REST:  GET /recorridos · GET /recorridos/:id · POST /recorridos
//             PUT /recorridos/:id · DELETE /recorridos/:id
// =====================================================================
require('dotenv').config();
const path = require('path');
const express = require('express');
const pool = require('./conexion');

const app = express();
const PUERTO = process.env.PORT || 3000;

// ---------------------------------------------------------------------
//  Middlewares
// ---------------------------------------------------------------------
app.use(express.json());                                   // convierte el cuerpo JSON en req.body
app.use(express.static(path.join(__dirname, 'public'))); // sirve index.html, estilos.css y app.js

// ---------------------------------------------------------------------
//  Funciones de apoyo
// ---------------------------------------------------------------------
const LIMITES = { nombre: 150, destino: 100, guia: 100 };
const ETIQUETAS = {
  nombre: 'nombre del recorrido',
  destino: 'destino',
  guia: 'guía',
  duracion: 'duración',
  precio: 'precio',
  cupo: 'lugares disponibles',
  reservados: 'lugares reservados'
};

// Convierte un valor recibido a número. Devuelve NaN si viene vacío o no es numérico.
function aNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor.trim());
  return NaN;
}

function estaVacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === '';
}

// Valida los datos de un recorrido. Devuelve la lista de errores y los datos limpios.
function validarRecorrido(cuerpo) {
  const datos = cuerpo || {};
  const errores = [];

  // 1) Todos los campos son obligatorios
  for (const campo of Object.keys(ETIQUETAS)) {
    if (estaVacio(datos[campo])) errores.push(`El campo ${ETIQUETAS[campo]} es obligatorio.`);
  }

  // 2) Textos: no pueden contener solo espacios y respetan la longitud de la tabla
  for (const campo of Object.keys(LIMITES)) {
    const valor = datos[campo];
    if (estaVacio(valor)) continue;
    if (typeof valor !== 'string') {
      errores.push(`El campo ${ETIQUETAS[campo]} debe ser texto.`);
    } else if (valor.trim().length > LIMITES[campo]) {
      errores.push(`El campo ${ETIQUETAS[campo]} admite como máximo ${LIMITES[campo]} caracteres.`);
    }
  }

  // 3) Números
  const duracion = aNumero(datos.duracion);
  const precio = aNumero(datos.precio);
  const cupo = aNumero(datos.cupo);
  const reservados = aNumero(datos.reservados);

  if (!estaVacio(datos.duracion) && (!Number.isInteger(duracion) || duracion < 1 || duracion > 240)) {
    errores.push('La duración debe ser un número entero de horas entre 1 y 240.');
  }
  if (!estaVacio(datos.precio) &&
      (!Number.isFinite(precio) || precio < 0 || precio > 99999999.99 ||
       Math.abs(Math.round(precio * 100) - precio * 100) > 1e-6)) {
    errores.push('El precio debe ser un número mayor o igual a 0 con máximo dos decimales.');
  }
  if (!estaVacio(datos.cupo) && (!Number.isInteger(cupo) || cupo < 0)) {
    errores.push('Los lugares disponibles deben ser un número entero mayor o igual a cero.');
  }
  if (!estaVacio(datos.reservados) && (!Number.isInteger(reservados) || reservados < 0)) {
    errores.push('Los lugares reservados deben ser un número entero mayor o igual a cero.');
  }

  const limpios = {
    nombre: typeof datos.nombre === 'string' ? datos.nombre.trim() : datos.nombre,
    destino: typeof datos.destino === 'string' ? datos.destino.trim() : datos.destino,
    guia: typeof datos.guia === 'string' ? datos.guia.trim() : datos.guia,
    duracion,
    precio,
    cupo,
    reservados
  };

  return { errores, datos: limpios };
}

// El identificador debe ser un entero positivo
function leerId(texto) {
  const id = Number(texto);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Busca si ya existe otro recorrido con el mismo nombre y destino (evita duplicados)
async function existeDuplicado(nombre, destino, idExcluir = 0) {
  const [filas] = await pool.query(
    'SELECT id FROM recorridos WHERE nombre = ? AND destino = ? AND id <> ?',
    [nombre, destino, idExcluir]
  );
  return filas.length > 0;
}

// ---------------------------------------------------------------------
//  Rutas de la API
// ---------------------------------------------------------------------

// Consultar todos los recorridos
app.get('/recorridos', async (req, res) => {
  try {
    const [filas] = await pool.query('SELECT * FROM recorridos ORDER BY id');
    res.status(200).json(filas);
  } catch (error) {
    console.error('Error al consultar los recorridos:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al consultar los recorridos.' });
  }
});

// Consultar un recorrido por su identificador
app.get('/recorridos/:id', async (req, res) => {
  const id = leerId(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador debe ser un número entero positivo.' });

  try {
    const [filas] = await pool.query('SELECT * FROM recorridos WHERE id = ?', [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: `No existe un recorrido con el ID ${id}.` });
    }
    res.status(200).json(filas[0]);
  } catch (error) {
    console.error('Error al buscar el recorrido:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al buscar el recorrido.' });
  }
});

// Registrar un recorrido
app.post('/recorridos', async (req, res) => {
  const { errores, datos } = validarRecorrido(req.body);
  if (errores.length > 0) {
    return res.status(400).json({ mensaje: 'Datos incompletos o no válidos.', errores });
  }

  try {
    if (await existeDuplicado(datos.nombre, datos.destino)) {
      return res.status(409).json({ mensaje: 'Ya existe un recorrido con ese nombre y destino.' });
    }

    const [resultado] = await pool.query(
      `INSERT INTO recorridos (nombre, destino, guia, duracion, precio, cupo, reservados)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [datos.nombre, datos.destino, datos.guia, datos.duracion, datos.precio, datos.cupo, datos.reservados]
    );

    res.status(201).json({
      mensaje: 'Recorrido registrado correctamente.',
      recorrido: { id: resultado.insertId, ...datos }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensaje: 'Ya existe un recorrido con ese nombre y destino.' });
    }
    console.error('Error al registrar el recorrido:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al registrar el recorrido.' });
  }
});

// Actualizar un recorrido
app.put('/recorridos/:id', async (req, res) => {
  const id = leerId(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador debe ser un número entero positivo.' });

  const { errores, datos } = validarRecorrido(req.body);
  if (errores.length > 0) {
    return res.status(400).json({ mensaje: 'Datos incompletos o no válidos.', errores });
  }

  try {
    if (await existeDuplicado(datos.nombre, datos.destino, id)) {
      return res.status(409).json({ mensaje: 'Ya existe otro recorrido con ese nombre y destino.' });
    }

    const [resultado] = await pool.query(
      `UPDATE recorridos
          SET nombre = ?, destino = ?, guia = ?, duracion = ?, precio = ?, cupo = ?, reservados = ?
        WHERE id = ?`,
      [datos.nombre, datos.destino, datos.guia, datos.duracion, datos.precio, datos.cupo, datos.reservados, id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: `No existe un recorrido con el ID ${id}.` });
    }

    res.status(200).json({ mensaje: 'Recorrido actualizado correctamente.', recorrido: { id, ...datos } });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensaje: 'Ya existe otro recorrido con ese nombre y destino.' });
    }
    console.error('Error al actualizar el recorrido:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al actualizar el recorrido.' });
  }
});

// Eliminar un recorrido
app.delete('/recorridos/:id', async (req, res) => {
  const id = leerId(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador debe ser un número entero positivo.' });

  try {
    const [filas] = await pool.query('SELECT reservados FROM recorridos WHERE id = ?', [id]);
    if (filas.length === 0) {
      return res.status(404).json({ mensaje: `No existe un recorrido con el ID ${id}.` });
    }

    // Reto adicional: no se elimina un recorrido que tiene lugares reservados
    if (filas[0].reservados > 0) {
      return res.status(409).json({
        mensaje: `No se puede eliminar: el recorrido tiene ${filas[0].reservados} lugar(es) reservado(s).`
      });
    }

    await pool.query('DELETE FROM recorridos WHERE id = ?', [id]);
    res.status(200).json({ mensaje: 'Recorrido eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar el recorrido:', error.message);
    res.status(500).json({ mensaje: 'Error interno del servidor al eliminar el recorrido.' });
  }
});

// ---------------------------------------------------------------------
//  Rutas no encontradas y errores generales
// ---------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ mensaje: `La ruta ${req.method} ${req.path} no existe.` });
});

// JSON mal escrito u otro error no previsto
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la petición no es un JSON válido.' });
  }
  console.error('Error no controlado:', error.message);
  res.status(500).json({ mensaje: 'Error interno del servidor.' });
});

// ---------------------------------------------------------------------
//  Inicio del servidor
// ---------------------------------------------------------------------
app.listen(PUERTO, async () => {
  console.log(`Servidor escuchando en http://localhost:${PUERTO}`);
  try {
    await pool.query('SELECT 1');
    console.log('Conexión a MySQL establecida correctamente.');
  } catch (error) {
    console.error('No se pudo conectar a MySQL. Revisa los datos del archivo .env:', error.message);
  }
});
