// ===== Carrito de compras =====
const formatear = (n) => '$ ' + n.toLocaleString('es-AR');

let carrito = JSON.parse(localStorage.getItem('carrito')) || [];
let dolar = null; // se completa con la Fetch API

const $ = (id) => document.getElementById(id);
const panel = $('cart');
const overlay = $('overlay');

function guardar() {
  localStorage.setItem('carrito', JSON.stringify(carrito));
}

function abrirCarrito(abrir) {
  panel.classList.toggle('open', abrir);
  panel.setAttribute('aria-hidden', !abrir);
  overlay.hidden = !abrir;
}

function agregar(producto) {
  const existente = carrito.find((p) => p.id === producto.id);
  if (existente) existente.cantidad++;
  else carrito.push({ ...producto, cantidad: 1 });
  actualizar();
}

function cambiarCantidad(id, delta) {
  const item = carrito.find((p) => p.id === id);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) carrito = carrito.filter((p) => p.id !== id);
  actualizar();
}

function quitar(id) {
  carrito = carrito.filter((p) => p.id !== id);
  actualizar();
}

function actualizar() {
  guardar();
  const lista = $('cart-items');
  lista.innerHTML = '';

  if (carrito.length === 0) {
    lista.innerHTML = '<li class="cart__empty">Tu carrito está vacío</li>';
  }

  carrito.forEach((p) => {
    const li = document.createElement('li');
    li.className = 'cart__item';
    li.innerHTML = `
      <img src="${p.img}" alt="${p.nombre}">
      <div>
        <h4>${p.nombre}</h4>
        <small>${formatear(p.precio)}</small>
        <div class="cart__qty">
          <button data-accion="menos" data-id="${p.id}" aria-label="Quitar una unidad">−</button>
          <span>${p.cantidad}</span>
          <button data-accion="mas" data-id="${p.id}" aria-label="Agregar una unidad">+</button>
        </div>
      </div>
      <button class="cart__remove" data-accion="quitar" data-id="${p.id}" aria-label="Eliminar producto">🗑️</button>`;
    lista.appendChild(li);
  });

  const total = carrito.reduce((acc, p) => acc + p.precio * p.cantidad, 0);
  const cantidad = carrito.reduce((acc, p) => acc + p.cantidad, 0);
  $('cart-count').textContent = cantidad;
  $('cart-total').textContent = formatear(total);
  $('cart-usd').textContent = dolar && total
    ? `≈ US$ ${(total / dolar).toLocaleString('es-AR', { maximumFractionDigits: 2 })} (dólar oficial a $ ${dolar})`
    : '';
}

// Eventos
document.querySelectorAll('.card__btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    agregar({
      id: btn.dataset.id,
      nombre: btn.dataset.nombre,
      precio: Number(btn.dataset.precio),
      img: btn.dataset.img,
    });
    abrirCarrito(true);
  });
});

$('cart-items').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { accion, id } = btn.dataset;
  if (accion === 'mas') cambiarCantidad(id, 1);
  if (accion === 'menos') cambiarCantidad(id, -1);
  if (accion === 'quitar') quitar(id);
});

$('cart-toggle').addEventListener('click', () => abrirCarrito(true));
$('cart-close').addEventListener('click', () => abrirCarrito(false));
overlay.addEventListener('click', () => abrirCarrito(false));
$('cart-clear').addEventListener('click', () => { carrito = []; actualizar(); });
$('cart-checkout').addEventListener('click', () => {
  if (carrito.length === 0) return alert('Agregá productos al carrito primero.');
  alert('¡Gracias por tu compra! Total: ' + $('cart-total').textContent);
  carrito = [];
  actualizar();
  abrirCarrito(false);
});

// ===== Fetch API #1: cotización del dólar (GET) =====
async function cargarDolar() {
  try {
    const respuesta = await fetch('https://dolarapi.com/v1/dolares/oficial');
    if (!respuesta.ok) throw new Error('Error ' + respuesta.status);
    const datos = await respuesta.json();
    dolar = datos.venta;
    actualizar();
  } catch (error) {
    console.error('No se pudo obtener el dólar:', error);
  }
}

// ===== Fetch API #2: envío del formulario a Formspree (POST) =====
const form = document.querySelector('.form');
const estado = $('form-status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  estado.className = 'form__status';
  estado.textContent = 'Enviando...';
  try {
    const respuesta = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    if (!respuesta.ok) throw new Error('Error ' + respuesta.status);
    estado.textContent = '¡Mensaje enviado! Te responderemos pronto.';
    estado.classList.add('ok');
    form.reset();
  } catch (error) {
    estado.textContent = 'No se pudo enviar. Revisá tu ID de Formspree e intentá de nuevo.';
    estado.classList.add('error');
  }
});

// Inicio
actualizar();
cargarDolar();
