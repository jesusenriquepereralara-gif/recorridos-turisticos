// =====================================================================
//  pruebas/pruebas-api.js
//  Ejecuta las 8 pruebas de la actividad directamente contra la API.
//  Sirve como evidencia de las operaciones CRUD y de las validaciones
//  del servidor (aunque alguien se salte las validaciones del navegador).
//
//  Uso:  1) inicia el servidor con  npm start
//        2) en otra terminal ejecuta  npm run pruebas
//  Para probar la versión publicada:
//        BASE_URL=https://tu-app.onrender.com npm run pruebas
// =====================================================================

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
let fallidas = 0;

async function peticion(metodo, ruta, cuerpo) {
  const opciones = { method: metodo, headers: {} };
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  const respuesta = await fetch(BASE_URL + ruta, opciones);
  const datos = await respuesta.json();
  return { estado: respuesta.status, datos };
}

function titulo(numero, texto) {
  console.log(`\n=== PRUEBA ${numero} · ${texto} ===`);
}

function mostrar(metodo, ruta, resultado, esperado, cuerpo) {
  const ok = resultado.estado === esperado;
  if (!ok) fallidas++;
  console.log(`${ok ? '✔' : '✘'} ${metodo} ${ruta} → HTTP ${resultado.estado} (se esperaba ${esperado})`);
  if (cuerpo !== undefined) console.log('  Enviado :', JSON.stringify(cuerpo));
  console.log('  Respuesta:', JSON.stringify(resultado.datos, null, 2).replace(/\n/g, '\n  '));
}

async function registrar(recorrido) {
  const r = await peticion('POST', '/recorridos', recorrido);

  // Si ya existía (por ejecutar las pruebas otra vez), el servidor responde 409 y se usa su ID
  if (r.estado === 409) {
    const lista = await peticion('GET', '/recorridos');
    const existente = lista.datos.find((x) => x.nombre === recorrido.nombre && x.destino === recorrido.destino);
    if (existente) {
      console.log(`ℹ POST /recorridos → HTTP 409: "${recorrido.nombre}" ya estaba registrado ` +
                  `(ID ${existente.id}) desde una ejecución anterior; se usará ese ID.`);
      return existente.id;
    }
  }

  mostrar('POST', '/recorridos', r, 201, recorrido);
  return r.estado === 201 ? r.datos.recorrido.id : null;
}

async function main() {
  console.log(`Probando la API en ${BASE_URL}`);

  // 1. Registrar tres recorridos diferentes
  titulo(1, 'Registrar tres recorridos diferentes');
  const id1 = await registrar({
    nombre: 'Tour Centro Histórico y Templo Mayor', destino: 'Ciudad de México',
    guia: 'Laura Méndez', duracion: 4, precio: 650, cupo: 20, reservados: 0
  });
  const id2 = await registrar({
    nombre: 'Trajineras y Mercado de Xochimilco', destino: 'Ciudad de México',
    guia: 'Carlos Ruiz', duracion: 5, precio: 890, cupo: 15, reservados: 3
  });
  const id3 = await registrar({
    nombre: 'Pirámides de Teotihuacán al amanecer', destino: 'Estado de México',
    guia: 'Ana Torres', duracion: 8, precio: 1450.5, cupo: 12, reservados: 0
  });

  // 2. Consultar todos los recorridos registrados
  titulo(2, 'Consultar todos los recorridos registrados');
  mostrar('GET', '/recorridos', await peticion('GET', '/recorridos'), 200);

  // 3. Buscar un recorrido por su identificador
  titulo(3, 'Buscar un recorrido por su identificador');
  mostrar('GET', `/recorridos/${id2}`, await peticion('GET', `/recorridos/${id2}`), 200);

  // 4. Modificar el nombre y los lugares disponibles de un recorrido
  titulo(4, 'Modificar el nombre y los lugares disponibles de un recorrido');
  const cambios = {
    nombre: 'Teotihuacán en globo y pirámides', destino: 'Estado de México',
    guia: 'Ana Torres', duracion: 8, precio: 1450.5, cupo: 8, reservados: 0
  };
  // Limpieza por si el nombre nuevo quedó registrado en una ejecución anterior de este script
  const previos = (await peticion('GET', '/recorridos')).datos
    .filter((x) => x.nombre === cambios.nombre && x.destino === cambios.destino && x.id !== id3);
  for (const previo of previos) {
    await peticion('DELETE', `/recorridos/${previo.id}`);
    console.log(`  (Se eliminó el ID ${previo.id}, que quedó de una ejecución anterior de las pruebas.)`);
  }
  mostrar('PUT', `/recorridos/${id3}`, await peticion('PUT', `/recorridos/${id3}`, cambios), 200, cambios);
  mostrar('GET', `/recorridos/${id3}`, await peticion('GET', `/recorridos/${id3}`), 200);

  // 5. Eliminar un recorrido
  titulo(5, 'Eliminar un recorrido');
  mostrar('DELETE', `/recorridos/${id1}`, await peticion('DELETE', `/recorridos/${id1}`), 200);
  mostrar('GET', `/recorridos/${id1}`, await peticion('GET', `/recorridos/${id1}`), 404);
  console.log('  Reto adicional: un recorrido con lugares reservados no se puede eliminar');
  mostrar('DELETE', `/recorridos/${id2}`, await peticion('DELETE', `/recorridos/${id2}`), 409);

  // 6. Intentar registrar un recorrido sin nombre
  titulo(6, 'Intentar registrar un recorrido sin nombre');
  const sinNombre = {
    nombre: '   ', destino: 'Oaxaca', guia: 'Pedro Gómez', duracion: 6, precio: 700, cupo: 10, reservados: 0
  };
  mostrar('POST', '/recorridos', await peticion('POST', '/recorridos', sinNombre), 400, sinNombre);

  // 7. Intentar registrar lugares disponibles con valores negativos
  titulo(7, 'Intentar registrar lugares disponibles negativos');
  const cupoNegativo = {
    nombre: 'Ruta del Mezcal', destino: 'Oaxaca', guia: 'Pedro Gómez', duracion: 6, precio: 700, cupo: -5, reservados: 0
  };
  mostrar('POST', '/recorridos', await peticion('POST', '/recorridos', cupoNegativo), 400, cupoNegativo);

  // 8. Consultar un identificador inexistente
  titulo(8, 'Consultar un identificador inexistente');
  mostrar('GET', '/recorridos/99999', await peticion('GET', '/recorridos/99999'), 404);

  console.log(fallidas === 0
    ? '\nResultado: todas las pruebas respondieron con el código HTTP esperado.'
    : `\nResultado: ${fallidas} prueba(s) no respondieron con el código esperado.`);
  process.exitCode = fallidas === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error('No se pudo conectar con la API. ¿Está corriendo el servidor?', error.message);
  process.exitCode = 1;
});
