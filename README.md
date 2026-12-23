# Nuvora

Gestor premium de gastos, ingresos y ahorro a partir de tus tickets y facturas. Haces una foto o subes el PDF y Nuvora lee el comercio, los productos y el total, comprueba que no te cobren de más, detecta cargos repetidos y clasifica el gasto.

A diferencia de la app de un banco, trabaja con **lo que compras**, no solo con cuánto pagas:
- sigue **garantías y devoluciones**;
- te escribe las **reclamaciones**;
- calcula **tu propia inflación** y detecta la **reduflación**;
- te dice dónde hacer **la compra más barata**, también con lo que han encontrado **tus amigos**, sin ver sus tickets;
- cuenta el **ahorro que ya has conseguido**;
- junta **todas tus tarjetas y el efectivo**;
- apunta tus **ingresos** y te dice **cuánto te queda hasta la próxima nómina** y qué parte de lo que ganas ahorras;
- responde **preguntas** sobre tus gastos;
- prepara los gastos que pueden desgravar en la **renta**;
- y te ayuda a ahorrar para tus **metas**.

## Puesta en marcha

```powershell
npm install
npx prisma migrate dev   # crea prisma/dev.db
npm run seed             # carga un año de gastos de ejemplo
npm run dev              # http://localhost:3000
```

Copia `.env.example` a `.env` si no existe y añade la clave que firma las sesiones:

```powershell
node -e "console.log('AUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))" | Add-Content .env
```

Abre la app y crea tu cuenta, o entra con la de demostración: `demo@nuvora.test` / `nuvora-demo` (es pública: no la uses para nada real).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests de la lógica (Vitest) |
| `npm run typecheck` | Comprobación de tipos |
| `npm run lint` | ESLint |
| `npm run seed` | Borra los datos de la cuenta de demostración y vuelve a cargar los de ejemplo; las demás cuentas no se tocan. Carga un año de gastos e ingresos, personas, repartos, presupuestos, cuentas, garantías, reclamaciones, metas y amigos |
| `npm run seed:historico` | Vuelve a cargar solo el histórico de gastos, sin borrar lo demás |
| `npm run samples` | Genera tickets y facturas para probar a mano en `demo-facturas/`, `samples/` y `pruebas-manuales/`. Cada carpeta lleva su `LEEME.md`. No los sube a la app |
| `npm run db:migrate` | Aplica cambios del esquema de Prisma |

## Cuentas de usuario

Cada persona tiene su cuenta y **solo ve sus datos**. Se entra con correo y contraseña o con Google.

- **Registro** (`/registro`): nombre, correo y contraseña de al menos 8 caracteres. La contraseña se guarda con scrypt (`src/lib/password.ts`), nunca en claro.
- **Verificación del correo**: al registrarte llega un enlace que caduca en 24 horas y sirve una vez (`/verificar`). Hasta abrirlo no se puede entrar con contraseña; en `/verifica` se pide otro. Se guarda solo el hash del enlace.
- **Entrar** (`/entrar`): sin sesión, cualquier página lleva aquí. Al entrar, siempre vas a Inicio. El middleware (`src/middleware.ts`) lo comprueba.
- **Google**: el botón funciona cuando `.env` tiene `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET`; sin ellos, en desarrollo se ve desactivado con lo que falta y en producción no sale. Solo admite correos que Google ha verificado. Si ya tenías cuenta con ese correo, se vincula a ella (y, si ese correo no estaba confirmado, se anula la contraseña que tuviera).
- **Salir**: en el menú del avatar.

Cómo se consigue que nadie vea datos ajenos (`src/lib/db.ts`):
- `prisma` añade el usuario de la sesión a **cada** consulta y a cada alta. Una pantalla no puede leer ni tocar datos de otro aunque olvide filtrar.
- Los modelos hijos (líneas, repartos, garantías, aportaciones y precios de amigos) se filtran por el dueño de su padre, y no se pueden colgar de algo ajeno.
- `rawPrisma` no filtra: solo lo usan el registro, la entrada y los scripts.
- Los scripts fijan el usuario con `runAsUser` (`src/lib/userContext.ts`).

La sesión es un JWT firmado con `AUTH_SECRET` (Auth.js, `src/auth.ts` y `src/auth.config.ts`).

### Correos

`src/lib/mail.ts` envía los correos con SMTP si `.env` tiene `SMTP_HOST`:

| Variable | Para qué |
| --- | --- |
| `SMTP_HOST`, `SMTP_PORT` | Servidor (587 con STARTTLS; 465 con SSL) |
| `SMTP_USER`, `SMTP_PASSWORD` | Usuario y contraseña del servidor |
| `MAIL_FROM` | Remitente, por ejemplo `Nuvora <no-responder@tudominio.es>` |
| `AUTH_URL` | Dirección pública de la app para los enlaces (si no, la de la petición) |

Sin SMTP, en desarrollo cada correo se guarda en `storage/correos/` (un `.html`) y su enlace sale en la consola de `npm run dev`. En producción, sin SMTP, el registro falla.

### Entrar con Google

1. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crea un **ID de cliente de OAuth** de tipo «Aplicación web».
2. Añade el URI de redirección `http://localhost:3000/api/auth/callback/google` (y el de tu dominio, si la publicas).
3. Copia el ID y el secreto en `.env` como `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` y reinicia `npm run dev`.

## Cómo está organizada

Cinco secciones, siempre en el mismo sitio. Las define `src/lib/nav.ts`, que usan la barra superior, las pestañas de cada sección, la barra inferior del móvil, el buscador y el mapa de Inicio.

| Sección | Pestañas | Para qué |
| --- | --- | --- |
| **Inicio** | — | Lo que te queda hasta la nómina, tu tasa de ahorro, lo que llevas gastado este mes, el ahorro conseguido, «Qué hacer ahora», preguntas, presupuesto, metas, próximos cargos y compartidos |
| **Dinero** | Gastos · Ingresos · Cuentas · Comercios | Lo que entra y lo que sale, con tarjeta, en efectivo o desde cualquier banco |
| **Planificar** | Presupuesto · Suscripciones · Metas · Compartidos | Cuánto gastar, qué pagas cada mes y para qué ahorras |
| **Ahorrar** | Tu ahorro · Reclamaciones · Amigos · Precios · Productos | Lo que ya has ahorrado y dónde ahorrar más |
| **Papeles** | Garantías · Renta · Privacidad | Plazos, deducciones y tus datos |

Cómo te mueves por ella:
- **Subir** está siempre a mano: un botón en la barra superior y, en el móvil, el botón central de la barra inferior.
- **Buscar o preguntar** (Ctrl + K, o `/`) encuentra páginas, comercios y productos, y responde preguntas.
- El menú del avatar lleva a personas, cuentas, privacidad y la descarga de tus datos.

## Qué hace

### Gastos: tickets y facturas

- **Ticket**: lo normal en una tienda o un restaurante. Lleva los precios con IVA incluido y a menudo no trae NIF. Es correcto si los productos suman el total; si no, Nuvora avisa de cuánto te han cobrado de más.
- **Factura**: luz, agua, móvil, seguros, plataformas. Desglosa base e IVA, y se comprueba que base + IVA = total.

Comercio, fecha y total son obligatorios. El NIF no lo es: sin él, el comercio se reconoce por su nombre.

| Estado | Cuándo |
| --- | --- |
| Revisar | Te han cobrado de más, faltan datos o hay avisos sin confirmar (fecha futura, NIF no válido, lectura dudosa) |
| Correcto | Todo cuadra, o ya lo revisaste |
| Duplicado | El mismo ticket o cargo ya estaba (mismo fichero, mismo número, o mismo comercio, importe y fecha) |

**Gastos** lista todo con búsqueda y filtros, muestra el total y tu parte, y lo exporta a CSV. Los filtros son: estado, categoría, comercio, ticket o factura, forma de pago, cuenta, compartido, fechas, importe e incidencias.

### Ingresos

Apuntas a mano lo que te entra: la nómina, las pagas extra, un alquiler que cobras, trabajos por tu cuenta, devoluciones (de Hacienda, por ejemplo) o ventas de segunda mano. De la nómina puedes guardar también el bruto y la retención de IRPF, que sirven para la renta. Nuvora no lee nóminas ni se conecta al banco.

Con eso calcula (`src/lib/domain/income.ts`):
- **cuánto te queda** de la última nómina a la siguiente, cuánto puedes gastar al día para llegar y si, a este ritmo, te sobra o te falta;
- la **tasa de ahorro**: qué parte de lo que ingresas no gastas, en los 3 y en los 12 últimos meses;
- un gráfico de **ingresos y gastos mes a mes**, con lo que te quedó cada mes;
- los **próximos cobros**: si un ingreso se repite cada mes, Nuvora espera el siguiente; «Ya lo he cobrado» lo apunta igual que el anterior, y si se retrasa aparece en «Qué hacer ahora».

Los ingresos también se usan en otras pantallas:
- **Inicio**: «Te quedan X € hasta la nómina» y la tasa de ahorro;
- **Cuentas**: lo que ha entrado en cada una;
- **Presupuesto**: qué parte de tus ingresos se llevan tus límites;
- **Metas**: si lo que te sobra al mes llega para lo que piden;
- **Renta**: ingresos netos del año, bruto del trabajo y retenciones;
- **Pregunta a Nuvora**: «¿cuánto me queda hasta la nómina?», «¿cuánto ingresé este año?», «¿cuánto ahorré en marzo?».

Los gastos cuentan solo tu parte: si un gasto es compartido, lo que pagaron los demás no resta de tus ingresos.

### Cuentas

Tarjetas de distintos bancos, la cuenta de los recibos y el efectivo, en un solo sitio. Cada gasto nuevo se asigna según cómo se pagó:
- domiciliación o transferencia → la cuenta bancaria;
- efectivo → el efectivo;
- tarjeta o Bizum → la cuenta principal.

Se puede cambiar en la ficha del gasto. Nuvora no se conecta al banco: de cada cuenta solo guarda un nombre y, si quieres, los últimos 4 dígitos.

### Garantías y devoluciones

Al subir un ticket con un producto de más de 15 €, Nuvora lo sigue solo. Reconoce electrónica, electrodomésticos, hogar, deporte y ropa. Para la ropa solo vigila el plazo de devolución.

- **Plazos**: 30 días para devolverlo y 3 años de garantía legal.
- **Avisos**: 7 días antes de que se cierre la devolución y 2 meses antes de que caduque la garantía.
- **Si algo falla**: «Reclamar reparación» prepara el escrito.

Desde la ficha del gasto puedes seguir cualquier otro producto.

### Reclamaciones

Nuvora escribe la carta con los datos del ticket y del comercio en estos casos:
- un cobro de más;
- el IVA mal calculado;
- pedir la baja de una suscripción;
- un cobro después de darte de baja;
- una reparación en garantía.

Tú la copias y la envías. Cada reclamación pasa por estos estados: Por enviar → Enviada → Ganada / Sin éxito. Si a los 15 días no contestan, aparece en «Qué hacer ahora». Lo recuperado suma al ahorro conseguido.

### Ahorro conseguido

Suma lo que Nuvora ya te ha ahorrado de verdad:
- **cargos repetidos parados**: los duplicados detectados;
- **reclamaciones ganadas**;
- **suscripciones dadas de baja**: los meses sin pagar desde la baja, menos lo que te hayan vuelto a cobrar;
- **compras en la tienda más barata**: lo que pagaste de menos frente a la tienda más cara de los 120 días anteriores.

La lógica está en `src/lib/domain/achieved.ts`.

### Asesor de ahorro

**Tu ahorro** propone dónde recortar, con el importe, las pruebas y su fiabilidad. Los cobros de más llevan el botón **Reclamar**. La lógica está en `src/lib/domain/savings.ts` (función pura, con tests); los umbrales, en `SAVINGS_RULES`.

| Regla | Qué detecta | Ahorro | Fiabilidad |
| --- | --- | --- | --- |
| Cobro de más | Los productos no suman el total, o el IVA no corresponde a la base | La diferencia, una vez | Alta |
| Subida de precio | Un producto o una cuota > 5 % más cara que antes en el mismo comercio | Diferencia × lo comprado en el último año | Alta |
| Más barato en otra tienda | El mismo producto > 5 % más barato en otro comercio | Diferencia × lo comprado en el último año | Media |
| Suscripciones repetidas | Dos plataformas del mismo tipo a la vez | Lo que cuesta al año la más barata | Media |
| Comparar tarifa | Más de 300 € al año en luz, agua, telefonía o seguros con una compañía | 10 % de ese gasto | Estimada |

Reglas del cálculo:
- No cuenta los duplicados.
- Oculta los ahorros anuales de menos de 5 €.
- Si dos consejos hablan del mismo producto, solo suma el mayor.

Cada cálculo se guarda con su fecha y motivo. Se rehace solo al subir, corregir o borrar gastos y al tocar comercios o productos. La página tiene el botón **Recalcular** y se actualiza sola si está abierta.

### Amigos

Añades amigos con su código de Nuvora (NUV-XXXX-XXXX) y Nuvora cruza vuestros precios. **No ves los tickets de tus amigos, ni ellos los tuyos.** De cada compra solo viaja el producto, la unidad, el precio, la tienda y la fecha; nunca el total, el resto del ticket ni quién lo compró (`src/lib/domain/friends.ts`).

Con eso, la pestaña **Amigos** te enseña:
- los productos que compras y que algún amigo ha visto más baratos en los últimos 60 días, con la tienda, cuántos amigos lo vieron, si es una tienda donde nunca compras y cuánto ahorrarías al año;
- lo que ven tus amigos de ti, precio a precio;
- tu código y tus amigos. A cada uno puedes pausarle tus precios o quitarlo; si lo quitas, se borran sus precios.

Solo se comparten compras de tienda (súper, restaurantes, transporte, ocio, ropa, tecnología y otros). Nunca la farmacia, la educación ni los donativos, ni los recibos de luz, seguros, teléfono o suscripciones. Si cada amigo vio un precio distinto, cuenta el último de cada uno; los avisos por menos de un 5 % de diferencia no salen.

Los precios de tus amigos también salen en «Qué hacer ahora» y en «Pregunta a Nuvora» («¿dónde compro más barato el café?»).

Aún no hay servidor entre usuarios: un amigo nuevo queda pendiente, y en la demo el botón «Simular que acepta» le carga precios de ejemplo a partir de lo que tú compras. No tiene nada que ver con **Compartidos**, que sirve para repartir gastos.

### Precios

- **Dónde es más barato**: junta el mismo producto (nombre y unidad) de distintas tiendas y las ordena por último precio.
- **Tu inflación**: cuánto ha subido en el último año lo que tú compras, comparando el mismo producto en la misma tienda y ponderando por lo que gastas. Se compara con una referencia general orientativa (3 %), que no es el dato oficial del mes. Esta vista también detecta la **reduflación**: el mismo producto en un envase más pequeño sin que baje el precio («500 g» → «450 g»).
- **Lista de la compra**: con tu cesta habitual, dice en qué tienda sale más barata entera y cuánto ahorras repartiéndola.

### Pregunta a Nuvora

Preguntas en lenguaje natural, respondidas con tus tickets y sin enviar nada fuera (`src/lib/domain/ask.ts`). Por ejemplo:
- «¿cuánto gasté en restaurantes el mes pasado?»
- «¿dónde compro más barato el aceite?»
- «¿cuánto me debe Ana?»
- «¿cuántas veces fui a la gasolinera este año?»
- «¿cuánto me queda hasta la nómina?» o «¿cuánto ahorré en marzo?»

Entiende periodos (hoy, la semana pasada, los últimos 3 meses, en marzo, este año…), categorías, comercios y productos.

### Suscripciones y recibos

Detecta solos los cargos que se repiten (mensuales, bimestrales, trimestrales o anuales). Muestra:
- el coste al mes y al año;
- el próximo cargo;
- las subidas;
- los solapes, como dos plataformas de vídeo.

Las acciones son «Pedir la baja», que escribe la carta, y «Ya me he dado de baja». Si después de la baja llega otro cargo, avisa y prepara la reclamación.

### Metas

Para ahorrar para un viaje o un colchón de emergencia. Nuvora calcula cuánto apartar al mes para llegar a tiempo y cuándo llegarás a tu ritmo, y lo compara con lo que te sobra de media cada mes. Con un clic mueves a una meta el ahorro conseguido que aún no has apartado.

### Renta

Junta los gastos que pueden desgravar:
- donativos, en el tramo estatal;
- educación, gimnasio, guardería y alquiler, que dependen de tu comunidad.

Los muestra por año y los exporta a CSV. También enseña tus ingresos del año (el neto, el bruto de las nóminas y las retenciones) para compararlos con los datos fiscales. Es una ayuda: las deducciones dependen de tu comunidad y tus ingresos.

### Presupuesto, compartidos, comercios y productos

- **Presupuesto**:
  - es un límite mensual por categoría que cuenta tu parte de cada gasto;
  - avisa al 80 % y al pasarte;
  - proyecta a fin de mes.
- **Compartidos**: quién pagó, entre quiénes se reparte, el saldo de cada persona y las transferencias mínimas para quedar en paz.
- **Comercios y productos**: los nuevos se dan de alta en un clic desde el ticket, y cada producto guarda su historial de precios.

### Privacidad

**Privacidad** (en Papeles o en el menú del avatar) explica dónde están tus datos. Desde ahí puedes:
- descargarlo todo en JSON (`/api/export`) o los gastos en CSV;
- borrarlo todo, escribiendo BORRAR para confirmar.

## Estructura

```
src/
  app/
    page.tsx                    Inicio
    layout.tsx                  Barra superior, pestañas de sección, barra del móvil y buscador
    gastos/ ingresos/ cuentas/ comercios/
    presupuesto/ suscripciones/ metas/ compartidos/
    ahorro/ reclamaciones/ amigos/ precios/ productos/
    garantias/ renta/ ajustes/ subir/
    entrar/ registro/           Entrar y crear cuenta
    auth-actions.ts             Registro, entrada, Google y salir
    actions.ts                  Acciones de gastos (guardar, revisar, compartir, borrar…)
    catalog-actions.ts          Comercios, productos, presupuestos y personas
    premium-actions.ts          Cuentas, ingresos, amigos, garantías, reclamaciones, bajas, metas y borrar datos
    api/                        Subida y CSV de gastos, preguntas (ask), exportar datos y renta
    globals.css / premium.css   Estilos
  components/
    HeroArt.tsx                 Animación de Inicio (ticket → hallazgos → moneda a tu meta)
    NavLinks.tsx / Search.tsx   Navegación, menú de usuario, buscador y caja de preguntas
    Icons.tsx                   Iconos y logotipo
  lib/
    nav.ts                      Mapa de la app: secciones y pestañas
    domain/                     Lógica pura y testeada: validación, duplicados, categorías,
                                suscripciones, presupuesto, reparto, precios, ahorro,
                                garantías, reclamaciones, ahorro conseguido, inflación,
                                lista de la compra, preguntas, renta, metas, cuentas, ingresos y amigos
    extraction/                 Lector simulado y comercios ficticios
    invoices.ts                 Orquesta: leer → validar → clasificar → duplicados → vincular
                                → cuenta → garantías
    premium.ts                  Datos y acciones de las funciones premium y «Qué hacer ahora»
    income.ts                   Ingresos y balance: lo que te queda, tasa de ahorro, próximos cobros
    friends.ts                  Amigos: invitar, aceptar (demo) y los precios que se cruzan
    expenses.ts / household.ts  Datos para presupuesto, suscripciones, precios y compartidos
prisma/schema.prisma            User (y su userId en cada dato), Invoice, InvoiceLine, Company, Article, Person, ExpenseShare,
                                Budget, Account, Warranty, Claim, SubscriptionCancel, Goal, Income,
                                Friend, FriendPrice
scripts/                        seed, histórico y generadores de tickets y facturas (PDF e imagen)
storage/uploads/                Ficheros subidos (no se versiona)
```

Importes en céntimos; tipos de IVA en puntos básicos (21 % = 2100).

## Marca

El logotipo es un ticket del que sale una línea dorada que sube y acaba en una moneda: tus tickets se convierten en ahorro. Está en `Logo` (`src/components/Icons.tsx`) y como favicon en `src/app/icon.svg`.

La animación de Inicio sigue un ciclo de 9 s:
1. Se escanea un ticket.
2. Salen los hallazgos: una subida de precio, una garantía y un cobro de más.
3. El ahorro cae como una moneda en tu meta.

Es solo CSS. Con «reducir movimiento» se muestra el estado final sin animación.

## Lector simulado

`NUVORA_EXTRACTOR=mock` (por defecto) no lee el documento: devuelve datos de ejemplo de forma determinista.

- Si el nombre del fichero contiene una clave de plantilla (`compra-semanal`, `asador`, `aspiradora`, `caso-cobro-de-mas`…), usa ese documento. Las claves están en `TEMPLATES` (`src/lib/extraction/mockExtractor.ts`).
- Si no, elige una según el contenido.

Todos los comercios son ficticios. El formato del fichero se decide por su contenido, no por la extensión; los TIFF se convierten a PNG para la vista previa.

Para conectar un OCR real, implementa `InvoiceExtractor` (`src/lib/domain/types.ts`) y regístralo en `src/lib/extraction/index.ts`.

## Pendiente

- Lector real (Claude API, Azure Document Intelligence o Tesseract)
- Importar movimientos del banco para cuadrarlos con los tickets (y los ingresos)
- Leer la nómina en PDF para apuntar el bruto y la retención solos
- Compartidos entre cuentas: que cada persona de un gasto compartido lo vea en su propia cuenta
- Recuperar la contraseña por correo y cambiarla desde la app
- Servidor para los amigos: invitaciones reales y precios que se sincronizan entre apps
- Enviar las reclamaciones por correo desde la app (hoy se copian)

## Documentación

- [Manual de usuario](https://lean-improvements.github.io/nuvora/), publicado en GitHub Pages. Está hecho con **Astro 7.3.8 + Starlight 0.42.7** y el tema de Lean Improvements, el mismo de la [guía de LeanPortfolio](https://lean-improvements.github.io/LeanPortfolio/).
- Este README describe qué hace cada parte y cómo está organizado el código.

### El manual

Vive en `docs/manual-de-usuario/`, un proyecto aparte de la app con sus propias dependencias:

| Qué | Dónde |
| --- | --- |
| Páginas (MDX, una carpeta por sección de la app) | `docs/manual-de-usuario/src/content/docs/` |
| Capturas | `docs/manual-de-usuario/src/assets/img/` |
| Vídeos y sus carátulas | `docs/manual-de-usuario/public/videos/` |
| Colores y tipografías | `docs/manual-de-usuario/src/styles/theme.css` |
| Menú lateral y opciones | `docs/manual-de-usuario/astro.config.mjs` |
| Dirección publicada y repositorio | `docs/manual-de-usuario/site.config.mjs` |

```powershell
cd docs/manual-de-usuario
npm install
npm run dev      # http://localhost:4321/nuvora/
npm run build    # genera dist/ y comprueba todos los enlaces internos
```

Los enlaces entre páginas llevan la base: `/nuvora/dinero/#ingresos`. Para fijar el ancla de una sección, añade `\{#ancla}` al final del título. Los avisos se escriben como `:::note[Nota]`, `:::tip[Consejo]` o `:::caution[Importante]`. Los pasos van dentro de `<Steps>` y los vídeos, con `<GuideVideo>`.

El workflow `.github/workflows/docs.yml` construye el manual en cada pull request a `dev` que lo toca, y lo publica en GitHub Pages al hacer push a `main`.

## Contribuir

Las propuestas son bienvenidas. Antes de abrir un *pull request*:

```powershell
npm test
npm run typecheck
npm run lint
```

Mantén los datos de ejemplo ficticios: ningún comercio, persona o empresa real.

## Licencia

Nuvora es software libre: puedes redistribuirlo y modificarlo bajo los términos de la **GNU Affero General Public License v3.0** publicada por la Free Software Foundation. Si lo ofreces como servicio en red, debes poner el código fuente, con tus cambios, a disposición de sus usuarios.

Se distribuye sin ninguna garantía. Consulta el texto completo en [LICENSE](LICENSE).

Copyright (C) 2026 Lean Improvements
