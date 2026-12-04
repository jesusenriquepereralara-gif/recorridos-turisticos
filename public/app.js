// =====================================================================
//  public/app.js — Frontend
//  Se comunica con el servidor Express mediante Fetch API.
// =====================================================================

const API = '/recorridos';
const CAMPOS = ['nombre', 'destino', 'guia', 'duracion', 'precio', 'cupo', 'reservados'];
const FORMATO_MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

let recorridos = [];          // copia local de la lista, se usa para filtros y totales
let temporizadorMensaje = null;

// Referencias a elementos de la página
const formulario = document.getElementById('formulario');
const campoId = document.getElementById('id');
const tituloFormulario = document.getElementById('titulo-formulario');
const botonGuardar = document.getElementById('boton-guardar');
const cuerpoTabla = document.getElementById('cuerpo-tabla');
const cajaMensaje = document.getElementById('mensaje');
const resultadoBusqueda = document.getElementById('resultado-busqueda');
const filtroTexto = document.getElementById('filtro-texto');
const filtroDisponibles = document.getElementById('filtro-disponibles');

// ---------------------------------------------------------------------
//  Eventos
// ---------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', consultarRecorridos);

// Un solo botón sirve para registrar (POST) o para actualizar (PUT)
formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  if (campoId.value) {
    actualizarRecorrido();
  } else {
    guardarRecorrido();
  }
});

document.getElementById('boton-limpiar').addEventListener('click', limpiarFormulario);

document.getElementById('form-buscar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  buscarRecorrido();
});

filtroTexto.addEventListener('input', pintarTabla);
filtroDisponibles.addEventListener('change', pintarTabla);

// Botones Editar y Eliminar de cada fila (delegación de eventos)
cuerpoTabla.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const id = Number(boton.dataset.id);
  if (boton.dataset.accion === 'editar') seleccionarRecorrido(id);
  if (boton.dataset.accion === 'eliminar') eliminarRecorrido(id);
});

// ---------------------------------------------------------------------
//  Funciones CRUD
// ---------------------------------------------------------------------

// GET /recorridos — recupera todos los recorridos desde el servidor
async function consultarRecorridos() {
  try {
    const respuesta = await fetch(API);
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje || 'No se pudieron consultar los recorridos.', 'error');
      return;
    }

    recorridos = datos;
    pintarTabla();
    actualizarTotales();
  } catch (error) {
    cuerpoTabla.innerHTML = '<tr><td colspan="9" class="tabla__vacia">No fue posible conectar con el servidor.</td></tr>';
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// POST /recorridos — envía un nuevo recorrido
async function guardarRecorrido() {
  const recorrido = leerFormulario();
  if (!validarFormulario(recorrido)) return;

  try {
    const respuesta = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recorrido)
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje, 'error', datos.errores);
      return;
    }

    mostrarMensaje(`${datos.mensaje} (ID ${datos.recorrido.id})`, 'exito');
    limpiarFormulario();
    await consultarRecorridos();
  } catch (error) {
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// GET /recorridos/:id — recupera un recorrido y lo coloca en el formulario para editarlo
async function seleccionarRecorrido(id) {
  try {
    const respuesta = await fetch(`${API}/${id}`);
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje, 'error');
      return;
    }

    limpiarErrores();
    campoId.value = datos.id;
    CAMPOS.forEach((campo) => {
      document.getElementById(campo).value = datos[campo];
    });

    tituloFormulario.textContent = `Editar recorrido #${datos.id}`;
    botonGuardar.textContent = 'Actualizar recorrido';
    document.getElementById('panel-formulario').classList.add('editando');
    marcarFilaSeleccionada(datos.id);
    document.getElementById('panel-formulario').scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('nombre').focus({ preventScroll: true });
    mostrarMensaje(`Editando el recorrido "${datos.nombre}".`, 'info');
  } catch (error) {
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// PUT /recorridos/:id — envía las modificaciones
async function actualizarRecorrido() {
  const id = campoId.value;
  const recorrido = leerFormulario();
  if (!validarFormulario(recorrido)) return;

  try {
    const respuesta = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recorrido)
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje, 'error', datos.errores);
      return;
    }

    mostrarMensaje(datos.mensaje, 'exito');
    limpiarFormulario();
    await consultarRecorridos();
  } catch (error) {
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// DELETE /recorridos/:id — elimina un recorrido después de pedir confirmación
async function eliminarRecorrido(id) {
  const recorrido = recorridos.find((r) => r.id === id);
  const nombre = recorrido ? `"${recorrido.nombre}"` : 'este recorrido';

  const confirmado = window.confirm(
    `¿Seguro que deseas eliminar ${nombre} (ID ${id})?\nEsta acción no se puede deshacer.`
  );
  if (!confirmado) {
    mostrarMensaje('Eliminación cancelada.', 'info');
    return;
  }

  try {
    const respuesta = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje, 'error');
      return;
    }

    mostrarMensaje(datos.mensaje, 'exito');
    if (String(campoId.value) === String(id)) limpiarFormulario();
    resultadoBusqueda.hidden = true;
    await consultarRecorridos();
  } catch (error) {
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// GET /recorridos/:id — búsqueda por identificador
async function buscarRecorrido() {
  const texto = document.getElementById('buscar-id').value.trim();
  const id = Number(texto);

  if (texto === '' || !Number.isInteger(id) || id < 1) {
    mostrarMensaje('Escribe un ID válido (número entero mayor que cero).', 'error');
    return;
  }

  try {
    const respuesta = await fetch(`${API}/${id}`);
    const datos = await respuesta.json();

    if (respuesta.status === 404) {
      resultadoBusqueda.hidden = true;
      mostrarMensaje(datos.mensaje, 'error');   // "No existe un recorrido con el ID ..."
      return;
    }
    if (!respuesta.ok) {
      mostrarMensaje(datos.mensaje, 'error');
      return;
    }

    mostrarResultado(datos);
  } catch (error) {
    mostrarMensaje('No hay conexión con el servidor.', 'error');
  }
}

// ---------------------------------------------------------------------
//  Formulario y validaciones
// ---------------------------------------------------------------------

function leerFormulario() {
  const valor = (campo) => document.getElementById(campo).value;
  const numero = (campo) => (valor(campo).trim() === '' ? '' : Number(valor(campo)));

  return {
    nombre: valor('nombre'),
    destino: valor('destino'),
    guia: valor('guia'),
    duracion: numero('duracion'),
    precio: numero('precio'),
    cupo: numero('cupo'),
    reservados: numero('reservados')
  };
}

// Aplica las reglas de validación antes de enviar los datos al servidor
function validarFormulario(datos) {
  limpiarErrores();
  const errores = {};
  const etiquetas = {
    nombre: 'El nombre del recorrido', destino: 'El destino', guia: 'El guía',
    duracion: 'La duración', precio: 'El precio', cupo: 'Los lugares disponibles', reservados: 'Los lugares reservados'
  };

  // Todos los campos son obligatorios; los textos no pueden ser solo espacios
  CAMPOS.forEach((campo) => {
    if (String(datos[campo]).trim() === '') {
      errores[campo] = `${etiquetas[campo]} es obligatorio.`;
    }
  });

  // Números
  const esEntero = (n) => typeof n === 'number' && Number.isInteger(n);

  if (!errores.duracion && (!esEntero(datos.duracion) || datos.duracion < 1 || datos.duracion > 240)) {
    errores.duracion = 'Debe ser un número entero de horas entre 1 y 240.';
  }
  if (!errores.precio &&
      (!Number.isFinite(datos.precio) || datos.precio < 0 ||
       Math.abs(Math.round(datos.precio * 100) - datos.precio * 100) > 1e-6)) {
    errores.precio = 'Debe ser un número mayor o igual a 0 con máximo dos decimales.';
  }
  if (!errores.cupo && (!esEntero(datos.cupo) || datos.cupo < 0)) {
    errores.cupo = 'Debe ser un número entero mayor o igual a cero.';
  }
  if (!errores.reservados && (!esEntero(datos.reservados) || datos.reservados < 0)) {
    errores.reservados = 'Debe ser un número entero mayor o igual a cero.';
  }

  const campos = Object.keys(errores);
  if (campos.length === 0) return true;

  campos.forEach((campo) => {
    document.querySelector(`[data-error="${campo}"]`).textContent = errores[campo];
    document.getElementById(campo).closest('.campo').classList.add('con-error');
  });
  document.getElementById(campos[0]).focus();
  mostrarMensaje('Revisa los campos marcados: hay datos incompletos o no válidos.', 'error');
  return false;
}

function limpiarErrores() {
  document.querySelectorAll('.campo__error').forEach((el) => { el.textContent = ''; });
  document.querySelectorAll('.campo.con-error').forEach((el) => el.classList.remove('con-error'));
}

// Limpia los campos del formulario y regresa al modo "registrar"
function limpiarFormulario() {
  formulario.reset();
  campoId.value = '';
  document.getElementById('reservados').value = 0;
  limpiarErrores();
  tituloFormulario.textContent = 'Registrar recorrido';
  botonGuardar.textContent = 'Guardar recorrido';
  document.getElementById('panel-formulario').classList.remove('editando');
  marcarFilaSeleccionada(null);
}

// ---------------------------------------------------------------------
//  Presentación
// ---------------------------------------------------------------------

// Muestra mensajes de confirmación o error
function mostrarMensaje(texto, tipo = 'info', detalles = []) {
  clearTimeout(temporizadorMensaje);
  cajaMensaje.className = `mensaje mensaje--${tipo}`;
  cajaMensaje.textContent = texto;

  if (Array.isArray(detalles) && detalles.length > 0) {
    const lista = document.createElement('ul');
    detalles.forEach((detalle) => {
      const elemento = document.createElement('li');
      elemento.textContent = detalle;
      lista.appendChild(elemento);
    });
    cajaMensaje.appendChild(lista);
  }

  cajaMensaje.hidden = false;
  temporizadorMensaje = setTimeout(() => { cajaMensaje.hidden = true; }, 5000);
}

// Dibuja la tabla aplicando los filtros de texto y de lugares disponibles
function pintarTabla() {
  const texto = filtroTexto.value.trim().toLowerCase();
  const soloDisponibles = filtroDisponibles.checked;

  const visibles = recorridos.filter((r) => {
    const coincide = !texto ||
      r.nombre.toLowerCase().includes(texto) ||
      r.destino.toLowerCase().includes(texto);
    return coincide && (!soloDisponibles || r.cupo > 0);
  });

  cuerpoTabla.innerHTML = '';

  if (visibles.length === 0) {
    const mensaje = recorridos.length === 0
      ? 'Aún no hay recorridos registrados.'
      : 'Ningún recorrido coincide con el filtro.';
    cuerpoTabla.innerHTML = `<tr><td colspan="9" class="tabla__vacia">${mensaje}</td></tr>`;
  }

  visibles.forEach((r) => {
    const fila = document.createElement('tr');
    fila.dataset.id = r.id;
    if (String(campoId.value) === String(r.id)) fila.classList.add('seleccionada');

    agregarCelda(fila, r.id);
    agregarCelda(fila, r.nombre);
    agregarCelda(fila, r.destino);
    agregarCelda(fila, r.guia);
    agregarCelda(fila, `${r.duracion} h`, 'num');
    agregarCelda(fila, FORMATO_MXN.format(r.precio), 'num');

    const celdaCupo = agregarCelda(fila, '', 'num');
    const etiqueta = document.createElement('span');
    etiqueta.className = r.cupo > 0 ? 'etiqueta-cupo' : 'etiqueta-cupo agotado';
    etiqueta.textContent = r.cupo;
    celdaCupo.appendChild(etiqueta);

    agregarCelda(fila, r.reservados, 'num');

    const celdaAcciones = agregarCelda(fila, '');
    const contenedor = document.createElement('div');
    contenedor.className = 'tabla__acciones';
    contenedor.appendChild(crearBoton('Editar', 'editar', r.id));
    contenedor.appendChild(crearBoton('Eliminar', 'eliminar', r.id));
    celdaAcciones.appendChild(contenedor);

    cuerpoTabla.appendChild(fila);
  });

  document.getElementById('pie-tabla').textContent =
    `Mostrando ${visibles.length} de ${recorridos.length} recorrido(s).`;
}

function agregarCelda(fila, contenido, clase) {
  const celda = document.createElement('td');
  celda.textContent = contenido;          // textContent evita inyectar HTML
  if (clase) celda.className = clase;
  fila.appendChild(celda);
  return celda;
}

function crearBoton(texto, accion, id) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `boton boton--chico boton--${accion}`;
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  return boton;
}

function marcarFilaSeleccionada(id) {
  cuerpoTabla.querySelectorAll('tr').forEach((fila) => {
    fila.classList.toggle('seleccionada', id !== null && fila.dataset.id === String(id));
  });
}

// Reto adicional: totales del catálogo
function actualizarTotales() {
  const disponibles = recorridos.reduce((suma, r) => suma + r.cupo, 0);
  const reservados = recorridos.reduce((suma, r) => suma + r.reservados, 0);
  document.getElementById('total-recorridos').textContent = recorridos.length;
  document.getElementById('total-disponibles').textContent = disponibles;
  document.getElementById('total-reservados').textContent = reservados;
}

// Muestra la ficha del recorrido encontrado con la búsqueda por ID
function mostrarResultado(r) {
  resultadoBusqueda.innerHTML = '';

  const info = document.createElement('div');
  const titulo = document.createElement('h3');
  titulo.textContent = `#${r.id} · ${r.nombre}`;
  const detalle = document.createElement('p');
  detalle.textContent =
    `${r.destino} · Guía: ${r.guia} · ${r.duracion} h · ${FORMATO_MXN.format(r.precio)} · ` +
    `${r.cupo} disponibles · ${r.reservados} reservados`;
  info.append(titulo, detalle);

  const acciones = document.createElement('div');
  acciones.className = 'resultado__acciones';
  const editar = crearBoton('Editar', 'editar', r.id);
  editar.addEventListener('click', () => seleccionarRecorrido(r.id));
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'boton boton--chico boton--secundario';
  cerrar.textContent = 'Cerrar';
  cerrar.addEventListener('click', () => { resultadoBusqueda.hidden = true; });
  acciones.append(editar, cerrar);

  resultadoBusqueda.append(info, acciones);
  resultadoBusqueda.hidden = false;
  mostrarMensaje(`Recorrido con ID ${r.id} encontrado.`, 'exito');
}
