---
title: Tu cuenta
nav_order: 3
description: Crear tu cuenta, entrar con correo o con Google, y salir.
---

# Tu cuenta
{: .no_toc }

Cada persona tiene su propia Nuvora. Tus tickets, ingresos, metas y amigos solo los ves tú.
{: .fs-5 .fw-300 }

1. TOC
{:toc}

## Crear una cuenta

1. Abre Nuvora. Si no has entrado, verás la pantalla **Entra en tu Nuvora**.
2. Pulsa **Crea una**.
3. Escribe tu **nombre**, tu **correo** y una **contraseña** de al menos 8 caracteres.
4. Pulsa **Crear cuenta**.
5. Te llega un correo con el asunto **Confirma tu correo para activar tu cuenta de Nuvora**. Pulsa **Confirmar mi correo**.
6. Verás **Correo confirmado**. Pulsa **Entrar** y escribe tu correo y tu contraseña.

Tu Nuvora empieza vacía. Empieza por [subir tu primer ticket]({{ '/subir/' | relative_url }}).

### Si no te llega el correo

- Mira en la carpeta de spam.
- En la pantalla **Revisa tu correo**, pulsa **Reenviar el enlace**. También aparece si intentas entrar sin haber confirmado.
- El enlace caduca en 24 horas y solo sirve una vez. Si ha caducado, pide otro.

{: .nota }
Si Nuvora está instalada sin servidor de correo (lo normal al probarla en tu ordenador), los correos no se envían: se guardan en la carpeta `storage/correos` y el enlace aparece en la ventana donde ejecutaste `npm run dev`.

{: .consejo }
Tu nombre aparece en el saludo de Inicio y firma las cartas de [reclamación]({{ '/ahorrar/' | relative_url }}).

## Entrar

Escribe tu correo y tu contraseña y pulsa **Entrar**. Siempre entras en **Inicio**.

Si el correo o la contraseña no son correctos, Nuvora te lo dice sin aclarar cuál de los dos falla.

## Entrar con Google

Pulsa **Continuar con Google** (o **Registrarte con Google**). Con Google no hace falta confirmar el correo: Google ya lo ha hecho.

- La primera vez se crea tu cuenta con el nombre y el correo de Google.
- Si ya tenías cuenta con ese mismo correo, Google se vincula a ella: puedes entrar de las dos formas.
- Solo se aceptan correos que Google ha verificado.

{: .nota }
Si el botón aparece desactivado, Google aún no está configurado en esa instalación. El README del repositorio explica cómo hacerlo.

## La cuenta de demostración

Para enseñar Nuvora sin datos reales existe una cuenta con un año de gastos de ejemplo:

| Correo | Contraseña |
| --- | --- |
| `demo@nuvora.test` | `nuvora-demo` |

La pantalla de entrar la recuerda mientras la lectura de tickets esté en modo de prueba. Es pública: no guardes en ella nada tuyo.

## Salir

Pulsa tu avatar (las iniciales, arriba a la derecha) y elige **Salir**. Vuelves a la pantalla de entrar.

## Qué ven los demás

Nada de tu cuenta:

- Otra persona con su propia cuenta no ve tus tickets, ingresos, metas ni amigos.
- Tus [amigos]({{ '/ahorrar/' | relative_url }}) solo reciben precios sueltos (producto, tienda, mes y precio), nunca tus tickets.
- [Descargar mis datos]({{ '/papeles/' | relative_url }}) y **Borrar todo** solo afectan a tu cuenta.
