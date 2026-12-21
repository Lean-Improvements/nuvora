---
title: Subir tickets y facturas
nav_order: 4
description: Cómo subir tickets y facturas y qué hace Nuvora con ellos.
---

# Subir tickets y facturas
{: .no_toc }

Subir tus tickets es lo único que tienes que hacer. Nuvora hace el resto.

1. TOC
{:toc}

![Pantalla Subir tickets y facturas]({{ '/assets/img/subir.png' | relative_url }})

## Cómo subir un ticket o una factura

1. Pulsa **Subir** en la barra superior (en el móvil, el botón central de la barra inferior). También puedes usar **Subir tickets** en Inicio o en Gastos.
2. Arrastra tus ficheros al recuadro **Arrastra aquí tus tickets y facturas**, o pulsa **Elegir ficheros**.
3. Espera unos segundos mientras Nuvora los lee. Aparecen en **Recién subidos**.
4. Abre cada uno para ver lo que ha leído. Si algo no cuadra, aparece en estado **Revisar**.

Puedes subir varios a la vez. Formatos admitidos: **PDF, JPG, PNG, TIFF y WebP**, de hasta **15 MB** cada uno.

## Qué pasa al subir

| Paso | Qué hace Nuvora |
| --- | --- |
| **Lectura** | Lee el comercio, la fecha, los productos con su precio, el total, el IVA y la forma de pago. |
| **Comprobación** | Mira que los productos sumen el total. Si te cobraron de más, te avisa. |
| **Duplicados** | Detecta el mismo ticket subido dos veces o un cobro repetido. |
| **Clasificación** | Lo pone en su categoría (súper, restaurantes, transporte, hogar…) y lo suma a tu presupuesto del mes. |

Además, Nuvora:

- asigna el gasto a una **cuenta** según cómo pagaste (ver [Cuentas]({{ '/dinero/#cuentas' | relative_url }}));
- empieza a seguir la **garantía** de los productos de más de 15 € (ver [Garantías]({{ '/papeles/#garantias' | relative_url }}));
- guarda el precio de cada producto para comparar tiendas (ver [Precios]({{ '/ahorrar/#precios' | relative_url }})).

## Ticket o factura

- **Ticket**: lo normal en una tienda o un restaurante. Los precios llevan el IVA incluido y a menudo no trae NIF. Es correcto si los productos suman el total.
- **Factura**: luz, agua, móvil, seguros, plataformas. Desglosa la base y el IVA. Es correcta si base + IVA = total.

El comercio, la fecha y el total son obligatorios. El NIF no: sin él, Nuvora reconoce el comercio por su nombre.

## Los tres estados de un gasto

| Estado | Cuándo aparece |
| --- | --- |
| **Revisar** | Te han cobrado de más, faltan datos o hay avisos sin confirmar (fecha futura, NIF no válido, lectura dudosa). |
| **Correcto** | Todo cuadra, o ya lo revisaste. |
| **Duplicado** | Ese ticket o cargo ya estaba: mismo fichero, mismo número, o mismo comercio, importe y fecha. No cuenta en tus gastos. |

## Cómo revisar un gasto {#revisar-gasto}

1. Abre el gasto desde **Dinero › Gastos** o desde «Qué hacer ahora» en Inicio.
2. Mira el apartado **Comprobaciones**: te dice qué no cuadra.
3. Corrige lo que haga falta en **Datos leídos** (comercio, fecha, número, categoría, total, forma de pago, IVA) y pulsa **Guardar cambios**.
4. Si solo hay avisos y los datos están bien, pulsa **Está bien así**.
5. Si te cobraron de más, pulsa **Reclamar el cobro de más** y Nuvora prepara la reclamación.

## Qué hacer con un duplicado

En la ficha del gasto verás **Lo tenías ya: posible duplicado**, con los dos gastos uno al lado del otro.

- Si de verdad es el mismo, pulsa **Borrar el duplicado**.
- Si son dos compras distintas, pulsa **No es un duplicado**.

Los cargos repetidos que paras suman a tu [ahorro conseguido]({{ '/ahorrar/#tu-ahorro' | relative_url }}).

## Comercios y productos nuevos

Si un ticket trae un comercio o un producto que no tienes, Nuvora te lo propone para darlo de alta en un clic. Si prefieres que lo haga solo, activa **Dar de alta automáticamente los comercios y productos nuevos** debajo del recuadro de subida.

## Modo de prueba

{: .nota }
En esta demo la lectura está **simulada**: Nuvora reconoce los ficheros de ejemplo por una palabra de su nombre (por ejemplo `compra-semanal`, `aspiradora` o `asador`). Usa los ficheros de las carpetas `demo-facturas`, `samples` o `pruebas-manuales` (ver [Tickets de prueba]({{ '/primeros-pasos/#tickets-de-prueba' | relative_url }})). Con otros ficheros, elige un ticket de ejemplo según su contenido.
