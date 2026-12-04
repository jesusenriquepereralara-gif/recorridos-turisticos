// =====================================================================
//  conexion.js
//  Archivo de configuración de la conexión a MySQL usando mysql2.
//  Los datos de acceso se leen del archivo .env (nunca se escriben aquí).
// =====================================================================
require('dotenv').config();
const mysql = require('mysql2/promise');

const configuracion = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'recorridos_turisticos',
  waitForConnections: true, // si no hay conexiones libres, espera en lugar de fallar
  connectionLimit: 5,       // máximo de conexiones simultáneas del pool
  decimalNumbers: true,     // devuelve DECIMAL como número y no como texto
  enableKeepAlive: true     // evita cortes de conexión en servidores en la nube
};

// Los servidores de MySQL en la nube (por ejemplo TiDB Cloud) exigen conexión cifrada.
// En tu computadora no hace falta: deja DB_SSL=false en el archivo .env.
if (process.env.DB_SSL === 'true') {
  configuracion.ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
} else {
  // En tu computadora (sin cifrado) MySQL 8+ necesita este permiso para validar la contraseña
  configuracion.allowPublicKeyRetrieval = true;
}

// Un "pool" reutiliza conexiones en lugar de abrir una nueva en cada petición.
const pool = mysql.createPool(configuracion);

module.exports = pool;
