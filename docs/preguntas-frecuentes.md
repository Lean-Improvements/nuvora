---
title: Preguntas frecuentes
nav_order: 10
description: Dudas habituales sobre Nuvora.
---

# Preguntas frecuentes
{: .no_toc }

1. TOC
{:toc}

## ¿Nuvora se conecta a mi banco? {#banco}

No. Nuvora solo lee los tickets y facturas que tú subes. De cada cuenta guarda un nombre y, si quieres, los últimos 4 dígitos. Los ingresos se apuntan a mano.

## ¿Dónde están mis datos? {#datos}

En tu propio equipo. Nada sale de él: la lectura de tickets y las respuestas a tus preguntas se calculan en local. Ver [Privacidad]({{ '/papeles/#privacidad' | relative_url }}).

## ¿Por qué Nuvora no lee bien mi ticket? {#lectura}

Porque en esta versión la lectura está **simulada**: Nuvora no lee el documento, sino que devuelve un ticket de ejemplo. Para probarla, usa los ficheros de ejemplo de `demo-facturas`, `samples` o `pruebas-manuales`. Siempre puedes corregir los datos en la ficha del gasto.

## ¿Los comercios y las personas son reales? {#ficticios}

No. Todos los comercios, personas e importes de la demo son ficticios.

## Me sale un ticket en «Revisar». ¿Qué hago? {#revisar}

Ábrelo y mira **Comprobaciones**. Si te cobraron de más, pulsa **Reclamar el cobro de más**. Si faltan datos, corrígelos y pulsa **Guardar cambios**. Si solo hay avisos y está todo bien, pulsa **Está bien así**. Ver [Cómo revisar un gasto]({{ '/subir/#revisar-gasto' | relative_url }}).

## He subido el mismo ticket dos veces. ¿Cuenta doble? {#duplicado}

No. Nuvora lo marca como **Duplicado** y no lo suma a tus gastos. Puedes borrarlo con **Borrar el duplicado**.

## ¿Por qué el total de Gastos no coincide con «Tu parte»? {#tu-parte}

Porque tienes gastos compartidos. **Total** es lo que se pagó; **Tu parte** es solo lo que te toca a ti. El presupuesto, los ingresos y la tasa de ahorro usan tu parte.

## ¿Mis amigos ven lo que compro? {#amigos}

No ven tus tickets ni tus totales. Solo el último precio de cada producto en cada tienda, sin tu nombre, y nunca farmacia, educación, donativos ni recibos. En **Lo que ven tus amigos de ti** tienes la lista completa. Ver [Amigos]({{ '/ahorrar/#amigos' | relative_url }}).

## ¿Qué diferencia hay entre Amigos y Compartidos? {#amigos-compartidos}

**Amigos** sirve para comparar precios con otras personas que usan Nuvora. **Compartidos** sirve para repartir gastos con tu pareja, tu piso o un viaje.

## ¿Nuvora envía las reclamaciones por mí? {#reclamaciones}

Todavía no. Nuvora escribe la reclamación; tú la copias con **Copiar el escrito** y la envías.

## ¿Puedo confiar en los datos de la renta? {#renta}

Son una ayuda para no olvidarte de nada. Las deducciones dependen de tu comunidad autónoma y de tus ingresos: revísalas en el borrador de Hacienda.

## ¿Cómo vuelvo a los datos de ejemplo? {#datos-ejemplo}

Con `npm run seed` en PowerShell, dentro de la carpeta de Nuvora. **Ojo: borra todo lo que hayas subido.** Ver [Primeros pasos]({{ '/primeros-pasos/#los-datos-de-ejemplo' | relative_url }}).

## ¿Cómo me llevo o borro mis datos? {#exportar-borrar}

Desde **Papeles › Privacidad**: **Descargar mis datos** (JSON), **Gastos en CSV** o **Borrar todos mis datos**. Ver [Privacidad]({{ '/papeles/#privacidad' | relative_url }}).

## ¿Qué licencia tiene Nuvora? {#licencia}

Nuvora es código abierto con licencia **AGPL-3.0**.
