# ONE / Open Digital Education

Portal escolar de primaria en Francia: cuaderno de enlace (cahier de liaison), mensajes y agenda, leídos de la plataforma ONE / Open Digital Education. Solo nube.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **ONE / Open Digital Education** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección del portal**: la dirección de su portal escolar, que empieza por `https://`.
- **Usuario** y **Contraseña**: los de la cuenta de padres. Gladys guarda la contraseña y nunca se escribe en los registros.
- **Intervalo de actualización**: con qué frecuencia se lee el portal (mínimo 5 minutos, 15 por defecto).

Haga clic en **Probar la conexión**: un mensaje de éxito muestra los contadores.

## Uso

Cree el dispositivo **ONE school portal** desde la pestaña de descubrimiento. Tiene cuatro valores de solo lectura: mensajes sin leer, avisos sin leer, eventos de hoy y próximo evento de la agenda.

## Escenas y paneles

- **Disparadores**: _Nuevo aviso del cuaderno de enlace_ (filtro por autor; variables: título, autor, fecha) y _Nuevo mensaje sin leer_ (variable: número). Los avisos ya presentes al arrancar no disparan nada.
- **Acción**: _Actualizar los datos escolares_ lee el portal al instante y devuelve los tres contadores.
- **Widget**: _Resumen escolar_ muestra contadores en directo, los próximos eventos y un botón para actualizar.

## Conviene saber

La plataforma se lee mediante las mismas páginas web que el sitio de los padres. No todas las escuelas activan todas las aplicaciones: una ausente cuenta como cero. Si el portal rechaza el acceso, el indicador de conexión se pone en rojo.
