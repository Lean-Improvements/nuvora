---
title: Renta
description: Los gastos del año que pueden desgravar y tus ingresos, reunidos para la declaración.
sidebar:
  order: 2
---

**Renta** junta los gastos de tus tickets que pueden dar derecho a deducción en la declaración de la renta, y resume tus ingresos del año para que compruebes el borrador de Hacienda. Es una ayuda para no olvidarte de nada: Nuvora agrupa los gastos y te dice qué revisar, pero no calcula la deducción. La encuentras en **Papeles › Renta**.

![Pestaña Renta](../../../assets/img/renta.png)

:::caution[Importante]
Las deducciones dependen de tu comunidad autónoma, de tus ingresos y cambian cada año. Revísalas siempre en el borrador de Hacienda antes de presentar la declaración.
:::

## Qué ves en la pestaña

### El año

Debajo del título tienes tres pestañas con los años: el **año actual** y los **dos anteriores**. Al entrar se abre el año actual. Pulsa otro año para ver sus datos; el título cambia a «Renta 2025», por ejemplo.

Recuerda que la declaración se presenta al año siguiente: en la primavera de 2026 declaras lo de 2025.

### Las tres cifras de arriba

| Cifra | Qué significa |
| --- | --- |
| **Gastos que pueden desgravar** | La suma de todos los gastos de los apartados, **tu parte**, en ese año. |
| **Apartados** | Cuántos apartados tienen algún gasto ese año. |
| **Justificantes** | Cuántos tickets hay en total en los apartados, guardados en Nuvora. |

**Tu parte** significa que, si un gasto lo [compartes](/nuvora/planificar/compartidos/) con otras personas, solo cuenta lo que pagas tú. Por ejemplo, si pagas a medias una cuota de gimnasio de 40 €, en la renta suma 20 €.

### Tus ingresos del año

El bloque **Tus ingresos de** (año) solo aparece si has apuntado algún ingreso en ese año en [Ingresos](/nuvora/dinero/ingresos/). Con **Ver ingresos** vas a esa pestaña. Muestra:

| Dato | Qué significa |
| --- | --- |
| **Neto: lo que te ha entrado** | La suma de todos los ingresos del año, de cualquier tipo. |
| **Bruto del trabajo** | La suma del bruto de tus nóminas y pagas extra. Si alguna no tiene el bruto apuntado, verás «(faltan N nóminas)». Si no hay ninguno, verás una raya. |
| **Retenciones de IRPF ya pagadas** | La suma de la retención de tus nóminas y pagas extra. |
| Tipos de ingreso | Cuántos tipos tienes y cuáles: **Nómina**, **Paga extra**, **Trabajo por tu cuenta**, **Alquiler que cobras**, **Devolución**, **Venta de segunda mano** u **Otro ingreso**. |

Compara el bruto y las retenciones con los datos fiscales de Hacienda: si coinciden, el borrador está bien en esa parte. Ten en cuenta que los alquileres que cobras y las ventas con ganancia también se declaran.

:::tip[Consejo]
Para que el bruto y las retenciones salgan completos, apunta en cada nómina el **Bruto (opcional)** y la **Retención IRPF (opcional)** al registrarla en [Ingresos](/nuvora/dinero/ingresos/). Los encuentras en tu nómina en papel o en PDF.
:::

### Los apartados

Cada apartado con gastos ese año aparece como una tarjeta con:

- su nombre y una etiqueta: **estatal** (vale en toda España) o **autonómica** (depende de tu comunidad);
- el **total** del apartado;
- una nota con qué revisar;
- la lista de justificantes: el comercio o entidad, la fecha y el importe (tu parte). Pulsa uno para abrir el ticket.

Los apartados que no tienen gastos ese año no se muestran.

## Qué gastos reúne cada apartado

| Apartado | Ámbito | Qué gastos entran |
| --- | --- | --- |
| **Donativos a ONG y fundaciones** | estatal | Los tickets de la categoría **Donativos**, y los que incluyan «donativo», «donación» o «cuota de socio». |
| **Material escolar, libros de texto e idiomas** | autonómica | Los tickets de la categoría **Educación**. |
| **Gimnasio y deporte** | autonómica | Los tickets de gimnasios, clubes deportivos o polideportivos (por el nombre del comercio o del producto). |
| **Guardería y escuela infantil** | autonómica | Los tickets de una guardería o escuela infantil. |
| **Alquiler de tu vivienda** | autonómica | Los recibos que incluyan «alquiler de vivienda», «renta mensual vivienda» o «mensualidad alquiler». |

Qué revisar en cada uno:

- **Donativos**: la entidad debe enviar el certificado a Hacienda. Comprueba que aparece en tus datos fiscales.
- **Educación**: varias comunidades deducen gastos de educación de los hijos. Revisa los requisitos de la tuya.
- **Gimnasio y deporte**: algunas comunidades deducen las cuotas de gimnasios, clubes o actividades deportivas.
- **Guardería**: hay deducciones estatales y autonómicas por hijos menores de 3 años.
- **Alquiler**: según tu comunidad, tu edad, tus ingresos y la fecha del contrato, puede desgravar.

Solo cuentan los gastos válidos: los tickets marcados como **Duplicado** no se incluyen.

:::note[Nota]
Un ejemplo: en 2025 donaste 60 € a una fundación ficticia, pagaste 4 cuotas de 39,90 € en el Gimnasio Centro y compraste material escolar por 38,70 € en la Librería Grafito. Verás tres apartados, 6 justificantes y 258,30 € en **Gastos que pueden desgravar**.
:::

## Cómo preparar la renta

1. Ve a **Papeles › Renta**.
2. Elige el año que vas a declarar (normalmente, el anterior al actual).
3. Revisa cada apartado. Pulsa un justificante para abrir el ticket y comprobar que es correcto.
4. Si falta algún gasto, súbelo desde [Subir](/nuvora/subir/). Si un gasto está en una categoría equivocada, corrígela en su ficha (por ejemplo, ponle **Donativos** o **Educación**).
5. Compara **Tus ingresos** con los datos fiscales de Hacienda.
6. Pulsa **Descargar CSV** para guardar la lista.
7. Abre tu borrador de Hacienda y comprueba qué deducciones te corresponden.

## Cómo descargar la lista

Pulsa **Descargar CSV**, arriba a la derecha. Se descarga el fichero `nuvora-renta-AÑO.csv` del año que estás viendo, preparado para abrirlo en Excel en español. Tiene una fila por justificante y estas columnas:

| Columna | Contenido |
| --- | --- |
| **Apartado** | El nombre del apartado. |
| **Ámbito** | estatal o autonómica. |
| **Fecha** | La fecha del ticket (año-mes-día). |
| **Comercio o entidad** | Quién te cobró. |
| **Importe (tu parte)** | Lo que pagaste tú, con coma decimal. |

El CSV no incluye el bloque de ingresos.

## Si aún no tienes gastos para la renta

Verás el mensaje «En (año) no hay donativos, gastos de educación, gimnasio, guardería ni alquiler en tus tickets». Prueba con otro año o sube esos tickets.

## Problemas frecuentes

### Si un gasto que desgrava no aparece

- Comprueba que su fecha es del año que estás viendo.
- Para **Donativos** y **Educación**, mira que el gasto tiene esa categoría. Cámbiala en su ficha si no.
- Para gimnasio, guardería o alquiler, Nuvora se fija en el nombre del comercio y de los productos. Si no los reconoce, el gasto no entra.
- Si el ticket está marcado como **Duplicado**, no cuenta.

### Si no ves el bloque de ingresos

Solo aparece si hay ingresos apuntados en ese año. Apúntalos en [Ingresos](/nuvora/dinero/ingresos/).

### Si el bruto dice «faltan nóminas»

Alguna nómina o paga extra no tiene el bruto apuntado. Edítala en [Ingresos](/nuvora/dinero/ingresos/) y añade el **Bruto (opcional)** y la **Retención IRPF (opcional)**.
