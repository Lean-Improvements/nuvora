---
title: Gastos
description: Todos tus tickets y facturas, con búsqueda, filtros, exportación y la ficha de cada gasto.
sidebar:
  order: 1
---

La pestaña **Gastos** reúne todos tus tickets y facturas en una lista que puedes buscar, filtrar, ordenar y exportar. Desde ella abres la ficha de cada gasto para revisar lo que Nuvora ha leído, corregirlo, repartirlo con otras personas o seguir su garantía. Está en **Dinero › Gastos**; también llegas pulsando **Dinero** en la barra superior.

![Pestaña Gastos](../../../assets/img/gastos.png)

## Qué ves en la lista {#lista}

Arriba tienes el título **Todos tus tickets y facturas** y dos botones:

- **Exportar CSV**: descarga los gastos que estás viendo (ver [Cómo exportar a CSV](#exportar)).
- **Subir tickets**: te lleva a [Subir](/nuvora/subir/).

Debajo están la caja de búsqueda, el orden y los filtros. Después, una barra con las cifras de lo que estás viendo:

- **N gastos**, o **N de M gastos** si hay filtros (por ejemplo, «12 de 340 gastos»).
- **Tu parte**: lo que te toca pagar a ti. Solo aparece si alguno de los gastos es compartido.
- **Total**: la suma de los importes de todos los gastos que cumplen los filtros (de todas las páginas, no solo de la que ves).

:::note[Nota]
El **Total** suma todo lo que coincide con los filtros, también los gastos en estado **Duplicado**. Para no contarlos, filtra por **Correcto** y **Revisar**.
:::

La tabla tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Fecha** | El día del ticket o la factura. Púlsala para ordenar por fecha (la flecha indica el sentido). |
| **Comercio** | El nombre del comercio (o del fichero, si no se leyó) y, debajo, si es **Ticket** o **Factura** y su número. Púlsalo para abrir la ficha. |
| **Categoría** | Supermercado, Restaurantes, Transporte, Hogar, etc. |
| **Pago** | La forma de pago: Tarjeta, Efectivo, Domiciliación, Bizum o Transferencia. Un guion si no se sabe. |
| **Total** | El importe del gasto. Si es compartido, debajo aparece un icono de personas con **tu parte**. Púlsalo para ordenar por importe. |
| **Estado** | **Revisar**, **Correcto** o **Duplicado**, con un icono de alerta si hay errores (rojo) o avisos (amarillo). Pasa el ratón por encima para ver cuántos. |

### Los estados de un gasto {#estados}

- **Correcto**: todo cuadra, o ya lo has revisado y dado por bueno.
- **Revisar**: hay algo que mirar. Puede ser un **error** (falta el comercio, la fecha o el total; el NIF no es válido; los productos no suman el total; base más IVA no da el total) o solo un **aviso** (fecha futura, un tipo de IVA poco habitual, una lectura con confianza baja).
- **Duplicado**: Nuvora cree que ya tenías ese gasto. No cuenta en tus cifras hasta que lo aclares.

La lista muestra 25 gastos por página. Abajo tienes **Anterior**, **Siguiente** y **Página N de M**.

## Cómo buscar un gasto {#buscar}

1. Ve a **Dinero › Gastos**.
2. Escribe en la caja de búsqueda (**Comercio, categoría, número o NIF…**). Puedes poner varias palabras: salen los gastos que las contienen todas, en cualquier orden. No importan las tildes ni las mayúsculas.
3. Deja de escribir: la lista se actualiza sola en menos de un segundo.

La búsqueda mira el nombre del comercio, su NIF, el número del ticket o factura, el nombre del fichero y la categoría.

## Cómo ordenar {#ordenar}

En **Ordenar**, elige:

- **Más recientes** (el orden por defecto).
- **Más antiguos**.
- **Importe: mayor primero**.
- **Importe: menor primero**.
- **Comercio (A–Z)**.

También puedes pulsar los encabezados **Fecha**, **Comercio** y **Total** de la tabla.

## Cómo filtrar {#filtrar}

Los filtros se aplican solos al cambiarlos (el texto y los importes, al dejar de escribir). Si tu navegador no ejecuta JavaScript, pulsa **Filtrar**.

| Filtro | Qué hace |
| --- | --- |
| **Estado** | Pulsa **Revisar**, **Correcto** o **Duplicado**. Puedes marcar varios a la vez. |
| **Comercio** | Solo los gastos de ese comercio. Entre paréntesis, cuántos gastos tiene. |
| **Categoría** | Solo esa categoría. |
| **Documento** | **Tickets y facturas** (todos), **Tickets** o **Facturas**. |
| **Forma de pago** | Tarjeta, Efectivo, Domiciliación… |
| **Cuenta** | Una de tus [cuentas](/nuvora/dinero/cuentas/), o **Sin cuenta** para los que no tienen ninguna asignada. |
| **Fecha desde** / **Fecha hasta** | Un rango de fechas, ambos días incluidos. |
| **Importe mínimo (€)** / **Importe máximo (€)** | Un rango de importes. Puedes escribir «12,50» o «1.200». |
| **Compartidos** | **Compartidos** (los que repartes con alguien) o **Solo míos**. |
| **Incidencias** | **Con errores**, **Con avisos** o **Sin incidencias**. |

En los desplegables solo aparecen opciones que existen en tus gastos.

Los filtros activos se ven como etiquetas debajo del formulario (por ejemplo, «Revisar», «En Mercado Lunar», «≥ 20,00 €»). Pulsa la **×** de una etiqueta para quitar solo ese filtro. Para empezar de cero, pulsa **Quitar filtros**.

:::tip[Consejo]
Los filtros quedan en la dirección de la página. Guárdala en favoritos para volver a la misma búsqueda, o compártela.
:::

Si ningún gasto coincide, verás **Ningún gasto coincide con estos filtros.** y un botón **Quitar filtros**. Si aún no tienes ningún gasto, verás **Todavía no hay gastos.** y el botón **Subir tickets**.

## Cómo exportar a CSV {#exportar}

1. Aplica los filtros que quieras (o ninguno, para exportarlo todo).
2. Pulsa **Exportar CSV**.
3. Se descarga un fichero llamado `gastos-AAAA-MM-DD.csv` con la fecha de hoy.

El fichero incluye todos los gastos que cumplen los filtros (no solo la página que ves), en el orden elegido, con estas columnas: **Fecha**, **Comercio**, **NIF**, **Documento**, **Nº**, **Categoría**, **Forma de pago**, **Total**, **Tu parte**, **Compartido**, **Estado**, **Errores** y **Avisos**. Usa punto y coma como separador y coma decimal, así se abre bien en una hoja de cálculo en español.

## La ficha de un gasto {#ficha}

Pulsa un gasto de la lista para abrir su ficha. Ahí ves todo lo que Nuvora sabe de él. Para volver, pulsa **Gastos** arriba a la izquierda.

![Ficha de un gasto](../../../assets/img/gasto-ficha.png)

### La cabecera

- El nombre del comercio, si es **Ticket** o **Factura**, la fecha, el número, la categoría y la forma de pago.
- La **cuenta** con la que pagaste, en un desplegable (ver [Cómo cambiar la cuenta de un gasto](#cambiar-cuenta)).
- A la derecha, el importe total y el estado. Si el gasto es compartido, también **Tu parte** y quién pagó (por ejemplo, «Tu parte: 15,00 € · pagó Marta»).

### El documento original

A la izquierda ves el ticket o la factura tal como lo subiste: la foto o el PDF. Pulsa **Abrir** para verlo en una pestaña nueva. Si lo subiste en TIFF, Nuvora te enseña una copia en imagen y te deja bajar el fichero original con **Original**.

Si el formato no se puede ver en la página, aparece **Este formato no se puede previsualizar. Usa «Abrir».**

### Comprobaciones

Nuvora revisa los datos del gasto y te dice si algo no cuadra.

- Si todo está bien: **Todo cuadra: los productos suman el total** (o **el importe es coherente**, si el ticket no trae productos).
- Si no, una lista de **Error** y **Aviso** con una explicación, y el número de cada uno arriba.

Cuando los productos no suman lo que te cobraron, verás el cálculo:

| | |
| --- | --- |
| **Suma de los productos** | 23,40 € |
| **Te cobraron** | ~~25,40 €~~ |
| **Diferencia** | +2,00 € |

Si la factura trae desglose de IVA y no cuadra, el cálculo es **Base** + **IVA** = **Total correcto** frente a **El documento dice**.

Nuvora deja un margen de 2 céntimos por redondeos.

### Cómo reclamar un cobro de más {#reclamar}

Si te cobraron más de lo que suman los productos (o más de base más IVA), aparece el botón **Reclamar el cobro de más**.

1. Pulsa **Reclamar el cobro de más**.
2. Nuvora prepara el escrito con los datos del ticket y te lleva a la reclamación.
3. Si ya la habías preparado, el botón es **Ver la reclamación**.

Lo demás se hace en [Reclamaciones](/nuvora/ahorrar/reclamaciones/).

### Cómo revisar un gasto {#revisar}

Un gasto en **Revisar** se arregla de una de estas formas:

- **Solo tiene avisos** y los datos están bien: pulsa **Está bien así**. El gasto pasa a **Correcto** (verás **Marcado como revisado.**).
- **Tiene errores porque la lectura se equivocó**: corrige el dato en **Datos leídos** y pulsa **Guardar cambios** (ver más abajo).
- **Tiene errores porque el comercio se equivocó** (por ejemplo, te cobró de más): no cambies los datos; guarda el ticket para reclamar.

Los errores no se pueden dar por buenos con **Está bien así**: siguen pidiendo revisión hasta que el dato cuadre.

### Cómo resolver un duplicado {#duplicado}

Si el gasto está en **Duplicado**, arriba a la derecha verás el recuadro **Lo tenías ya: posible duplicado**, con el motivo:

- **Es el mismo documento**: subiste el mismo fichero dos veces.
- **Mismo comercio y número de ticket**.
- **Mismo comercio, importe y día: posible cargo repetido**.

Debajo se comparan **Este** y **El que ya tenías** (importe, fecha y cuándo se subió cada uno). Pulsa **El que ya tenías** para abrir el otro.

- Si de verdad está repetido, pulsa **Borrar el duplicado** y confirma con **Sí, borrar**.
- Si son dos gastos distintos (por ejemplo, dos cafés iguales el mismo día), pulsa **No es un duplicado**. El gasto vuelve a contar y Nuvora no te lo volverá a señalar.

### Garantía y devolución {#garantia}

Este bloque aparece si el ticket tiene productos de 15 € o más.

- Los productos que Nuvora ya sigue muestran **Devolver hasta el …** y **Garantía hasta el …**, con **(cerrado)** o **(caducada)** si el plazo pasó. Si la garantía sigue vigente, tienes el botón **Reclamar reparación**.
- Los productos sin seguimiento aparecen con **sin seguimiento**. Para seguirlos:
  1. Elige el tipo de producto en el desplegable: electrónica, electrodoméstico, ropa, hogar, deporte u otro.
  2. Pulsa **Seguir garantía**.
  3. El producto pasa a [Garantías](/nuvora/papeles/garantias/) con sus plazos calculados.

Pulsa **Ver todas** para ir a Garantías.

### Cómo compartir un gasto {#compartir}

En **Compartir gasto** repartes un gasto con tu pareja o tus compañeros de piso. Antes tienes que haber añadido a esas personas en [Compartidos](/nuvora/planificar/compartidos/); si no, verás un aviso con el enlace.

1. En **Pagó**, elige quién pagó el gasto (tú aparece como «(tú)»).
2. En **Entre quiénes se reparte**, marca a las personas.
3. Elige cómo:
   - **A partes iguales**: Nuvora divide el total y te enseña al lado cuánto toca a cada uno. Si sobra un céntimo, se lo lleva el primero.
   - **Importes a mano**: escribe la parte de cada persona. Debajo verás **Suman X de Y**, en rojo hasta que la suma sea exactamente el total.
4. Pulsa **Guardar reparto**. Verás **Reparto guardado.**

Para que deje de ser compartido, pulsa **No compartir**. Pulsa **Ver saldos** para ir a Compartidos y ver quién debe a quién.

Ejemplo: una cena de 60,00 € que pagaste tú, a partes iguales entre tres. Tu parte son 20,00 € y los otros dos te deben 20,00 € cada uno. En la lista de gastos verás 60,00 € y, debajo, 20,00 €.

Si la suma de importes a mano no coincide, sale un error como «Las partes suman 55,00 € y el gasto es de 60,00 €.».

### Comercio

El bloque **Comercio** muestra con quién es el gasto.

- Si el comercio ya está en tu lista, pulsa **Ver ficha** para abrir su ficha en [Comercios](/nuvora/dinero/comercios/).
- Si es nuevo, verás la etiqueta **Nuevo** y el mensaje **Este comercio no está en tu lista**. Puedes:
  - pulsar **Dar de alta** para añadirlo con los datos leídos del ticket;
  - pulsar **Revisar datos** para comprobarlos antes de darlo de alta;
  - pulsar **Ahora no** para que deje de pedírtelo en este gasto.

### Datos leídos {#datos-leidos}

Aquí están los datos que Nuvora leyó del documento. Puedes corregir cualquiera. Los campos con un error aparecen marcados.

| Campo | Notas |
| --- | --- |
| **Comercio** | Obligatorio para que el gasto esté correcto. |
| **NIF/CIF (opcional)** | Si lo pones, tiene que ser válido. |
| **Fecha** | Obligatoria. |
| **Nº de ticket o factura** | Opcional. |
| **Documento** | **Ticket** o **Factura**. |
| **Categoría** | Una de la lista. |
| **Total pagado (€)** | Obligatorio. Escribe «1.234,56» o «1234,56». |
| **Forma de pago** | Tarjeta, Efectivo, Domiciliación, Bizum, Transferencia o **Sin indicar**. |
| **Desglose de IVA (si el documento lo trae)** | Se despliega con **Base (€)**, **IVA (%)** y **Cuota de IVA (€)**. |

Para guardar:

1. Cambia lo que necesites.
2. Pulsa **Guardar cambios**.
3. Verás **Datos guardados. Todo correcto.** o **Datos guardados, pero aún hay algo que no cuadra.**

Al guardar, Nuvora vuelve a comprobarlo todo, cuenta el gasto como revisado y, si cambiaste el comercio, lo vincula al comercio que corresponda. También recalcula tu [ahorro](/nuvora/ahorrar/tu-ahorro/).

Debajo del formulario verás cuándo se **Subió**, cómo se hizo la **Lectura** (con su **confianza** en porcentaje; por debajo del 80 % la barra sale en otro color) y, si lo revisaste, cuándo. Si pone **Simulada (modo de prueba)**, la app funciona sin un lector real y los datos son de ejemplo.

### Productos {#productos}

Al final de la ficha está la tabla **Productos**, con cada línea del ticket: **Producto**, **Cantidad**, **Precio**, **Importe** y **Ficha**.

- **Ver precios** abre la ficha del producto y su historial de precios en [Productos](/nuvora/ahorrar/productos/).
- **Nuevo** indica que el producto aún no tiene ficha. Pulsa **Dar de alta el producto nuevo** (o **Dar de alta los N productos nuevos**) para crearlas todas de una vez.
- Abajo, **Suma de los productos** y **Cuadra con el total**, o **Cobrado X** en rojo si no cuadra.

### Cómo cambiar la cuenta de un gasto {#cambiar-cuenta}

Nuvora asigna una cuenta a cada gasto nuevo según cómo pagaste (ver [Cuentas](/nuvora/dinero/cuentas/#asignacion)). Para cambiarla:

1. En la cabecera de la ficha, abre el desplegable de la cuenta.
2. Elige otra cuenta o **Sin cuenta**.
3. Se guarda al momento: verás **Cuenta guardada.**

### Cómo borrar un gasto {#borrar}

1. Al final de **Datos leídos**, pulsa **Borrar gasto**.
2. Lee el aviso **¿Borrar este gasto y su documento? No se puede deshacer.**
3. Pulsa **Sí, borrar** (o **Cancelar**).

Vuelves a la lista con el mensaje **Gasto borrado.** Se borran el gasto y su documento; el comercio y las fichas de producto se conservan.

:::caution[Importante]
Borrar un gasto elimina también el fichero del ticket o la factura. No se puede deshacer.
:::

## Si algo no va como esperas {#problemas}

### Si un gasto se queda en Revisar después de corregirlo

Todavía hay un error. Mira **Comprobaciones**: si los productos no suman el total y el ticket está bien leído, el comercio te cobró de más. Puedes [reclamar](#reclamar).

### Si no ves un gasto que acabas de subir

Comprueba que no tengas filtros activos (las etiquetas bajo el formulario) y pulsa **Quitar filtros**. Mira también el orden: con **Más recientes**, los gastos se ordenan por la fecha del ticket, no por cuándo lo subiste.

### Si el total de la lista no coincide con lo que esperabas

El **Total** suma también los duplicados y los gastos compartidos completos. Para ver solo lo que pagas tú, fíjate en **Tu parte**.

### Si no puedes compartir un gasto

Añade antes a las personas en [Compartidos](/nuvora/planificar/compartidos/).
