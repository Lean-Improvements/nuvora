---
title: Primeros pasos
nav_order: 2
description: Instalar Nuvora y arrancarla en tu equipo con Windows.
---

# Primeros pasos
{: .no_toc }

Nuvora se usa en tu propio equipo: los datos se guardan en él y no salen de ahí. Esta página explica cómo instalarla y arrancarla en Windows.

1. TOC
{:toc}

## Qué necesitas

- **Windows 10 u 11** con **PowerShell** (viene instalado).
- **Node.js 20 o posterior**. Descárgalo de la web oficial de Node.js (versión LTS) e instálalo con las opciones por defecto.
- **Git**, para descargar el código.
- Un navegador actual (Edge, Chrome o Firefox).

Para comprobar que Node.js está instalado, abre PowerShell y escribe:

```powershell
node --version
npm --version
```

Si ves dos números de versión, está listo.

## Cómo descargar Nuvora

1. Abre PowerShell.
2. Ve a la carpeta donde quieras guardarla, por ejemplo tus documentos:

   ```powershell
   cd $HOME\Documents
   ```

3. Descarga el código y entra en la carpeta (cambia la dirección por la del repositorio):

   ```powershell
   git clone https://github.com/ismaelml-lang/nuvora.git
   cd nuvora
   ```

## Cómo instalar y arrancar

Ejecuta estos comandos uno a uno, dentro de la carpeta `nuvora`:

```powershell
# 1. Crea el fichero de configuración si no existe
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

# 1 bis. Crea la clave que firma las sesiones (la añade a .env)
node -e "console.log('AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))" | Add-Content .env

# 2. Instala las dependencias
npm install

# 3. Crea la base de datos (prisma/dev.db)
npx prisma migrate dev

# 4. Carga un año de gastos de ejemplo
npm run seed

# 5. Arranca Nuvora
npm run dev
```

Cuando veas el mensaje `Ready`, abre en el navegador:

**<http://localhost:3000>**

Verás la pantalla para entrar. Crea tu cuenta o usa la de demostración (ver [Tu cuenta]({{ '/cuenta/' | relative_url }})).

{: .nota }
Los pasos 1 a 4 solo hacen falta la primera vez. A partir de entonces basta con `npm run dev`.

## Cómo pararla

En la ventana de PowerShell donde está arrancada, pulsa **Ctrl + C**.

## Los datos de ejemplo

`npm run seed` carga los datos de la **cuenta de demostración** (`demo@nuvora.test`, contraseña `nuvora-demo`): una persona de ejemplo, **Alex**, con un año de tickets, facturas, nóminas, cuentas, presupuestos, garantías, reclamaciones, metas, personas con las que comparte gastos (Ana y Pablo) y amigos. Todo es ficticio.

{: .aviso }
`npm run seed` **borra los datos de la cuenta de demostración** y vuelve a cargar los de ejemplo. Las demás cuentas no se tocan.

## Tickets de prueba

Para probar la subida sin usar tus tickets, genera documentos de ejemplo:

```powershell
npm run samples
```

Se crean en las carpetas `demo-facturas`, `samples` y `pruebas-manuales`. Cada una trae un fichero `LEEME.md` que explica qué caso prueba cada documento. Este comando no sube nada: los subes tú desde [Subir]({{ '/subir/' | relative_url }}).

## Si algo no funciona

| Problema | Qué hacer |
| --- | --- |
| `npm` no se reconoce como comando | Instala Node.js y abre una ventana nueva de PowerShell. |
| PowerShell no deja ejecutar `npm` por la directiva de ejecución | Ejecuta `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y vuelve a probar. |
| El puerto 3000 está ocupado | Cierra la otra aplicación o arranca con `npm run dev -- -p 3001` y abre <http://localhost:3001>. |
| La página sale vacía o con errores de base de datos | Comprueba que existe el fichero `.env` y vuelve a ejecutar `npx prisma migrate dev`. |
