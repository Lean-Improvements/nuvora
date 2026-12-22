---
title: "Subir tickets y facturas"
description: "Cómo subir tickets y facturas, qué hace Nuvora con ellos y cómo revisar lo que no cuadra."
sidebar:
  order: 4
---

Subir tus tickets es lo único que tienes que hacer: Nuvora los lee, comprueba que no te hayan cobrado de más, busca duplicados y los clasifica en segundos. Sirve para tickets de compra y para facturas de luz, agua o del móvil, en PDF, foto o escaneo. En la pantalla verás el título «Hazle una foto al ticket. Nuvora hace el resto».

![Pantalla Subir tickets y facturas](../../assets/img/subir.png)

## Dónde está

- El botón **Subir** de la barra superior, siempre visible.
- En el móvil, el botón redondo del centro de la barra inferior.
- El botón **Subir tickets** de [Inicio](/nuvora/inicio/) y de [Gastos](/nuvora/dinero/gastos/).
- Desde el buscador (**Ctrl + K**), escribiendo «subir».

## Cómo subir un ticket o una factura

1. Abre **Subir**.
2. Arrastra tus ficheros al recuadro **Arrastra aquí tus tickets y facturas**. Cuando el ratón está encima, el recuadro dice **Suelta para leerlos**.
3. O bien pulsa el recuadro o el botón **Elegir ficheros** y elígelos en tu equipo. Puedes elegir varios a la vez.
4. Mientras Nuvora los lee, el recuadro dice **Leyendo…**.
5. Cada fichero aparece en **Recién subidos** con el comercio, el nombre del fichero, el total y su estado.
6. Pulsa **Ver** en cualquiera para abrir su ficha y comprobar lo que ha leído.

Lo más reciente aparece arriba. La lista **Recién subidos** se vacía al salir de la pantalla, pero los gastos quedan guardados en [Gastos](/nuvora/dinero/gastos/).

### Formatos y límites

| Admite | Límite |
| --- | --- |
| **PDF**, **JPG**, **PNG**, **TIFF** y **WebP** | **15 MB** por fichero |

Nuvora mira el contenido del fichero, no solo su extensión: un texto renombrado como `.pdf` se rechaza.

Si un fichero no se puede subir, aparece en **Recién subidos** con **No se ha podido leer** y el motivo:

| Mensaje | Qué pasa |
| --- | --- |
| «El fichero supera los 15 MB.» | Es demasiado grande. Reduce la foto o el PDF. |
| «Formato no admitido. Sube un PDF o una imagen (JPG, PNG, TIFF, WebP).» | No es un formato que Nuvora sepa leer. |
| «No se pudo procesar el fichero.» | Algo falló al leerlo. Vuelve a intentarlo. |

## Qué pasa al subir

A la derecha de la pantalla tienes el resumen **Qué pasa al subir**. En detalle:

| Paso | Qué hace Nuvora |
| --- | --- |
| **Lectura** | Lee el comercio, la fecha, el número, los productos con su precio, el total, el IVA y la forma de pago. |
| **Comprobación** | Mira que los productos sumen el total, que base + IVA dé el total y que el NIF sea válido. Si te cobraron de más, te avisa. |
| **Duplicados** | Busca si ya tenías ese ticket o si es un cobro repetido. |
| **Clasificación** | Le pone una categoría (Supermercado, Restaurantes, Transporte, Hogar…) y lo suma a tu [presupuesto](/nuvora/planificar/presupuesto/) del mes. Si el comercio ya está dado de alta con una categoría propia, usa esa. |

Además, en la misma subida Nuvora:

- asigna el gasto a una **cuenta** según cómo pagaste (ver [Cuentas](/nuvora/dinero/cuentas/));
- empieza a seguir la **garantía** de los productos de 15 € o más que lo merecen (ver [Garantías](/nuvora/papeles/garantias/));
- guarda el precio de cada producto para comparar tiendas (ver [Precios](/nuvora/ahorrar/precios/));
- suma a la [renta](/nuvora/papeles/renta/) los gastos que pueden desgravar;
- recalcula tu [ahorro](/nuvora/ahorrar/tu-ahorro/).

## Ticket o factura

Nuvora distingue dos tipos de documento:

- **Ticket**: lo normal en una tienda o un restaurante. Los precios llevan el IVA incluido y a menudo no trae NIF. Es correcto si los productos suman el total.
- **Factura**: luz, agua, móvil, seguros, plataformas. Desglosa la base y el IVA. Es correcta si base + IVA = total.

El **comercio**, la **fecha** y el **total** son obligatorios. El NIF no: sin él, Nuvora reconoce el comercio por su nombre.

## Los tres estados de un gasto

Cada gasto lleva una etiqueta con su estado:

| Estado | Cuándo aparece | ¿Cuenta en tus gastos? |
| --- | --- | --- |
| **Revisar** | Hay un error (te cobraron de más, faltan datos, el IVA no cuadra) o avisos sin confirmar. | Sí |
| **Correcto** | Todo cuadra, o ya revisaste los avisos. | Sí |
| **Duplicado** | Ese ticket o ese cargo ya estaba. | No |

### Errores y avisos

Nuvora distingue entre **errores**, que hay que corregir, y **avisos**, que basta con confirmar.

| Comprobación | Tipo | Ejemplo de mensaje |
| --- | --- | --- |
| Falta el comercio, la fecha o el total | Error | «Falta el campo «Fecha».» |
| Los productos no suman el total | Error | «Te han cobrado 3,50 € de más: los productos suman 51,00 € y el total es 54,50 €.» |
| El IVA no corresponde a la base | Error | «El IVA no corresponde a la base: el 21 % de 28,93 € son 6,08 €.» |
| Base + IVA no da el total | Error | «El total no cuadra: base + IVA = …» |
| NIF no válido | Aviso | «El NIF/CIF «…» no tiene un formato o dígito de control válido.» |
| Fecha futura | Aviso | «La fecha es posterior a hoy.» |
| Tipo de IVA raro (distinto de 0, 4, 5, 10 o 21 %) | Aviso | «Tipo de IVA poco habitual: 7 %.» |
| Lectura dudosa | Aviso | «Lectura con confianza baja (61 %). Revisa los datos.» |

Las diferencias de hasta 2 céntimos no se tienen en cuenta: suelen ser redondeos.

## Cómo revisar un gasto {#revisar-gasto}

1. Abre el gasto: desde **Ver** en **Recién subidos**, desde [Dinero › Gastos](/nuvora/dinero/gastos/) o desde la tarea **N tickets por revisar** de **Qué hacer ahora**, en [Inicio](/nuvora/inicio/).
2. Mira el apartado **Comprobaciones**: te dice qué no cuadra.
3. Si la lectura se equivocó, corrige lo que haga falta en **Datos leídos** y pulsa **Guardar cambios**. Puedes cambiar:
   - **Comercio**, **NIF/CIF (opcional)**, **Fecha** y **Nº de ticket o factura**;
   - **Documento** (ticket o factura) y **Categoría**;
   - **Total pagado (€)** y **Forma de pago**;
   - en el desplegable del IVA: **Base (€)**, **IVA (%)** y **Cuota de IVA (€)**.
4. Si solo hay avisos y los datos están bien, pulsa **Está bien así**. El gasto pasa a **Correcto**.
5. Si el comercio se equivocó al cobrarte, no cambies el total: pulsa **Reclamar el cobro de más** y Nuvora prepara la reclamación (ver [Reclamaciones](/nuvora/ahorrar/reclamaciones/)).

:::note[Nota]
**Está bien así** solo da por buenos los avisos. Si hay un error (por ejemplo, un cobro de más), el gasto sigue en **Revisar** hasta que corrijas los datos. Así no se te olvida reclamarlo.
:::

## Qué hacer con un duplicado {#duplicados}

Nuvora marca un gasto como **Duplicado** en tres casos, de más a menos seguro:

| Motivo | Qué significa |
| --- | --- |
| **Es el mismo documento** | Subiste el mismo fichero dos veces. |
| **Mismo comercio y número de ticket** | Mismo comercio y mismo número, aunque esté escrito distinto («T-1210/0457» y «T 1210-457»). |
| **Mismo comercio, importe y día: posible cargo repetido** | Puede ser un cobro repetido o dos compras iguales el mismo día. |

En la ficha del gasto verás **Lo tenías ya: posible duplicado**, con los dos gastos uno al lado del otro.

1. Compara los dos.
2. Si de verdad es el mismo, pulsa **Borrar el duplicado**. Nuvora te pregunta «¿Borrar este gasto y su documento? No se puede deshacer.»: pulsa **Sí, borrar**.
3. Si son dos compras distintas, pulsa **No es un duplicado**. El gasto vuelve a contar.

Los duplicados no cuentan en tus gastos, ni en el presupuesto, ni en la renta, ni crean garantías. Los cargos repetidos que detectas suman a tu [ahorro conseguido](/nuvora/ahorrar/tu-ahorro/).

## Comercios y productos nuevos

Si un ticket trae un comercio o un producto que no tienes dado de alta, en **Recién subidos** verás:

- **Comercio nuevo:** con su nombre y dos botones: **Dar de alta** (lo crea con los datos del ticket) o **Revisar datos** (abre el formulario para completarlo antes).
- **N productos nuevos**, con el botón **Revisar**, que abre la lista de productos del ticket.

Si prefieres que lo haga solo, activa el interruptor **Dar de alta automáticamente los comercios y productos nuevos**, debajo del recuadro de subida. Con él activado verás «Comercio dado de alta» y «N productos dados de alta» en cada ticket. Nuvora recuerda tu elección en este navegador.

Más sobre esto en [Comercios](/nuvora/dinero/comercios/) y [Productos](/nuvora/ahorrar/productos/).

## Modo de prueba {#modo-de-prueba}

:::caution[Importante]
En esta versión la lectura de tickets está **simulada**: Nuvora no lee de verdad la foto o el PDF. Devuelve datos de ejemplo y no envía nada fuera de tu equipo.
:::

Cómo funciona:

- Nuvora reconoce los ficheros de ejemplo por una palabra de su nombre, por ejemplo `compra-semanal`, `aspiradora`, `asador` o `caso-cobro-de-mas`. En el recuadro **Modo de prueba** de la pantalla tienes la lista completa de palabras.
- Usa los ficheros de las carpetas `demo-facturas`, `samples` o `pruebas-manuales` que vienen con Nuvora (ver [Primeros pasos](/nuvora/primeros-pasos/)).
- Cualquier otro fichero se lee como un ticket de ejemplo elegido según su contenido, con otra fecha, otro número y otros importes.
- Subir dos veces el mismo fichero da un **Duplicado**.

Algunos ficheros de `pruebas-manuales` sirven para ver cada comprobación:

| Fichero | Qué deberías ver |
| --- | --- |
| `caso-correcto.pdf` | **Correcto**: los productos suman el total. |
| `caso-cobro-de-mas.jpg` | **Revisar**: te cobraron 5,00 € de más. |
| `caso-iva-mal.pdf` | **Revisar**: el IVA no corresponde a la base. |
| `caso-nif-mal.png` | **Revisar** (aviso): NIF no válido. **Está bien así** lo da por bueno. |
| `caso-fecha-futura.webp` | **Revisar** (aviso): fecha posterior a hoy. |
| `caso-sin-nif.jpg` | **Correcto**: ticket sin NIF, el comercio se reconoce por el nombre. |
| `caso-borroso.tiff` | **Revisar** (aviso): lectura de baja confianza. |
| `ticket-falso.pdf` | Rechazado: no es un PDF aunque lo diga la extensión. |

## Problemas frecuentes

### Si no puedes arrastrar los ficheros

Pulsa el recuadro o **Elegir ficheros** y elígelos en la ventana de tu equipo.

### Si un ticket sale con datos que no son los tuyos

Es normal en el modo de prueba: la lectura está simulada. Corrige los datos en **Datos leídos** y pulsa **Guardar cambios**.

### Si un gasto no cuenta en tu presupuesto

Mira su estado. Si es **Duplicado** y en realidad son dos compras distintas, pulsa **No es un duplicado**.
