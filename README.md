# Sistema de Gestión de Recorridos Turísticos

Aplicación web cliente-servidor para registrar, consultar, buscar, actualizar y eliminar los recorridos turísticos que ofrece la empresa. Usa **Node.js + Express** en el backend, **MySQL** como base de datos y **HTML, CSS y JavaScript (Fetch API)** en el frontend.

## Estructura del proyecto

```
recorridos/
├── node_modules/          ← se crea con npm install
├── public/
│   ├── index.html         ← interfaz (formulario + tabla)
│   ├── estilos.css        ← estilos
│   └── app.js             ← funciones del frontend con Fetch API
├── pruebas/
│   └── pruebas-api.js     ← ejecuta las 8 pruebas de la actividad
├── .env                   ← datos de conexión (no se sube a GitHub)
├── .env.example           ← plantilla del .env
├── app.js                 ← servidor Express y rutas de la API
├── conexion.js            ← configuración de la conexión a MySQL
├── database.sql           ← script de creación de la base de datos
├── package.json
└── package-lock.json      ← se crea con npm install
```

## Ejecutarlo en tu computadora

Requisitos: Node.js 18 o superior y MySQL 8 (con MySQL Workbench o la terminal de MySQL).

1. Abre `database.sql` en MySQL Workbench y ejecútalo completo (rayo ⚡). Se crean la base `recorridos_turisticos` y la tabla `recorridos`.
2. Abre el archivo `.env` y escribe tu contraseña de MySQL en `DB_PASSWORD=`.
3. En una terminal, dentro de la carpeta del proyecto:
   ```
   npm install
   npm start
   ```
   Debe aparecer:
   ```
   Servidor escuchando en http://localhost:3000
   Conexión a MySQL establecida correctamente.
   ```
4. Abre http://localhost:3000 en el navegador.

## API REST

| Operación     | Método | Endpoint           | Respuestas posibles      |
|---------------|--------|--------------------|--------------------------|
| Consultar todos | GET  | `/recorridos`      | 200, 500                 |
| Consultar uno | GET    | `/recorridos/:id`  | 200, 400, 404, 500       |
| Registrar     | POST   | `/recorridos`      | 201, 400, 409, 500       |
| Actualizar    | PUT    | `/recorridos/:id`  | 200, 400, 404, 409, 500  |
| Eliminar      | DELETE | `/recorridos/:id`  | 200, 400, 404, 409, 500  |

## Pruebas automáticas (evidencia)

Con el servidor encendido, en otra terminal:

```
npm run pruebas
```

El script ejecuta las 8 pruebas de la actividad (registrar tres, consultar, buscar, modificar, eliminar, sin nombre, cupo negativo e ID inexistente) y muestra el código HTTP y la respuesta de cada una. Para probar la versión publicada:

```
BASE_URL=https://tu-app.onrender.com npm run pruebas          (Mac / Linux)
$env:BASE_URL="https://tu-app.onrender.com"; npm run pruebas  (PowerShell)
```

## Publicarlo gratis (resumen)

1. **Base de datos:** crea una instancia gratuita de **TiDB Cloud Starter** (compatible con MySQL), copia sus datos con el botón *Connect* y ejecuta `database.sql` en su SQL Editor.
2. **Código:** súbelo a un repositorio de GitHub (el `.gitignore` ya excluye `node_modules` y `.env`).
3. **Servidor:** en **Render** crea un *Web Service* gratuito conectado al repositorio con `npm install` como Build Command y `npm start` como Start Command.
4. En Render agrega las variables de entorno: `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=recorridos_turisticos` y `DB_SSL=true`.
5. Al terminar el deploy, tu link será `https://<nombre-del-servicio>.onrender.com`.

Los pasos completos están en el documento de la actividad.
