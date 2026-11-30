// =====================================================
// script.js - Amo Mi Universo
// Lo usan index.html (clientes) y administrador.html (panel)
// =====================================================

// ---------- DATOS PARA COMPLETAR ----------
const CONFIG = {
    // WhatsApp: código de país + código de área (sin 0) + número (sin 15), todo junto.
    // Ejemplo: "5492342123456". Si queda vacío, el botón de WhatsApp avisa que no está cargado.
    whatsapp: "2342506064",
    // Dirección de tu página de Facebook. Ejemplo: "https://www.facebook.com/amomiuniverso"
    facebook: "",
    instagram: "https://www.instagram.com/amomiuniverso",
    mail: "susanaguti95@gmail.com"
};

const IMAGEN_POR_DEFECTO = "imagenes/logo_final_2.jpg";

// ---------- Funciones comunes ----------

// Pasa un número a formato de pesos: $ 24.999,00
function formatearPrecio(valor) {
    return Number(valor).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS"
    });
}

// Hace una petición al servidor y devuelve el JSON
async function pedirJSON(url, opciones) {
    const respuesta = await fetch(url, opciones);
    let datos = {};
    try {
        datos = await respuesta.json();
    } catch (error) {
        datos = {};
    }
    if (!respuesta.ok) {
        const falla = new Error(datos.error || "Ocurrió un error");
        falla.estado = respuesta.status;
        throw falla;
    }
    return datos;
}

// Muestra un mensaje en el párrafo #mensaje
function mostrarMensaje(texto, esError) {
    const mensaje = document.getElementById("mensaje");
    mensaje.textContent = texto;
    mensaje.className = esError ? "error" : "";
}

// Crea una imagen que, si no se encuentra el archivo, muestra el logo
function crearImagen(nombreArchivo, descripcion) {
    const img = document.createElement("img");
    img.alt = descripcion;
    img.src = nombreArchivo ? "imagenes/" + nombreArchivo : IMAGEN_POR_DEFECTO;
    img.onerror = function () {
        img.onerror = null; // evita repetir el error
        img.src = IMAGEN_POR_DEFECTO;
    };
    return img;
}

// =====================================================
// PÁGINA PÚBLICA (index.html)
// =====================================================

// ---------- Carrito de compras ----------

let carrito = []; // cada ítem: { id, descripcion, precio, talle, medidas, cantidad }

function cargarCarrito() {
    try {
        carrito = JSON.parse(localStorage.getItem("carritoAmo")) || [];
    } catch (error) {
        carrito = [];
    }
    if (!Array.isArray(carrito)) {
        carrito = [];
    }
}

function guardarCarrito() {
    try {
        localStorage.setItem("carritoAmo", JSON.stringify(carrito));
    } catch (error) {
        // si el navegador no permite guardar, el carrito sigue funcionando
    }
}

function totalCarrito() {
    let total = 0;
    carrito.forEach(function (item) {
        total = total + item.precio * item.cantidad;
    });
    return total;
}

function agregarAlCarrito(producto) {
    const existente = carrito.find(function (item) {
        return item.id === producto.idproducto;
    });
    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            id: producto.idproducto,
            descripcion: producto.descripcion,
            precio: Number(producto.precio),
            talle: producto.talle || "",
            medidas: producto.medidas || "",
            cantidad: 1
        });
    }
    guardarCarrito();
    dibujarCarrito();
}

function cambiarCantidad(id, cambio) {
    const item = carrito.find(function (i) { return i.id === id; });
    if (!item) {
        return;
    }
    item.cantidad = item.cantidad + cambio;
    if (item.cantidad <= 0) {
        quitarDelCarrito(id);
        return;
    }
    guardarCarrito();
    dibujarCarrito();
}

function quitarDelCarrito(id) {
    carrito = carrito.filter(function (item) { return item.id !== id; });
    guardarCarrito();
    dibujarCarrito();
}

// Dibuja la lista del carrito y actualiza el contador del nav
function dibujarCarrito() {
    const lista = document.getElementById("itemsCarrito");
    lista.replaceChildren();

    let unidades = 0;
    carrito.forEach(function (item) {
        unidades = unidades + item.cantidad;
    });
    document.getElementById("cantidadCarrito").textContent = unidades;
    document.getElementById("totalCarrito").textContent = "Total: " + formatearPrecio(totalCarrito());

    if (carrito.length === 0) {
        const vacio = document.createElement("li");
        vacio.className = "carrito-vacio";
        vacio.textContent = "Tu carrito está vacío.";
        lista.appendChild(vacio);
        return;
    }

    carrito.forEach(function (item) {
        const fila = document.createElement("li");
        fila.className = "item-carrito";

        const nombre = document.createElement("span");
        nombre.className = "nombre";
        nombre.textContent = item.descripcion;
        fila.appendChild(nombre);

        const detalles = [];
        if (item.talle) { detalles.push("Talle: " + item.talle); }
        if (item.medidas) { detalles.push("Medidas: " + item.medidas); }
        if (detalles.length > 0) {
            const detalle = document.createElement("span");
            detalle.className = "detalle-item";
            detalle.textContent = detalles.join(" · ");
            fila.appendChild(detalle);
        }

        const controles = document.createElement("div");
        controles.className = "fila-item";

        const cantidad = document.createElement("div");
        cantidad.className = "cantidad";
        const menos = document.createElement("button");
        menos.type = "button";
        menos.textContent = "−";
        menos.setAttribute("aria-label", "Una unidad menos");
        menos.onclick = function () { cambiarCantidad(item.id, -1); };
        const numero = document.createElement("span");
        numero.textContent = item.cantidad;
        const mas = document.createElement("button");
        mas.type = "button";
        mas.textContent = "+";
        mas.setAttribute("aria-label", "Una unidad más");
        mas.onclick = function () { cambiarCantidad(item.id, 1); };
        cantidad.appendChild(menos);
        cantidad.appendChild(numero);
        cantidad.appendChild(mas);

        const subtotal = document.createElement("strong");
        subtotal.textContent = formatearPrecio(item.precio * item.cantidad);

        const quitar = document.createElement("button");
        quitar.type = "button";
        quitar.className = "quitar";
        quitar.textContent = "✕";
        quitar.setAttribute("aria-label", "Quitar del carrito");
        quitar.onclick = function () { quitarDelCarrito(item.id); };

        controles.appendChild(cantidad);
        controles.appendChild(subtotal);
        controles.appendChild(quitar);
        fila.appendChild(controles);
        lista.appendChild(fila);
    });
}

function abrirCarrito() {
    document.getElementById("panelCarrito").classList.remove("oculto");
    document.getElementById("fondoCarrito").classList.remove("oculto");
}

function cerrarCarrito() {
    document.getElementById("panelCarrito").classList.add("oculto");
    document.getElementById("fondoCarrito").classList.add("oculto");
}

// Arma el texto del pedido que se envía por WhatsApp o por mail
function textoPedido() {
    let texto = "Hola! Quiero hacer este pedido:\n";
    carrito.forEach(function (item) {
        texto = texto + "• " + item.cantidad + " x " + item.descripcion;
        const detalles = [];
        if (item.talle) { detalles.push("Talle " + item.talle); }
        if (item.medidas) { detalles.push(item.medidas); }
        if (detalles.length > 0) {
            texto = texto + " (" + detalles.join(", ") + ")";
        }
        texto = texto + " - " + formatearPrecio(item.precio * item.cantidad) + "\n";
    });
    texto = texto + "\nTotal: " + formatearPrecio(totalCarrito());
    return texto;
}

function pedirPorWhatsapp() {
    if (carrito.length === 0) {
        alert("Primero agregá productos al carrito.");
        return;
    }
    if (!CONFIG.whatsapp) {
        alert("El número de WhatsApp todavía no está cargado. Probá por mail.");
        return;
    }
    window.open(
        "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(textoPedido()),
        "_blank",
        "noopener"
    );
}

function pedirPorMail() {
    if (carrito.length === 0) {
        alert("Primero agregá productos al carrito.");
        return;
    }
    window.location.href = "mailto:" + CONFIG.mail +
        "?subject=" + encodeURIComponent("Pedido - Amo Mi Universo") +
        "&body=" + encodeURIComponent(textoPedido());
}

function vaciarCarrito() {
    if (carrito.length === 0) {
        return;
    }
    if (confirm("¿Vaciar el carrito?")) {
        carrito = [];
        guardarCarrito();
        dibujarCarrito();
    }
}

// ---------- Productos ----------

// Crea la tarjeta de un producto: imagen, descripción, talle, medidas, precio y botón
function crearTarjeta(producto) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta";

    tarjeta.appendChild(crearImagen(producto.imagen, producto.descripcion));

    const titulo = document.createElement("h3");
    titulo.textContent = producto.descripcion;
    tarjeta.appendChild(titulo);

    if (producto.talle) {
        const talle = document.createElement("p");
        talle.className = "detalle";
        talle.textContent = "Talle: " + producto.talle;
        tarjeta.appendChild(talle);
    }
    if (producto.medidas) {
        const medidas = document.createElement("p");
        medidas.className = "detalle";
        medidas.textContent = "Medidas: " + producto.medidas;
        tarjeta.appendChild(medidas);
    }

    const precio = document.createElement("p");
    precio.className = "precio";
    precio.textContent = formatearPrecio(producto.precio);
    tarjeta.appendChild(precio);

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton";
    boton.textContent = "Agregar al carrito";
    boton.onclick = function () {
        agregarAlCarrito(producto);
        boton.textContent = "¡Agregado! ✓";
        setTimeout(function () {
            boton.textContent = "Agregar al carrito";
        }, 1200);
    };
    tarjeta.appendChild(boton);

    return tarjeta;
}

// Muestra los productos de una categoría
async function mostrarProductos(idcategoria, nombreCategoria) {
    const grilla = document.getElementById("grilla");
    document.getElementById("tituloSeccion").textContent = nombreCategoria;
    grilla.replaceChildren();
    mostrarMensaje("Cargando...", false);

    try {
        const productos = await pedirJSON("/productos?categoria=" + idcategoria);
        if (productos.length === 0) {
            mostrarMensaje("Todavía no hay productos en esta categoría.", false);
            return;
        }
        mostrarMensaje("", false);
        productos.forEach(function (producto) {
            grilla.appendChild(crearTarjeta(producto));
        });
    } catch (error) {
        mostrarMensaje("No pudimos cargar los productos. Probá de nuevo en un rato.", true);
    }
}

// Muestra un texto informativo en el main (Envíos, Sumate a emprender)
function mostrarInfo(titulo, texto) {
    document.getElementById("tituloSeccion").textContent = titulo;
    document.getElementById("grilla").replaceChildren();
    mostrarMensaje("", false);

    const caja = document.createElement("p");
    caja.className = "info";
    caja.textContent = texto;
    document.getElementById("grilla").appendChild(caja);
}

// Carga las categorías en la lista desplegable del nav
async function cargarCategoriasNav() {
    const lista = document.getElementById("listaCategorias");
    try {
        const categorias = await pedirJSON("/categorias");
        categorias.forEach(function (categoria) {
            const item = document.createElement("li");
            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = categoria.descripcion;
            boton.onclick = function () {
                lista.classList.add("oculto");
                mostrarProductos(categoria.idcategoria, categoria.descripcion);
            };
            item.appendChild(boton);
            lista.appendChild(item);
        });
    } catch (error) {
        mostrarMensaje("No pudimos cargar las categorías.", true);
    }
}

// Pone la dirección de cada red en los íconos (según CONFIG de arriba)
function configurarRedes() {
    document.querySelectorAll("[data-red]").forEach(function (enlace) {
        const red = enlace.dataset.red;
        let url = "";
        if (red === "whatsapp" && CONFIG.whatsapp) { url = "https://wa.me/" + CONFIG.whatsapp; }
        if (red === "facebook") { url = CONFIG.facebook; }
        if (red === "instagram") { url = CONFIG.instagram; }
        if (red === "mail") { url = "mailto:" + CONFIG.mail; }

        if (url) {
            enlace.href = url;
            if (red !== "mail") {
                enlace.target = "_blank";
                enlace.rel = "noreferrer";
            }
        } else {
            enlace.onclick = function (evento) {
                evento.preventDefault();
                alert("Este enlace todavía no está disponible.");
            };
        }
    });
}

function iniciarIndex() {
    // abrir y cerrar la lista desplegable
    const lista = document.getElementById("listaCategorias");
    document.getElementById("btnCategorias").onclick = function (evento) {
        evento.stopPropagation();
        lista.classList.toggle("oculto");
    };
    // cerrar la lista al hacer clic en cualquier otro lugar
    document.addEventListener("click", function () {
        lista.classList.add("oculto");
    });

    // textos informativos (se pueden editar acá)
    document.getElementById("linkEmprender").onclick = function (evento) {
        evento.preventDefault();
        mostrarInfo("Sumate a emprender",
            "¿Querés tener tu propio emprendimiento? Escribinos por Instagram (@amomiuniverso) o por mail y te contamos cómo sumarte.");
    };
    document.getElementById("linkEnvios").onclick = function (evento) {
        evento.preventDefault();
        mostrarInfo("Envíos",
            "Consultanos por Instagram (@amomiuniverso) o por mail para coordinar tu envío.");
    };

    // si la imagen de la olla no existe, se oculta
    document.getElementById("imgEssen").onerror = function () {
        this.style.display = "none";
    };

    // catálogos: si todavía no tienen dirección, avisar en lugar de saltar arriba
    ["linkBagues", "linkUnlock"].forEach(function (id) {
        const enlace = document.getElementById(id);
        enlace.onclick = function (evento) {
            if (enlace.getAttribute("href") === "#") {
                evento.preventDefault();
                mostrarMensaje("El catálogo estará disponible muy pronto.", false);
            }
        };
    });

    // carrito
    document.getElementById("btnCarrito").onclick = abrirCarrito;
    document.getElementById("btnCerrarCarrito").onclick = cerrarCarrito;
    document.getElementById("fondoCarrito").onclick = cerrarCarrito;
    document.getElementById("btnPedirWhatsapp").onclick = pedirPorWhatsapp;
    document.getElementById("btnPedirMail").onclick = pedirPorMail;
    document.getElementById("btnVaciar").onclick = vaciarCarrito;
    document.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape") {
            cerrarCarrito();
        }
    });
    cargarCarrito();
    dibujarCarrito();

    configurarRedes();
    cargarCategoriasNav();
    mostrarProductos(1, "Promos"); // al inicio se muestran las promos (categoría 1)
}

// =====================================================
// PÁGINA DEL ADMINISTRADOR (administrador.html)
// =====================================================

let categoriasAdmin = [];

// Pide la clave una vez y la guarda mientras la pestaña esté abierta
function obtenerClave(forzarNueva) {
    if (forzarNueva) {
        sessionStorage.removeItem("claveAdmin");
    }
    let clave = sessionStorage.getItem("claveAdmin");
    if (!clave) {
        clave = prompt("Clave de administrador:");
        if (clave) {
            sessionStorage.setItem("claveAdmin", clave);
        }
    }
    return clave || "";
}

// Petición al servidor con la clave; si es incorrecta, la vuelve a pedir
async function pedirAdmin(url, metodo, cuerpo, reintento) {
    const opciones = {
        method: metodo,
        headers: { "x-clave": obtenerClave(reintento) }
    };
    if (cuerpo) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(cuerpo);
    }
    try {
        return await pedirJSON(url, opciones);
    } catch (error) {
        if (error.estado === 401 && !reintento) {
            return pedirAdmin(url, metodo, cuerpo, true);
        }
        throw error;
    }
}

// Lee un archivo elegido y lo devuelve como texto base64
function leerArchivo(archivo) {
    return new Promise(function (resolver, rechazar) {
        const lector = new FileReader();
        lector.onload = function () { resolver(lector.result); };
        lector.onerror = function () { rechazar(new Error("No se pudo leer el archivo")); };
        lector.readAsDataURL(archivo);
    });
}

// Sube la imagen elegida al servidor y devuelve el nombre con el que quedó guardada
async function subirImagen(archivo) {
    if (archivo.size > 5 * 1024 * 1024) {
        throw new Error("La imagen es muy pesada (máximo 5 MB)");
    }
    const datos = await leerArchivo(archivo);
    const respuesta = await pedirAdmin("/imagenes", "POST", { nombre: archivo.name, datos: datos });
    return respuesta.archivo;
}

// Cambia la imagen de un producto que ya está cargado
async function cambiarImagen(id, archivo) {
    try {
        mostrarMensaje("Subiendo imagen...", false);
        const nombre = await subirImagen(archivo);
        await pedirAdmin("/productos/" + id + "/imagen", "PUT", { imagen: nombre });
        mostrarMensaje("Imagen actualizada.", false);
        await cargarTabla();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

// Llena el select de categorías del formulario
function llenarSelectCategorias() {
    const select = document.getElementById("nuevaCategoria");
    select.replaceChildren();
    categoriasAdmin.forEach(function (categoria) {
        const opcion = document.createElement("option");
        opcion.value = categoria.idcategoria;
        opcion.textContent = categoria.descripcion;
        select.appendChild(opcion);
    });
}

// Crea una celda de la tabla con un campo de texto o número
function crearCeldaCampo(tipo, valor, clase) {
    const celda = document.createElement("td");
    const campo = document.createElement("input");
    campo.type = tipo;
    if (tipo === "number") {
        campo.min = "0";
        campo.step = "0.01";
    }
    if (clase) {
        campo.className = clase;
    }
    campo.value = valor;
    celda.appendChild(campo);
    return { celda: celda, campo: campo };
}

// Dibuja la tabla de productos
async function cargarTabla() {
    const cuerpo = document.getElementById("cuerpoTabla");
    cuerpo.replaceChildren();

    const productos = await pedirJSON("/productos");
    if (productos.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 7;
        celda.textContent = "Todavía no hay productos cargados.";
        fila.appendChild(celda);
        cuerpo.appendChild(fila);
        return;
    }

    productos.forEach(function (producto) {
        const fila = document.createElement("tr");

        // imagen + botón para elegir otra
        const celdaImagen = document.createElement("td");
        celdaImagen.appendChild(crearImagen(producto.imagen, producto.descripcion));
        const campoArchivo = document.createElement("input");
        campoArchivo.type = "file";
        campoArchivo.accept = "image/png, image/jpeg, image/webp, image/gif";
        campoArchivo.className = "oculto";
        campoArchivo.onchange = function () {
            if (campoArchivo.files[0]) {
                cambiarImagen(producto.idproducto, campoArchivo.files[0]);
            }
        };
        const botonImagen = document.createElement("button");
        botonImagen.type = "button";
        botonImagen.className = "secundario";
        botonImagen.textContent = "Cambiar imagen";
        botonImagen.onclick = function () { campoArchivo.click(); };
        celdaImagen.appendChild(botonImagen);
        celdaImagen.appendChild(campoArchivo);

        // descripción y categoría
        const celdaDescripcion = document.createElement("td");
        celdaDescripcion.textContent = producto.descripcion;
        const celdaCategoria = document.createElement("td");
        celdaCategoria.textContent = producto.nombreCategoria;

        // talle, medidas y precio (se pueden modificar)
        const talle = crearCeldaCampo("text", producto.talle || "", "corto");
        talle.campo.maxLength = 30;
        const medidas = crearCeldaCampo("text", producto.medidas || "", "medio");
        medidas.campo.maxLength = 50;
        const precio = crearCeldaCampo("number", producto.precio, "");

        // botones
        const celdaAcciones = document.createElement("td");
        const botonGuardar = document.createElement("button");
        botonGuardar.type = "button";
        botonGuardar.textContent = "Guardar cambios";
        botonGuardar.onclick = function () {
            guardarCambios(producto.idproducto, precio.campo.value, talle.campo.value, medidas.campo.value);
        };
        const botonEliminar = document.createElement("button");
        botonEliminar.type = "button";
        botonEliminar.className = "eliminar";
        botonEliminar.textContent = "Eliminar";
        botonEliminar.onclick = function () {
            eliminarProducto(producto.idproducto, producto.descripcion);
        };
        celdaAcciones.appendChild(botonGuardar);
        celdaAcciones.appendChild(document.createTextNode(" "));
        celdaAcciones.appendChild(botonEliminar);

        fila.appendChild(celdaImagen);
        fila.appendChild(celdaDescripcion);
        fila.appendChild(celdaCategoria);
        fila.appendChild(talle.celda);
        fila.appendChild(medidas.celda);
        fila.appendChild(precio.celda);
        fila.appendChild(celdaAcciones);
        cuerpo.appendChild(fila);
    });
}

async function agregarProducto() {
    const descripcion = document.getElementById("nuevaDescripcion").value.trim();
    const categoria = document.getElementById("nuevaCategoria").value;
    const precio = document.getElementById("nuevoPrecio").value;
    const talle = document.getElementById("nuevoTalle").value.trim();
    const medidas = document.getElementById("nuevasMedidas").value.trim();
    const archivoImagen = document.getElementById("nuevaImagen").files[0];

    if (descripcion === "" || precio === "") {
        mostrarMensaje("Completá la descripción y el precio.", true);
        return;
    }
    try {
        let imagen = "";
        if (archivoImagen) {
            mostrarMensaje("Subiendo imagen...", false);
            imagen = await subirImagen(archivoImagen);
        }
        await pedirAdmin("/productos", "POST", { descripcion, categoria, precio, talle, medidas, imagen });
        document.getElementById("nuevaDescripcion").value = "";
        document.getElementById("nuevoPrecio").value = "";
        document.getElementById("nuevoTalle").value = "";
        document.getElementById("nuevasMedidas").value = "";
        document.getElementById("nuevaImagen").value = "";
        document.getElementById("vistaPrevia").classList.add("oculto");
        mostrarMensaje("Producto agregado.", false);
        await cargarTabla();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function guardarCambios(id, precio, talle, medidas) {
    if (precio === "" || Number(precio) < 0) {
        mostrarMensaje("Escribí un precio válido.", true);
        return;
    }
    try {
        await pedirAdmin("/productos/" + id, "PUT", { precio, talle, medidas });
        mostrarMensaje("Cambios guardados.", false);
        await cargarTabla();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function eliminarProducto(id, descripcion) {
    if (!confirm("¿Eliminar \"" + descripcion + "\"?")) {
        return;
    }
    try {
        await pedirAdmin("/productos/" + id, "DELETE");
        mostrarMensaje("Producto eliminado.", false);
        await cargarTabla();
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function agregarCategoria() {
    const campo = document.getElementById("nuevaCategoriaNombre");
    const descripcion = campo.value.trim();
    if (descripcion === "") {
        mostrarMensaje("Escribí el nombre de la categoría.", true);
        return;
    }
    try {
        await pedirAdmin("/categorias", "POST", { descripcion });
        campo.value = "";
        categoriasAdmin = await pedirJSON("/categorias");
        llenarSelectCategorias();
        mostrarMensaje("Categoría agregada.", false);
    } catch (error) {
        mostrarMensaje(error.message, true);
    }
}

async function iniciarAdmin() {
    document.getElementById("btnAgregar").onclick = agregarProducto;
    document.getElementById("btnAgregarCategoria").onclick = agregarCategoria;
    document.getElementById("nuevaImagen").onchange = function () {
        const vista = document.getElementById("vistaPrevia");
        const archivo = this.files[0];
        if (archivo) {
            vista.src = URL.createObjectURL(archivo);
            vista.classList.remove("oculto");
        } else {
            vista.classList.add("oculto");
        }
    };

    try {
        // verificar la clave antes de mostrar nada
        await pedirAdmin("/admin/verificar", "GET");
        categoriasAdmin = await pedirJSON("/categorias");
        llenarSelectCategorias();
        await cargarTabla();
    } catch (error) {
        sessionStorage.removeItem("claveAdmin");
        mostrarMensaje(
            error.estado === 401
                ? "Clave incorrecta. Actualizá la página para intentar de nuevo."
                : "No se pudo conectar con el servidor.",
            true
        );
    }
}

// =====================================================
// Programa principal: según la página, se inicia lo que corresponde
// =====================================================
if (document.getElementById("grilla")) {
    iniciarIndex();
}
if (document.getElementById("tablaProductos")) {
    iniciarAdmin();
}
