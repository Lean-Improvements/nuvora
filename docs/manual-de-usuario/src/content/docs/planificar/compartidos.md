---
title: Compartidos
description: Reparte gastos con tu pareja, tu piso o tus viajes y mira quién debe a quién.
sidebar:
  order: 4
---

En **Compartidos** llevas las cuentas con la gente con la que compartes gastos: tu pareja, tu piso, un viaje con amigos. Apuntas quién pagó cada gasto y entre quiénes se reparte, y Nuvora calcula quién debe a quién con el menor número de transferencias. Está en **Planificar › Compartidos**. También llegas desde el bloque de compartidos de [Inicio](/nuvora/inicio/) y desde el enlace **Ver saldos** de cada gasto.

![Pestaña Compartidos](../../../assets/img/compartidos.png)

:::note[Nota]
Las personas de **Compartidos** son solo nombres que apuntas tú: no tienen cuenta en Nuvora, no reciben nada y no ven tus datos. No tiene nada que ver con [Amigos](/nuvora/ahorrar/amigos/), que sirve para comparar precios con otros usuarios.
:::

## Cómo funciona, en tres pasos

1. **Añade a las personas** con las que compartes gastos, en esta pestaña.
2. **Reparte cada gasto** desde su ficha en [Gastos](/nuvora/dinero/gastos/), en el apartado **Compartir gasto**.
3. **Mira los saldos** aquí y haz las transferencias que te indica **Para quedar en paz**.

## Personas

En el bloque **Personas** ves a todas las personas con las que compartes gastos, cada una con su inicial y su color. La primera eres tú, marcada con **(tú)**: Nuvora te añade sola.

### Cómo añadir a una persona

1. Ve a **Planificar › Compartidos**.
2. En **Personas**, escribe el nombre en la casilla **Nombre (p. ej. Ana)**.
3. Pulsa **Añadir**.

Verás el mensaje «Ana añadido.». No puedes añadir dos personas con el mismo nombre (da igual mayúsculas o minúsculas): Nuvora te avisa con «Ya tienes a …». Si la casilla está vacía, te pide «Escribe un nombre.».

### Cómo quitar a una persona

Pulsa la **X** que hay junto a su nombre.

Solo puedes quitar a alguien que no aparezca en ningún gasto compartido, ni como quien pagó ni en un reparto. Si aparece, Nuvora te avisa: «… aparece en gastos compartidos: quita primero esos repartos». A ti no te puedes quitar.

## Cómo repartir un gasto

Antes necesitas tener al menos a otra persona en **Personas**. Si no, la ficha del gasto te lo recuerda con un enlace a **Compartidos**.

1. Ve a [Gastos](/nuvora/dinero/gastos/) y abre el gasto.
2. Busca el apartado **Compartir gasto**.
3. En **Pagó**, elige quién lo pagó. Por defecto, tú.
4. En **Entre quiénes se reparte**, marca a las personas. Por defecto solo estás tú marcado; marca a las demás. Si no participas en el gasto (por ejemplo, lo pagaste tú pero era un regalo para otros), desmárcate.
5. Elige cómo se reparte:
   - **A partes iguales**: Nuvora divide el total entre las personas marcadas y te enseña la parte de cada una. Si la división no es exacta, los céntimos que sobran se reparten de uno en uno entre las primeras personas.
   - **Importes a mano**: escribe la parte de cada persona. Debajo ves «Suman … de …», que se marca como correcto cuando cuadra con el total del gasto y como error cuando no.
6. Pulsa **Guardar reparto**.

Verás «Reparto guardado.». Si los importes a mano no cuadran, Nuvora no guarda y te dice cuánto suman y cuánto es el gasto: «Las partes suman 40,00 € y el gasto es de 45,00 €». Las partes no pueden ser negativas.

Para cambiar un reparto, vuelve a abrir el gasto, cambia lo que quieras y guarda de nuevo.

### Cómo dejar de compartir un gasto

En el apartado **Compartir gasto** del gasto, pulsa **No compartir**. El gasto vuelve a ser solo tuyo, entero, y sale de los saldos.

### Qué cambia cuando compartes un gasto

- En tu [presupuesto](/nuvora/planificar/presupuesto/) solo cuenta **tu parte**. Si no participas en el reparto, ese gasto no cuenta en tu presupuesto.
- En [Gastos](/nuvora/dinero/gastos/) puedes filtrar los gastos compartidos.

## Saldos

El bloque **Saldos** aparece cuando tienes al menos a otra persona. Arriba dice cuántos gastos compartidos hay y cuánto suman. Para cada persona ves:

- **Pagó**: lo que ha pagado esa persona en total en los gastos compartidos.
- **le tocaba**: la suma de sus partes en esos gastos.
- **El saldo**: la diferencia entre las dos cifras.
  - **le deben …**: pagó más de lo que le tocaba.
  - **debe …**: pagó menos de lo que le tocaba.
  - **En paz**: está justo.

### Cómo se calcula

Ejemplo con dos gastos entre tú, Ana y Luis:

| Gasto | Pagó | Reparto |
| --- | --- | --- |
| Compra del súper, 90 € | Tú | 30 € cada uno |
| Cena, 60 € | Ana | 20 € cada uno |

| Persona | Pagó | Le tocaba | Saldo |
| --- | --- | --- | --- |
| Tú | 90 € | 50 € | le deben 40 € |
| Ana | 60 € | 50 € | le deben 10 € |
| Luis | 0 € | 50 € | debe 50 € |

Los saldos siempre suman cero: lo que unos deben es lo que a otros les deben.

## Para quedar en paz

Este bloque te dice qué transferencias hay que hacer para que nadie deba nada, con el menor número posible: quien más debe paga a quien más le deben, y así hasta cuadrar. Con el ejemplo anterior:

1. **Luis → Tú: 40 €**
2. **Luis → Ana: 10 €**

Si nadie debe nada, verás «Nadie debe nada a nadie.».

Nuvora no mueve dinero ni envía avisos: haz tú la transferencia o el Bizum.

:::caution[Importante]
Nuvora no tiene un botón para apuntar que alguien te ha pagado. Los saldos suman **todos** los gastos compartidos desde siempre. Cuando estéis en paz, la app te sugiere dejar de compartir los gastos ya saldados (con **No compartir** en cada uno) para empezar de cero. Ten en cuenta que, al hacerlo, esos gastos vuelven a contar enteros como tuyos en el [presupuesto](/nuvora/planificar/presupuesto/).
:::

## Lista de gastos compartidos

Al final de la página, **Gastos compartidos** muestra una tabla con todos los gastos repartidos:

| Columna | Qué muestra |
| --- | --- |
| **Fecha** | La fecha del ticket. |
| **Gasto** | El comercio. Pulsa para abrir el gasto y cambiar el reparto. |
| **Pagó** | Quién lo pagó. Tú sales como **Tú**. |
| **Reparto** | La parte de cada persona, con su color. |
| **Total** | El importe del gasto. |

**Ver en el listado** abre [Gastos](/nuvora/dinero/gastos/) filtrado por los gastos compartidos.

Si aún no has compartido ninguno, verás «Todavía no has compartido ningún gasto. Abre uno en Gastos y usa «Compartir gasto»» con el botón **Ir a Gastos**.

Los tickets marcados como duplicados no cuentan en los saldos.

## Problemas frecuentes

### Si no ves el apartado para repartir en la ficha del gasto

Añade antes a otra persona en **Personas**. Con solo tu nombre, la ficha te muestra un aviso en lugar del formulario.

### Si no puedes quitar a una persona

Aparece en algún gasto compartido. Busca esos gastos en la tabla **Gastos compartidos**, ábrelos y quítala del reparto (o pulsa **No compartir**). Si fue quien pagó, cambia **Pagó**. Después ya podrás quitarla.

### Si «Guardar reparto» no se puede pulsar

No hay ninguna persona marcada en **Entre quiénes se reparte**. Marca al menos una.
