
const sql = require("mssql");
const dotenv = require("dotenv");

dotenv.config();

const connectionSettings = {
    server: process.env.DB_SERVER || "localhost",
    port: Number(process.env.DB_PORT || 1434),
    database: process.env.DB_DATABASE || "bd_restaurante",
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        encrypt: true,
        trustServerCertificate: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Si SQL Server falla, se espera este tiempo antes de volver a intentar
// la conexión (evita saturar el servidor con un intento por cada petición).
const ESPERA_REINTENTO_MS = 5000;

let poolConectado = null;   // pool listo para usar
let conexionEnCurso = null; // intento de conexión que está ocurriendo ahora
let ultimoError = null;
let momentoUltimoError = 0;

// Devuelve el pool conectado. Si SQL Server no está disponible, rechaza la
// promesa (el try/catch del controlador responde 500) sin tumbar el proceso,
// y en una petición posterior vuelve a intentar conectar.
function conectar() {
    if (poolConectado) {
        return Promise.resolve(poolConectado);
    }

    if (conexionEnCurso) {
        return conexionEnCurso;
    }

    if (ultimoError && Date.now() - momentoUltimoError < ESPERA_REINTENTO_MS) {
        return Promise.reject(ultimoError);
    }

    const pool = new sql.ConnectionPool(connectionSettings);

    // Errores del pool ya conectado (SQL Server se reinicia, se pierde la red...).
    // Sin este listener, un evento "error" sin manejar cerraría el proceso.
    pool.on("error", error => {
        console.error("Error en el pool de SQL Server:", error.message);
    });

    conexionEnCurso = pool.connect()
        .then(() => {
            console.log("Conexión a SQL Server establecida correctamente");
            poolConectado = pool;
            ultimoError = null;
            return pool;
        })
        .catch(error => {
            console.error("Error al conectar con SQL Server:", error.message);
            ultimoError = error;
            momentoUltimoError = Date.now();
            pool.close().catch(() => {});
            throw error; // lo recibe el try/catch del controlador
        })
        .finally(() => {
            conexionEnCurso = null;
        });

    return conexionEnCurso;
}
// Crear un único pool de conexión para todo el backend

    const poolPromise = {
    then: (alResolver, alRechazar) => conectar().then(alResolver, alRechazar),
    catch: alRechazar => conectar().catch(alRechazar),
    finally: alTerminar => conectar().finally(alTerminar)};
// Función compatible con módulos que necesiten obtener la conexión
const getConnection = () => poolPromise;

conectar().catch(() => {});

module.exports = {
    sql,
    poolPromise,
    getConnection
};
