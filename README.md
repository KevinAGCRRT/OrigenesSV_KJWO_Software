# Orígenes SV — ERP/POS

Sistema ERP/POS desarrollado para Restaurante Orígenes SV, orientado a la gestión de operaciones administrativas y comerciales del restaurante, incluyendo ventas, inventario, compras, caja y otras funcionalidades de gestión.

El proyecto está desarrollado mediante una arquitectura cliente-servidor, con un frontend encargado de la interfaz de usuario, un backend que gestiona la lógica de negocio y una base de datos SQL Server para la persistencia de información.

## Tecnologías

### Frontend

- React
- Vite
- JavaScript
- [Tecnologías adicionales utilizadas en el frontend]

### Backend

- Node.js
- Express
- CommonJS
- SQL Server
- `mssql`
- `jsonwebtoken`
- `bcrypt`
- `dotenv`
- `cors`

### Base de datos

- Microsoft SQL Server

---

# Requisitos previos

Para ejecutar el proyecto se requiere:

- Git.
- Node.js y npm.
- Microsoft SQL Server.
- SQL Server Management Studio (SSMS), recomendado para la administración de la base de datos.

---

# Instalación del proyecto

## 1. Clonar el repositorio

```bash
git clone https://github.com/KevinAGCRRT/OrigenesSV_KJWO_Software.git
```

Ingresar a la carpeta del proyecto:

```bash
cd OrigenesSV_KJWO_Software
```

## 2. Configuración de la base de datos

1. Iniciar SQL Server.
2. Crear o restaurar la base de datos del proyecto.
3. Ejecutar los scripts SQL o migraciones correspondientes, respetando el orden de ejecución establecido.
4. Verificar que la base de datos se encuentre disponible para la conexión del backend.

La base de datos debe estar preparada antes de iniciar el backend.

## 3. Configuración del backend

Ingresar a la carpeta del backend:

```bash
cd src/backend
```

Instalar dependencias:

```bash
npm install
```

### Configuración de variables de entorno

Crear el archivo `.env` a partir del archivo `.env.example`.

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configurar las variables de entorno en el archivo `.env`:

```dotenv
PORT=3000

DB_SERVER=localhost
DB_PORT=1434
DB_DATABASE=bd_restaurante
DB_USER=sa
DB_PASSWORD=CAMBIAR_PASSWORD

JWT_SECRET=GENERAR_SECRETO_JWT
JWT_EXPIRES_IN=8h
```

### Generar una clave JWT

Se puede generar una clave aleatoria utilizando Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copiar el resultado y utilizarlo como valor de `JWT_SECRET`.

Las credenciales de SQL Server y la clave JWT deben configurarse de acuerdo con el entorno local de ejecución.

### Ejecutar el backend

```bash
npm run dev
```

El backend se ejecutará en el puerto configurado en `PORT`.

Por defecto:

```text
http://localhost:3000
```

## 4. Configuración del frontend

Desde la raíz del proyecto, ingresar a la carpeta del frontend.

> La ruta exacta debe corresponder a la estructura del repositorio.

Instalar las dependencias:

```bash
npm install
```

### Ejecutar el frontend

```bash
npm run dev
```

Vite mostrará en la terminal la dirección local en la que estará disponible la aplicación.

Por defecto, normalmente:

```text
http://localhost:5173
```

---

# Ejecución del sistema

Para ejecutar el sistema completo, se deben iniciar los componentes necesarios:

| Componente | Acción |
|---|---|
| SQL Server | Iniciar el servicio y verificar la base de datos. |
| Backend | Ejecutar `npm run dev` dentro de `src/backend`. |
| Frontend | Ejecutar `npm run dev` dentro de la carpeta del frontend. |

Una vez iniciados los componentes, ingresar a la URL proporcionada por Vite para acceder a la aplicación.

---

# Estructura general del proyecto

```text
OrigenesSV_KJWO_Software/
│
├── src/
│   ├── backend/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── index.js
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   └── .env.example
│   │
│   └── [frontend]/
│       ├── src/
│       ├── public/
│       ├── package.json
│       └── ...
│
├── [scripts de base de datos]
│
├── README.md
└── .gitignore
```

La estructura anterior representa la organización general del proyecto y debe ajustarse a la estructura real del repositorio.

---

# Seguridad y configuración

- El archivo `.env` contiene configuraciones privadas y no debe subirse al repositorio.
- El archivo `.env.example` proporciona una plantilla de configuración.
- Las claves JWT deben ser privadas.
- Se recomienda utilizar una base de datos local o de pruebas para evaluaciones y pruebas del sistema.
- Las credenciales deben configurarse de acuerdo con el entorno de ejecución.

---

# Solución de problemas

### Error de conexión a SQL Server

Verificar que SQL Server esté activo, que el puerto configurado sea correcto y que las credenciales de conexión sean válidas.

### Error de variables de entorno

Verificar que el archivo `.env` se encuentre dentro de la carpeta del backend y que las variables estén configuradas correctamente.

### Error al ejecutar el frontend o backend

Verificar que las dependencias estén instaladas:

```bash
npm install
```

Y comprobar que los scripts correspondientes estén definidos en los archivos `package.json`.

---

**Proyecto académico — Restaurante Orígenes SV.**