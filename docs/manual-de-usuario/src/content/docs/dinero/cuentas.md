---
title: Cuentas
description: Tus tarjetas, la cuenta de los recibos y el efectivo, y cuánto sale de cada una.
sidebar:
  order: 3
---

La pestaña **Cuentas** reúne tus tarjetas de distintos bancos, la cuenta de los recibos y el efectivo en un solo sitio, y te dice cuánto sale y cuánto entra en cada una. Está en **Dinero › Cuentas**.

![Pestaña Cuentas](../../../assets/img/cuentas.png)

:::note[Nota]
Nuvora no se conecta a tu banco, no pide claves y no guarda números completos de tarjeta. Como mucho, los 4 últimos dígitos para que distingas tus tarjetas.
:::

## Qué ves en cada cuenta

Cada cuenta es una tarjeta con su color. En la parte de arriba:

- El icono según el tipo (tarjeta, banco o efectivo) y el **nombre** que le diste.
- **•••• 1234** con los últimos 4 dígitos o, si no los pusiste, el tipo (por ejemplo, **Cuenta bancaria**).
- La etiqueta **Principal** si es la que más usas.

Debajo, las cifras:

| Cifra | Qué significa |
| --- | --- |
| **X € en** (mes) **(N)** | Lo que has gastado este mes con esa cuenta y cuántos gastos son. |
| **+X € han entrado · neto Y €** | Solo si este mes ha entrado dinero en esa cuenta (por ejemplo, la nómina). El neto es lo que ha entrado menos lo gastado. |
| **X € gastados y +Y € ingresados en el último año** | Los últimos 365 días. La parte de ingresos solo aparece si hay ingresos en esa cuenta. |

Los gastos cuentan solo **tu parte** si son compartidos, y los duplicados no cuentan.

Ejemplo: en tu «Cuenta nómina» han entrado 1.800 € este mes y has pagado 450 € en recibos. Verás «450,00 € en diciembre (3)» y «+1.800,00 € han entrado · neto 1.350,00 €».

Después aparecen los **últimos gastos** de esa cuenta (hasta cuatro), con el comercio, la fecha y el importe. Pulsa uno para abrir su ficha.

Abajo tienes tres botones:

- **Ver gastos**: abre [Gastos](/nuvora/dinero/gastos/#filtrar) filtrado por esa cuenta.
- **Editar**: despliega el formulario de la cuenta.
- **Borrar**: borra la cuenta.

## Cómo asigna Nuvora la cuenta de un gasto {#asignacion}

Al subir un ticket, Nuvora le pone una cuenta según cómo pagaste:

| Forma de pago | Cuenta asignada |
| --- | --- |
| **Domiciliación** o **Transferencia** | Tu primera **Cuenta bancaria**. |
| **Efectivo** | Tu **Efectivo**. |
| **Tarjeta**, **Bizum** o sin forma de pago | Tu cuenta **Principal**; si no hay, la primera **Tarjeta de débito**, y si no, la primera **Tarjeta de crédito**. |

Si no tienes una cuenta de ese tipo, el gasto se queda sin cuenta. Puedes cambiarla en cualquier momento desde [la ficha del gasto](/nuvora/dinero/gastos/#cambiar-cuenta).

:::note[Nota]
La asignación se hace al subir el ticket. Si creas una cuenta nueva, los gastos que ya tenías no se mueven solos.
:::

## Gastos sin cuenta

Si algún gasto no tiene cuenta, verás el aviso **N gastos no tienen cuenta. Asígnala desde el gasto.** Pulsa **Ver** para abrir la lista de esos gastos y asígnales cuenta uno a uno desde su ficha.

## Cómo añadir una tarjeta, cuenta o efectivo {#nueva-cuenta}

1. Ve a **Dinero › Cuentas**.
2. Baja hasta **Añadir tarjeta, cuenta o efectivo**.
3. Escribe un **Nombre**, por ejemplo «Tarjeta del día a día». Es obligatorio.
4. Elige el **Tipo**: **Tarjeta de débito**, **Tarjeta de crédito**, **Cuenta bancaria** o **Efectivo**.
5. Si quieres, escribe los **Últimos 4** dígitos. Solo se guardan cifras.
6. Marca **La que más uso** si es tu cuenta principal.
7. Pulsa **Añadir**. Verás **Cuenta añadida.**

La primera cuenta que añadas pasa a ser la **Principal** aunque no marques la casilla. Solo puede haber una principal: si marcas otra, la anterior deja de serlo.

Si no escribes el nombre, verás **Pon un nombre a la cuenta.**

:::tip[Consejo]
Añade al menos una **Cuenta bancaria** (para los recibos y la nómina) y tu **Efectivo**. Así Nuvora asigna bien casi todos tus gastos e [ingresos](/nuvora/dinero/ingresos/).
:::

## Cómo cambiar una cuenta

1. En la cuenta, pulsa **Editar**.
2. Cambia el **Nombre**, el **Tipo**, los **Últimos 4** o **La que más uso**.
3. Pulsa **Guardar**. Verás **Cuenta guardada.**

## Cómo borrar una cuenta

1. En la cuenta, pulsa **Borrar**.
2. Confirma en el aviso **¿Borrar «nombre»? Sus gastos se quedan, sin cuenta asignada.**

Los gastos y los ingresos de esa cuenta no se borran: se quedan sin cuenta. Verás **Cuenta borrada. Sus gastos quedan sin cuenta.**

## Si algo no va como esperas {#problemas}

### Si un gasto con tarjeta acaba en la cuenta equivocada

Nuvora no sabe con qué tarjeta pagaste, solo que fue con tarjeta: usa la principal. Cámbiala en la ficha del gasto. Si casi siempre usas otra, márcala como **La que más uso**.

### Si una cuenta muestra 0 € este mes

No hay gastos de este mes asignados a esa cuenta. Pulsa **Ver gastos** para comprobar cuáles tiene.
