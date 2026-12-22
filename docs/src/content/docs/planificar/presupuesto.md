---
title: Presupuesto
description: Pon un límite mensual a cada categoría y mira cómo vas a lo largo del mes.
sidebar:
  order: 1
---

En **Presupuesto** decides cuánto quieres gastar al mes en cada categoría (supermercado, restaurantes, ocio…) y ves, día a día, si vas bien o te estás pasando. Está en **Planificar › Presupuesto**. También llegas desde el bloque de presupuesto de [Inicio](/nuvora/inicio/).

![Pestaña Presupuesto](../../../assets/img/presupuesto.png)

## Qué cuenta en el presupuesto

- **Solo el mes en curso.** El título de la página dice el mes (por ejemplo, **Presupuesto · diciembre de 2026**). El día 1 de cada mes empiezas de cero.
- **Tu parte de cada gasto.** Si un gasto está [repartido](/nuvora/planificar/compartidos/), solo cuenta lo que te toca a ti. Si lo pagaste tú pero no participas en el reparto, no cuenta nada.
- **La fecha del ticket**, no el día en que lo subiste.
- **No cuentan** los tickets marcados como duplicados ni los que no tienen fecha.
- Cada gasto cuenta en su categoría. Si un gasto está en la categoría equivocada, corrígela en [Gastos](/nuvora/dinero/gastos/).

## Qué ves

### El aviso de ingresos

Si has apuntado [ingresos](/nuvora/dinero/ingresos/) y tienes algún límite, arriba aparece un aviso que compara tus límites con lo que ingresas de media al mes (la media de los tres últimos meses completos). Por ejemplo:

> Ingresas de media **2.000 €** al mes y tus límites suman **1.400 €** (70 %). Si los cumples, te quedan unos 600 € para lo demás y para ahorrar.

Si tus límites se llevan más del 90 % de lo que ingresas, el aviso sale en color de alerta y te dice que te deja muy poco margen. El botón **Ingresos** te lleva a esa pestaña.

### Las cuatro cifras de arriba

| Cifra | Qué significa |
| --- | --- |
| **Gastado este mes** | Lo que llevas gastado en todas las categorías (tu parte). Debajo, en qué día del mes estás: «día 12 de 31». |
| **Suma de tus límites** | La suma de los límites que has puesto. Debajo, cuántas categorías tienen límite y, si hay ingresos, qué porcentaje de lo que ingresas suponen. Si no tienes ningún límite, verás «—». |
| **Previsión a fin de mes** | Lo que gastarás este mes si sigues al mismo ritmo. |
| **Categorías pasadas** | En cuántas categorías ya has superado el límite. Debajo, cuántas están cerca del límite. |

Si alguna categoría está pasada o cerca del límite, debajo aparece un aviso con sus nombres.

### Cómo se calcula la previsión

Nuvora divide lo que llevas gastado entre los días que han pasado del mes y lo multiplica por los días que tiene el mes.

Ejemplo: el día 10 de un mes de 30 días llevas 120 € en **Restaurantes**. Vas a 12 € al día, así que la previsión es 12 × 30 = **360 €**.

Es una estimación sencilla: al principio del mes puede exagerar (si el día 2 haces la compra grande, parecerá que vas a gastar muchísimo).

### La lista Por categoría

En **Por categoría** aparecen todas las categorías de Nuvora, tengan límite o no. Primero las que te has pasado, luego las que están cerca, luego las que van bien y al final las que no tienen límite.

En cada fila ves:

- **La categoría** y su **estado**:

  | Estado | Cuándo sale |
  | --- | --- |
  | **Vas bien** | Llevas gastado menos del 80 % del límite. |
  | **Cerca del límite** | Llevas el 80 % o más del límite, sin pasarte. |
  | **Te has pasado** | Llevas gastado más que el límite. |
  | **Sin límite** | No has puesto límite a esta categoría. |

- **La barra**, si hay límite. La parte llena es lo gastado. La parte más clara que sigue es la previsión a fin de mes. La **línea vertical** marca cuánto del mes ha pasado (el porcentaje sale junto al título **Por categoría**). Si la parte llena va por delante de la línea, gastas más rápido de lo previsto.
- **Las cifras**: «**80 €** de 200 € · quedan 120 €», o «… · 30 € por encima» si te has pasado. Si aún no te has pasado pero a este ritmo lo harás, añade «a este ritmo acabarás en …». Sin límite, solo ves lo gastado este mes.
- **Debajo**: cuántos gastos llevas este mes en esa categoría y la **media de los 3 meses anteriores**, que te sirve de referencia para poner el límite.
- **ver gastos**: abre [Gastos](/nuvora/dinero/gastos/) filtrado por esa categoría y desde el día 1 de este mes. Solo aparece si hay algún gasto.
- **El límite**, a la derecha, editable.

## Cómo poner un límite

1. Ve a **Planificar › Presupuesto**.
2. Busca la categoría en **Por categoría**.
3. Escribe el importe en la casilla de la derecha (donde pone **Sin límite**). Puedes usar coma para los céntimos: `250` o `249,90`.
4. Pulsa el botón de guardar (la marca de verificación) que hay al lado, o pulsa Intro.

Verás el cambio al momento en la barra y en las cifras de arriba.

### Cómo cambiar o quitar un límite

- Para cambiarlo, escribe el nuevo importe y guárdalo.
- Para quitarlo, borra el importe, deja la casilla vacía y guárdalo. También se quita si guardas 0. La categoría pasa a **Sin límite**.

:::tip[Consejo]
Si es tu primer presupuesto, empieza por las categorías en las que más gastas y pon un límite parecido a tu media de los últimos meses. Luego ve bajándolo poco a poco.
:::

## Problemas frecuentes

### Si un gasto no aparece en el presupuesto

- Comprueba que el ticket tiene **fecha** y que es de este mes.
- Comprueba que no está marcado como **duplicado**.
- Si es compartido, recuerda que solo cuenta tu parte. Míralo en [Compartidos](/nuvora/planificar/compartidos/).

### Si un gasto está en la categoría equivocada

Ábrelo en [Gastos](/nuvora/dinero/gastos/) y cambia su categoría. El presupuesto se actualiza solo.

### Si al guardar sale un error

Revisa el importe: solo números, con coma o punto para los céntimos. La casilla se marca en rojo si no se puede leer.
