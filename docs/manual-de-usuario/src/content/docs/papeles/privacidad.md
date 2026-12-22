---
title: Privacidad
description: Dónde se guardan tus datos, con quién los compartes, cómo descargarlos y cómo borrarlo todo.
sidebar:
  order: 3
---

**Privacidad** te explica dónde están tus datos y te deja llevártelos o borrarlos cuando quieras. Nuvora no vende tus datos, no enseña anuncios y no necesita entrar en tu banco: solo lee los tickets que tú subes. En la pantalla verás el título «Tus datos son tuyos».

Llegas de dos formas:

- **Papeles › Privacidad**.
- Desde el menú de tu cuenta (el círculo con tus iniciales, arriba a la derecha): **Privacidad y datos**.

![Pestaña Privacidad](../../../assets/img/privacidad.png)

## Qué ves en la pestaña

Arriba hay tres tarjetas que resumen cómo se tratan tus datos.

### Dónde están

Indica cuántos tickets tienes y dónde se guardan: **en este equipo**, el ordenador donde funciona Nuvora. Ahí están tanto los datos (comercios, importes, productos…) como los ficheros que subiste.

También te dice cómo se leen los tickets:

- En esta versión, la lectura está **simulada**: «no se envía nada fuera». Nuvora no lee de verdad el documento, sino que usa datos de ejemplo (ver [Subir tickets y facturas](/nuvora/subir/#modo-de-prueba)).
- Si algún día se configura un servicio de lectura real, la tarjeta lo dirá: para leer un ticket se enviaría la imagen a ese servicio, y nada más.

### Sin acceso a tu banco

Nuvora no pide claves de tu banco ni números completos de tarjeta. De cada [cuenta](/nuvora/dinero/cuentas/) solo guarda un nombre y, si quieres, los últimos 4 dígitos.

### Personas

Te dice con cuántas personas compartes gastos. Ellas solo ven lo que tú marcas como compartido. Con **Gestionar** vas a [Compartidos](/nuvora/planificar/compartidos/), donde puedes añadirlas o quitarlas.

:::note[Nota]
Las personas con las que compartes gastos no son lo mismo que tus amigos. Tus [amigos](/nuvora/ahorrar/amigos/) solo reciben precios de productos, sin tu nombre ni tus tickets. Lo que ven de ti lo tienes en esa pestaña.
:::

## Cómo descargar tus datos {#descargar}

En el bloque **Llévate tus datos** tienes dos botones:

| Botón | Qué descarga | Para qué sirve |
| --- | --- | --- |
| **Descargar mis datos** | Un archivo JSON con todo: gastos con sus productos y repartos, comercios, productos, personas, presupuestos, cuentas, garantías, reclamaciones, suscripciones dadas de baja, metas con sus aportaciones, ingresos y amigos con sus precios. | Guardar una copia completa o llevarte tus datos a otro programa. |
| **Gastos en CSV** | Una hoja con todos tus gastos, una fila por ticket. | Abrirlos en Excel o en otra hoja de cálculo. |

Pasos:

1. Ve a **Papeles › Privacidad**.
2. Pulsa **Descargar mis datos** o **Gastos en CSV**.
3. Tu navegador guarda el fichero en tu carpeta de descargas:
   - el JSON se llama `nuvora-mis-datos-AAAA-MM-DD.json`, con la fecha del día;
   - el CSV se llama `gastos-AAAA-MM-DD.csv`.

También puedes descargar el JSON desde el menú de tu cuenta: **Descargar mis datos**.

El JSON no incluye los ficheros de los tickets (las fotos o PDF), solo sus datos.

### Qué columnas trae el CSV de gastos

**Fecha**, **Comercio**, **NIF**, **Documento** (ticket o factura), **Nº**, **Categoría**, **Forma de pago**, **Total**, **Tu parte**, **Compartido** (Sí o No), **Estado** (Revisar, Correcto o Duplicado), **Errores** y **Avisos**. Usa punto y coma como separador y coma decimal, así que se abre bien en Excel en español.

:::tip[Consejo]
Si solo quieres algunos gastos (de un mes, de una categoría…), fíltralos primero en [Gastos](/nuvora/dinero/gastos/) y expórtalos desde allí.
:::

## Cómo borrarlo todo {#borrar}

En el bloque **Borrar todo** puedes eliminar todos tus datos de Nuvora de una vez.

1. Descarga antes tus datos si los quieres conservar (ver [Cómo descargar tus datos](#descargar)).
2. En **Borrar todo**, escribe `BORRAR` en la casilla **Escribe BORRAR para confirmar**. Da igual si lo escribes en mayúsculas o minúsculas.
3. Pulsa **Borrar todos mis datos**.
4. Verás el mensaje «Todos tus datos se han borrado».

Si no escribes la palabra, verás «Escribe BORRAR para confirmar» y no se borra nada.

Qué se borra:

- todos tus gastos, con sus productos, repartos y los ficheros que subiste;
- tus comercios y productos dados de alta;
- tus ingresos, cuentas, presupuestos y metas con sus aportaciones;
- tus garantías, reclamaciones y suscripciones dadas de baja;
- tus amigos y los precios que te enviaron;
- las personas con las que compartías gastos;
- el historial de tu ahorro.

Qué no se borra:

- **tu cuenta de usuario**: sigues pudiendo entrar con tu correo o con Google, con Nuvora vacía;
- los datos de las demás cuentas que usen la misma Nuvora.

:::caution[Importante]
Borrar todo es para siempre. No se puede deshacer y Nuvora no guarda ninguna copia.
:::

## Cómo se protegen tus datos

- Cada persona tiene su propia cuenta (ver [Tu cuenta](/nuvora/cuenta/)). Tus tickets, ingresos, metas y amigos solo los ves tú.
- Las personas con las que compartes gastos solo ven lo que marcas como compartido.
- Tus amigos solo reciben el último precio de algunos productos, sin tu nombre (ver [Amigos](/nuvora/ahorrar/amigos/)).
- Las respuestas de **Pregunta a Nuvora** se calculan con tus tickets, sin enviar nada fuera (ver [Buscar y preguntar](/nuvora/buscar-y-preguntar/)).

## Problemas frecuentes

### Si el botón de borrar no hace nada

Comprueba que has escrito `BORRAR` en la casilla. Sin esa palabra, Nuvora no borra nada.

### Si quieres volver a los datos de ejemplo

Puedes cargar otra vez los datos de ejemplo de la demo (ver [Primeros pasos](/nuvora/primeros-pasos/)). Ojo: eso también borra lo que hayas subido.
