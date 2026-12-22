---
title: Comercios
description: Dónde gastas y cuánto en cada sitio, con la ficha de cada comercio.
sidebar:
  order: 4
---

La pestaña **Comercios** te enseña dónde gastas y cuánto en cada sitio: supermercados, restaurantes, la compañía de la luz o la del móvil. Los comercios se dan de alta casi solos desde tus tickets, con los datos ya leídos. Está en **Dinero › Comercios**.

![Pestaña Comercios](../../../assets/img/comercios.png)

## Nuevos en tus tickets {#nuevos}

Si alguno de tus gastos es de un comercio que aún no está en tu lista, arriba verás el bloque **Nuevos en tus tickets**. De cada uno ves:

- el nombre;
- cuántos gastos tienes allí y cuánto suman;
- **sin NIF en el ticket**, si el ticket no traía el NIF (entonces Nuvora lo reconoce solo por el nombre).

Tienes dos opciones:

- **Dar de alta**: lo añade al momento con los datos leídos de tu ticket más reciente de ese comercio. Verás «Nombre dado de alta.».
- **Revisar datos**: abre el formulario de alta ya relleno para que lo compruebes antes (ver [Cómo dar de alta un comercio](#alta)).

Al darlo de alta, todos sus gastos y productos quedan vinculados al comercio.

:::tip[Consejo]
También puedes dar de alta un comercio desde la ficha de un gasto, en el bloque **Comercio**. Ver [Gastos](/nuvora/dinero/gastos/#ficha).
:::

## La lista de comercios

Debajo está la lista, con cuántos comercios tienes (**N comercios**). Están ordenados de mayor a menor gasto. De cada uno ves:

| Dato | Qué significa |
| --- | --- |
| Nombre y NIF | **Sin NIF** si no lo tiene. |
| Categoría | La categoría de sus gastos, si la tiene. |
| **Último gasto** | La fecha del gasto más reciente, o **Sin gastos todavía**. |
| **N gastos** | Cuántos gastos tienes allí, sin contar duplicados. |
| **N prod.** | Cuántos de tus [productos](/nuvora/ahorrar/productos/) se compran allí (si hay alguno). |
| Importe | Lo que llevas gastado en total allí, sin contar duplicados. |

Pulsa un comercio para abrir su ficha.

### Cómo buscar un comercio

1. Escribe en la caja **Buscar por nombre, población, categoría…**. También puedes buscar por NIF.
2. Pulsa Intro.

Si no hay resultados verás **Nada coincide con «…».** Si aún no tienes comercios, verás **Todavía no hay comercios. Sube tickets y aparecerán aquí.**

## La ficha de un comercio {#ficha}

Arriba ves el nombre, el NIF (o **Sin NIF**), la población y la categoría. Para volver, pulsa **Comercios** arriba a la izquierda.

### Las cuatro cifras

| Cifra | Qué significa |
| --- | --- |
| **Gastado en total** | Todo lo que has gastado allí, **sin contar duplicados**. |
| **Gastos** | Cuántos gastos tienes allí y la fecha del último. |
| **De media por visita** | El total dividido entre el número de gastos. Debajo, **al mes**: el total dividido entre los meses en los que compraste allí. |
| **Productos** | Cuántos productos compras allí, **con su último precio**. |

Ejemplo: en «Mercado Lunar» has gastado 240 € en 8 compras repartidas en 3 meses distintos. **De media por visita** son 30 € y **al mes**, 80 €.

### Gastos

Los 12 gastos más recientes de ese comercio, con la fecha, el número (o **Ticket**/**Factura**), el importe y el estado. Pulsa uno para abrir su ficha. Pulsa **Ver en el listado** para ver todos en [Gastos](/nuvora/dinero/gastos/), filtrados por este comercio. Si aún no hay ninguno: **Aún no hay gastos en este comercio.**

### Lo que compras aquí

Los productos que compras en ese comercio, con la fecha de la **última compra** y su precio por unidad. Pulsa uno para ver su historial en [Productos](/nuvora/ahorrar/productos/).

### Datos

El formulario con los datos del comercio. Arriba a la derecha pone si se dio de alta **Alta desde un ticket** o con **Alta manual**, y cuándo. Los campos son los mismos que en el alta (ver la tabla de [Cómo dar de alta un comercio](#alta)).

Para cambiarlos, edita lo que quieras y pulsa **Guardar cambios**. Verás **Datos guardados.** Si cambias el nombre o el NIF y ya existe otro comercio igual, verás **Ya existe ese comercio: …**.

### Cómo eliminar un comercio

1. En la ficha, al final de **Datos**, pulsa **Eliminar**.
2. Lee el aviso **¿Eliminar …? Sus facturas se conservan.**
3. Pulsa **Sí, eliminar** (o **Cancelar**).

Se borra solo la ficha del comercio. Sus gastos y productos se conservan, pero dejan de estar vinculados; el comercio volverá a aparecer en **Nuevos en tus tickets**.

## Cómo dar de alta un comercio {#alta}

Puedes hacerlo de dos formas:

- **Desde un ticket**: pulsa **Revisar datos** en **Nuevos en tus tickets** o en la ficha del gasto. El formulario sale relleno con los datos leídos y el aviso **Datos rellenados automáticamente a partir del ticket. Revísalos y guarda.**
- **A mano**: pulsa **Nuevo comercio**, arriba a la derecha de la pestaña.

Después:

1. Revisa o rellena los campos (la tabla de abajo).
2. Pulsa **Dar de alta**.
3. Se abre la ficha del comercio con el mensaje **Comercio dado de alta.** y, si tenía gastos, cuántos se han vinculado.

| Campo | Notas |
| --- | --- |
| **Nombre del comercio** | Obligatorio. |
| **NIF/CIF (opcional)** | Si lo pones, tiene que ser un NIF o CIF español válido. |
| **Dirección**, **Código postal**, **Población** | El código postal tiene 5 cifras. |
| **Email**, **Teléfono** | Opcionales; se comprueba que tengan buen formato. |
| **IBAN de la compañía (recibos domiciliados)** | Para compañías que te pasan recibos. Se comprueban los dígitos de control. |
| **Categoría de sus gastos** | Si eliges una, los tickets nuevos de este comercio irán a esa categoría. Con **Automática (por palabras clave)**, Nuvora la deduce de cada ticket. |
| **Notas** | Lo que quieras recordar. |

Si algo está mal, verás **Revisa los campos marcados.** y, junto al campo, el motivo: por ejemplo, **Escribe el nombre del comercio.**, **El código postal tiene 5 cifras.** o **IBAN no válido: revisa los dígitos de control.**

:::note[Nota]
Si el comercio ya existe (mismo NIF o, sin NIF, mismo nombre), Nuvora no lo duplica: completa los datos que le faltaban y vincula sus gastos.
:::

## Si algo no va como esperas {#problemas}

### Si un comercio aparece dos veces en «Nuevos en tus tickets»

Pasa cuando unos tickets traen el NIF y otros no, o el nombre está escrito distinto. Abre los gastos que no traen el NIF y, en **Datos leídos**, escribe el mismo **NIF/CIF** que los demás. Al guardar, se unen al mismo comercio.

### Si las cifras de un comercio no coinciden con la lista de gastos

La ficha del comercio no cuenta los duplicados y suma el importe completo de los gastos compartidos, no solo tu parte.
