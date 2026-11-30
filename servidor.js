// importar la conexión creada en el archivo conexion.js
const conexion = require("./conexion");

// módulos para guardar las imágenes subidas
const fs = require("fs");
const path = require("path");
const CARPETA_IMAGENES = path.join(__dirname, "public", "imagenes");

// crear un servidor
const express = require("express");       // importa el módulo express
const servidor = express();               // crea un objeto llamado servidor
// activar el servidor en el puerto 3000
const puerto = process.env.PORT;
servidor.listen(puerto,
    function () {
        console.log("Servidor activo");
        prepararBase();                   // agrega las columnas talle y medidas si faltan
    }
);

// Definir que entienda formato json y html
servidor.use(express.json({ limit: "10mb" }));   // 10mb para poder recibir imágenes
servidor.use(express.urlencoded({ extended: true }));

// Definir la carpeta pública para el frontend
servidor.use(express.static("public"));

// ---------------------------------------------------------------
// Clave del administrador (CAMBIALA por una tuya)
// Se pide al abrir administrador.html y protege agregar, modificar y eliminar
// ---------------------------------------------------------------
const CLAVE_ADMIN = "losamoporsiempre";

function soloAdmin(req, res, next) {
    if (req.headers["x-clave"] !== CLAVE_ADMIN) {
        return res.status(401).json({ error: "Clave incorrecta" });
    }
    next();
}

// ---------------------------------------------------------------
// Al iniciar: si la tabla productos no tiene las columnas talle y
// medidas, las crea (equivale a ejecutar agregar_talle_medidas.sql)
// ---------------------------------------------------------------
async function prepararBase() {
    try {
        const [columnas] = await conexion.query(
            `SELECT COLUMN_NAME AS nombre FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'productos'`
        );
        const nombres = columnas.map(function (c) { return c.nombre; });
        if (!nombres.includes("talle")) {
            await conexion.query(
                "ALTER TABLE productos ADD COLUMN talle VARCHAR(30) NOT NULL DEFAULT '' AFTER precio"
            );
            console.log("Columna talle agregada");
        }
        if (!nombres.includes("medidas")) {
            await conexion.query(
                "ALTER TABLE productos ADD COLUMN medidas VARCHAR(50) NOT NULL DEFAULT '' AFTER talle"
            );
            console.log("Columna medidas agregada");
        }
    } catch (error) {
        console.error("No se pudo revisar la tabla productos:", error.message);
    }
}

// Escribir las peticiones al servidor: GET y POST

// ---------- Pública: lo usa index.html ----------

// Lista de categorías
servidor.get("/categorias", async function (req, res) {
    try {
        const [filas] = await conexion.query(
            "SELECT idcategoria, descripcion FROM categorias ORDER BY idcategoria"
        );
        res.json(filas);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudieron leer las categorías" });
    }
});

// Lista de productos (opcional: /productos?categoria=1)
servidor.get("/productos", async function (req, res) {
    try {
        let sql = `SELECT p.idproducto, p.descripcion, p.precio, p.talle, p.medidas,
                          p.imagen, p.categoria, c.descripcion AS nombreCategoria
                   FROM productos p
                   JOIN categorias c ON c.idcategoria = p.categoria`;
        const parametros = [];
        if (req.query.categoria) {
            sql += " WHERE p.categoria = ?";
            parametros.push(req.query.categoria);
        }
        sql += " ORDER BY p.descripcion";
        const [filas] = await conexion.query(sql, parametros);
        res.json(filas);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudieron leer los productos" });
    }
});

// ---------- Administrador: lo usa administrador.html ----------

// Verificar la clave
servidor.get("/admin/verificar", soloAdmin, function (req, res) {
    res.json({ ok: true });
});

// Agregar un producto
servidor.post("/productos", soloAdmin, async function (req, res) {
    try {
        const { descripcion, precio, imagen, categoria, talle, medidas } = req.body;
        if (!descripcion || !categoria || isNaN(parseFloat(precio))) {
            return res.status(400).json({ error: "Completá descripción, categoría y precio" });
        }
        await conexion.query(
            "INSERT INTO productos (descripcion, precio, talle, medidas, imagen, categoria) VALUES (?, ?, ?, ?, ?, ?)",
            [
                descripcion.trim(),
                parseFloat(precio),
                String(talle || "").trim().slice(0, 30),
                String(medidas || "").trim().slice(0, 50),
                (imagen || "").trim(),
                categoria
            ]
        );
        res.json({ ok: true });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "Ya existe un producto con esa descripción" });
        }
        console.error(error);
        res.status(500).json({ error: "No se pudo agregar el producto" });
    }
});

// Modificar precio, talle y medidas de un producto (se envían los que cambian)
servidor.put("/productos/:id", soloAdmin, async function (req, res) {
    try {
        const campos = [];
        const valores = [];

        if (req.body.precio !== undefined) {
            const precio = parseFloat(req.body.precio);
            if (isNaN(precio) || precio < 0) {
                return res.status(400).json({ error: "Precio inválido" });
            }
            campos.push("precio = ?");
            valores.push(precio);
        }
        if (req.body.talle !== undefined) {
            campos.push("talle = ?");
            valores.push(String(req.body.talle).trim().slice(0, 30));
        }
        if (req.body.medidas !== undefined) {
            campos.push("medidas = ?");
            valores.push(String(req.body.medidas).trim().slice(0, 50));
        }
        if (campos.length === 0) {
            return res.status(400).json({ error: "No hay nada para modificar" });
        }

        valores.push(req.params.id);
        await conexion.query(
            "UPDATE productos SET " + campos.join(", ") + " WHERE idproducto = ?",
            valores
        );
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudo modificar el producto" });
    }
});

// Eliminar un producto
servidor.delete("/productos/:id", soloAdmin, async function (req, res) {
    try {
        await conexion.query("DELETE FROM productos WHERE idproducto = ?", [req.params.id]);
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudo eliminar el producto" });
    }
});

// Agregar una categoría (por ejemplo: Aromatizantes)
servidor.post("/categorias", soloAdmin, async function (req, res) {
    try {
        const descripcion = (req.body.descripcion || "").trim();
        if (!descripcion) {
            return res.status(400).json({ error: "Escribí el nombre de la categoría" });
        }
        await conexion.query("INSERT INTO categorias (descripcion) VALUES (?)", [descripcion]);
        res.json({ ok: true });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "Esa categoría ya existe" });
        }
        console.error(error);
        res.status(500).json({ error: "No se pudo agregar la categoría" });
    }
});

// Subir una imagen: se guarda en public/imagenes y devuelve el nombre del archivo
servidor.post("/imagenes", soloAdmin, async function (req, res) {
    try {
        const { nombre, datos } = req.body;
        const partes = /^data:image\/(jpeg|png|webp|gif);base64,(.+)$/.exec(datos || "");
        if (!partes) {
            return res.status(400).json({ error: "El archivo tiene que ser una imagen JPG, PNG, WEBP o GIF" });
        }
        const buffer = Buffer.from(partes[2], "base64");
        if (buffer.length > 5 * 1024 * 1024) {
            return res.status(400).json({ error: "La imagen es muy pesada (máximo 5 MB)" });
        }
        const extension = partes[1] === "jpeg" ? "jpg" : partes[1];
        // nombre seguro: sin tildes ni caracteres raros, más un número para que no se repita
        const base = path.parse(nombre || "imagen").name
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z0-9_-]/g, "_")
            .slice(0, 25) || "imagen";
        const archivo = base + "_" + Date.now() + "." + extension;
        await fs.promises.mkdir(CARPETA_IMAGENES, { recursive: true });
        await fs.promises.writeFile(path.join(CARPETA_IMAGENES, archivo), buffer);
        res.json({ archivo: archivo });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudo guardar la imagen" });
    }
});

// Cambiar la imagen de un producto
servidor.put("/productos/:id/imagen", soloAdmin, async function (req, res) {
    try {
        const imagen = (req.body.imagen || "").trim();
        if (!/^[A-Za-z0-9_.-]{1,50}$/.test(imagen)) {
            return res.status(400).json({ error: "Nombre de imagen inválido" });
        }
        await conexion.query(
            "UPDATE productos SET imagen = ? WHERE idproducto = ?",
            [imagen, req.params.id]
        );
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "No se pudo cambiar la imagen" });
    }
});
