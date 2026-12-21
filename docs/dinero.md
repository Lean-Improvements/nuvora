---
title: Dinero
nav_order: 5
description: Gastos, ingresos, cuentas y comercios.
---

# Dinero
{: .no_toc }

Lo que entra y lo que sale, con tarjeta, en efectivo o desde cualquier banco. Tiene cuatro pestañas: **Gastos**, **Ingresos**, **Cuentas** y **Comercios**.

1. TOC
{:toc}

## Gastos

Todos tus tickets y facturas, con búsqueda y filtros.

![Pestaña Gastos]({{ '/assets/img/gastos.png' | relative_url }})

### Cómo buscar un gasto

1. Ve a **Dinero › Gastos**.
2. Escribe en la caja de búsqueda un comercio, una categoría, un número de ticket o un NIF.
3. Elige el orden en **Ordenar**: **Más recientes**, **Más antiguos**, **Importe: mayor primero**, **Importe: menor primero** o **Comercio (A–Z)**.

### Cómo filtrar

Los filtros se aplican solos al cambiarlos:

- **Estado**: pulsa **Revisar**, **Correcto** o **Duplicado**.
- **Comercio**, **Categoría**, **Documento** (tickets, facturas o ambos), **Forma de pago** y **Cuenta**.
- **Fecha desde** y **Fecha hasta**.
- **Importe mínimo (€)** e **Importe máximo (€)**.
- **Compartidos**: **Compartidos** (los que repartes con alguien) o **Solo míos**.
- **Incidencias**: **Con errores**, **Con avisos** o **Sin incidencias**.

Para empezar de cero, pulsa **Quitar filtros**.

{: .consejo }
Los filtros quedan en la dirección de la página: guárdala en favoritos para volver a la misma búsqueda.

Encima de la lista verás cuántos gastos hay, **Tu parte** (lo que te toca a ti si hay gastos compartidos) y el **Total**.

### Cómo exportar a CSV

Pulsa **Exportar CSV**. Se descargan los gastos que estás viendo, con los filtros aplicados. Puedes abrir el fichero con cualquier hoja de cálculo.

### La ficha de un gasto

Al pulsar un gasto ves todo lo que Nuvora sabe de él:

- **Comprobaciones**: si los productos suman el total o qué no cuadra.
- **Compartir gasto**: quién pagó y entre quiénes se reparte (ver [Compartidos]({{ '/planificar/#compartidos' | relative_url }})).
- **Comercio**: con un enlace a su ficha.
- **Datos leídos**: puedes corregir cualquier campo y pulsar **Guardar cambios**.
- **Productos**: cada línea del ticket, con **Ver precios** para ver su historial.
- El documento original, con **Abrir**.

Desde la ficha también puedes cambiar la cuenta con la que pagaste, seguir la garantía de un producto con **Seguir garantía** o borrar el gasto con **Borrar gasto**.

{: .aviso }
**Borrar gasto** elimina el gasto y su documento. No se puede deshacer.

## Ingresos {#ingresos}

Apunta lo que te entra y Nuvora te dice cuánto te queda hasta la próxima nómina y qué parte de lo que ganas consigues ahorrar.

![Pestaña Ingresos]({{ '/assets/img/ingresos.png' | relative_url }})

### Cómo apuntar un ingreso {#apuntar-ingreso}

1. Ve a **Dinero › Ingresos**.
2. En **Apuntar ingreso**, elige el **Tipo**: Nómina, Paga extra, Trabajo por tu cuenta, Alquiler que cobras, Devolución, Venta de segunda mano u Otro ingreso.
3. Rellena la **Fecha**, la **Empresa** (o de quién lo recibes) y **Lo que te ha entrado (neto)**.
4. Si es una nómina, puedes añadir el **Bruto (opcional)** y la **Retención IRPF (opcional)**. Sirven para la [renta]({{ '/papeles/#renta' | relative_url }}).
5. Elige la **Cuenta en la que entra**.
6. Marca **Se repite cada mes** si es un ingreso fijo, como la nómina. Nuvora esperará el siguiente.
7. Pulsa **Apuntar ingreso**.

{: .nota }
Nuvora no lee nóminas ni se conecta al banco: los ingresos se apuntan a mano.

### Qué te enseña

- **Te quedan**: lo que te queda desde la última nómina, cuánto puedes gastar **al día para llegar** y si, a este ritmo, te sobrará o te faltará.
- **Tasa de ahorro**: qué parte de lo que ingresas no gastas, en los últimos 3 y 12 meses.
- **Te sobra al mes**: lo que puedes llevar a tus metas.
- **Entra y sale, mes a mes**: un gráfico con tus ingresos, tus gastos y lo que te quedó cada mes.
- **Próximos cobros**: los ingresos que se repiten y cuándo los esperas.

Los gastos cuentan solo tu parte: si un gasto es compartido, lo que pagaron los demás no resta de tus ingresos.

### Cómo marcar un cobro esperado

Cuando cobres la nómina, ve a **Próximos cobros** y pulsa **Ya lo he cobrado**. Nuvora lo apunta igual que el anterior. Si se retrasa, aparece en «Qué hacer ahora».

### Cómo cambiar o borrar un ingreso

Abre el ingreso en **Tus ingresos**, cambia lo que quieras y pulsa **Guardar**, o pulsa **Borrar**.

## Cuentas

Tus tarjetas, la cuenta de los recibos y el efectivo, en un solo sitio.

Nuvora asigna cada gasto nuevo según cómo pagaste:

- domiciliación o transferencia → la cuenta bancaria;
- efectivo → el efectivo;
- tarjeta o Bizum → la cuenta principal (**La que más uso**).

Puedes cambiarlo en la ficha del gasto.

### Cómo añadir una tarjeta, cuenta o efectivo

1. Ve a **Dinero › Cuentas**.
2. En **Añadir tarjeta, cuenta o efectivo**, escribe un **Nombre** (por ejemplo, «Tarjeta del día a día»).
3. Elige el **Tipo**: Tarjeta de débito, Tarjeta de crédito, Cuenta bancaria o Efectivo.
4. Si quieres, escribe los **Últimos 4** dígitos.
5. Marca **La que más uso** si es tu cuenta principal.
6. Pulsa **Añadir**.

De cada cuenta verás lo gastado este mes, lo gastado e ingresado en el último año y sus últimos gastos. Con **Ver gastos** abres la lista filtrada.

{: .nota }
Nuvora no pide claves del banco ni números completos de tarjeta.

## Comercios

Dónde gastas y cuánto en cada sitio.

- **Nuevos en tus tickets**: comercios que aparecen en tus gastos y aún no están en tu lista. Pulsa **Dar de alta** para añadirlo con los datos ya leídos, o **Revisar datos** para corregirlos antes.
- La lista de comercios muestra su NIF, su categoría, el último gasto, cuántos gastos y cuánto llevas en total. Pulsa uno para ver su ficha.
- Para añadir uno a mano, pulsa **Nuevo comercio**.
