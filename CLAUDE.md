# CLAUDE.md

Contexto del proyecto para Claude Code. `PLAN.md` es la fuente de verdad del
alcance y las fases; este archivo dice cómo se trabaja y qué ya está decidido.

Si `PLAN.md` y este archivo se contradicen, gana `PLAN.md`.

---

## Qué es

Sistema de reportes ciudadanos de hallazgos en la vía pública de El Salvador.
Alguien ve un hueco en la calle, le manda una foto a un bot de Telegram, y la
cuadrilla lo ve agrupado con los otros tres que reportaron lo mismo.

Hay dos usuarios con necesidades opuestas. **Quien reporta** está parado frente
al problema, con prisa, y tiene que poder reportar en menos de un minuto sin
instalar nada. **Quien despacha** mira el sistema ocho horas y su problema no
es recibir reportes sino saber cuáles son el mismo. El sistema existe para la
segunda persona; la primera es el sensor.

## El riesgo principal, y la respuesta

Agrupar mal en silencio. Si el sistema junta dos huecos distintos en un caso,
la cuadrilla arregla uno y cierra los dos, y el problema real queda escondido
detrás de un ticket resuelto.

**El modelo propone, el código decide, y lo que no se puede sostener se
informa.** El modelo clasifica y sugiere; no asigna cuadrillas ni cierra casos.
La agrupación la decide código con umbrales medidos. Cada agrupación muestra su
evidencia y se puede deshacer. Lo que queda en el límite se marca como dudoso
con el motivo, esperando decisión humana.

Este principio no se negocia: es lo que hace el sistema verificable.

---

## Estado

**Fases 0, 1, 2, 6, 7 y 8 cerradas y verificadas. Fases 3, 4 y 5 escritas.** Lo
que existe:

- `InboundChannel` como contrato, con Telegram como primera implementación
- Webhook con secreto, límites, tope de cuerpo y **cero llamadas de red salientes**
- Trabajador aparte con dos colas en Postgres: fotos y clasificación
- Miniaturas, huella perceptual y retención que borra de verdad, huérfanos incluidos
- Clasificación con salida por esquema y confirmación por botones en el bot
- Agrupación por código con distancia PostGIS, evidencia escrita y deshacer
- Tablero con cola, detalle, mapa y panel de métricas; entrada con Google y con
  contraseña, y permisos comprobados en la API
- Dirección escrita de cada reporte, resuelta aparte y cacheada, en el tablero
  y en el aviso de vuelta
- Despacho: asignar cuadrilla, cerrar con foto de evidencia, y **aviso de
  vuelta a todos los que reportaron**, encolado y con reintentos
- Tablero en vivo por SSE sobre `LISTEN/NOTIFY`, sin sondeo
- Catorce pruebas extremo a extremo con Playwright contra el sistema levantado
- Veinte migraciones, una por tabla, y seeders versionados aparte
- 339 pruebas y 14 recorridos en verde, CI en verde

**La fase 6 se cerró el 15 de septiembre de 2026.** Un reporte real desde un
teléfono recorrió todo —foto, ubicación, propuesta, confirmación, asignación,
en curso, y cierre con foto del arreglo y la nota «Ya se asfaltó»— y los tres
avisos volvieron al teléfono. Comprobado en los datos y no solo en la pantalla:
caso `closed`, una foto de arreglo, tres notificaciones en `sent`.

**Las fases 3, 4 y 5 no están cerradas**, y cada una espera una verificación que
no se puede fabricar:

| Fase | Le falta |
|---|---|
| 3 — clasificación | 200 fotos etiquetadas: exactitud por categoría y matriz de confusión |
| 4 — agrupación | 200 reportes agrupados a mano: las dos tasas por separado |
| 5 — el tablero | Alguien que no vio el sistema mira un caso agrupado y lo entiende solo |


(La fase 7 sí está cerrada: sus pruebas corren en CI contra el sistema
levantado, que es exactamente lo que pedía su verificación.)

El código que mide las tres existe y **avisa cuando la muestra no alcanza** en
vez de dar un número. Las etiquetas de la fase 3 se juntan solas: cada
confirmación en el bot es una.

**La fase 8 se cerró el 20 de noviembre de 2026.** Corre en
`https://smart-report-sv.duckdns.org` —Oracle Always Free en Querétaro, ARM
2 OCPU / 12 GB— con el bot de produccion `@smartreport_sv_bot`. Un reporte real
desde un telefono recorrio todo sobre lo desplegado, comprobado en los datos:
propuesta `vialidad/alta` en 1,9 s y confirmada, direccion resuelta («Colonia
Manuel José Arce, San Salvador»), caso asignado, en curso y `closed` con una
foto de arreglo, y tres avisos en `sent` al primer intento. Costo por reporte
medido con el: **USD 0,0015** (n=1), y el 98 % es el modelo; el resto, a precio
de lista de R2, cae dentro del nivel gratuito.

## Decisiones tomadas

No hace falta volver a discutirlas. Si alguna hay que revertir, que sea con un
motivo nuevo y quede escrito.

**`/health` devuelve 200 aunque esté degradado.** El estado va en el cuerpo,
con `checks` e `issues`. Un 503 hace que el orquestador reinicie el contenedor
en bucle por un problema de datos que reiniciar no arregla.

**Las migraciones corren en `start.sh`**, no en un hook del proveedor. Un hook
que no corre falla en silencio; esto falla fuerte y no arranca.

**La cola vive en Postgres** con `SELECT … FOR UPDATE SKIP LOCKED`. No hay
Redis. Es una tabla, un índice y un bucle de trabajador; un segundo almacén es
infraestructura que hay que desplegar, vigilar y explicar. Si el volumen lo
justifica, se cambia el adaptador de cola.

**El canal es un adaptador desde la fase 1**, no después. Telegram es la
primera implementación de la interfaz. WhatsApp queda fuera del alcance por el
trámite de cuenta verificada de Meta, no por diseño.

**La ubicación se pide con el botón nativo de Telegram**, nunca de los EXIF de
la foto: Telegram comprime las imágenes y les quita los metadatos.

**TypeScript está en 6.0.3 y no en 7.** `typescript-eslint` declara
`typescript >=4.8.4 <6.1.0` y entra transitivamente vía `eslint-config-next`.
Cuando suban el techo, migrar es cambiar el número.

**El sondeo al modelo en `/health` se cachea 60 segundos** y usa
`models.list(limit=1)`, que no genera tokens. El panel consulta cada diez
segundos; sin caché eso es cuota y latencia regaladas.

**El chequeo de esquema falla en cualquier dirección.** Una base adelantada
respecto al código desplegado rompe igual que una atrasada.

**Webhook también en desarrollo, con túnel.** No long polling. La verificación
de la fase 1 mide el tiempo de respuesta del webhook, y con long polling no hay
webhook que medir. Además, lo que el sondeo se salta no es cosmético: el
secreto en la cabecera, la presión del segundo, y los reintentos de Telegram.
`make tunnel` levanta cloudflared y registra el webhook; al salir lo borra.

**El webhook no hace ni una llamada de red saliente.** La respuesta a quien
reporta viaja en el cuerpo de la propia respuesta HTTP (`method: sendMessage`).
Es lo que mantiene la mediana en milisegundos. Si algún día hace falta más de
un mensaje, va por `BackgroundTasks`, nunca dentro del handler.

**El `file_id` de Telegram es un comprobante, no almacenamiento.** El
`file_path` que se pide con él caduca en una hora, y las fotos vivirían en una
cuenta de bot que no controlamos: si el token se rota, se pierde la evidencia
de todos los casos a la vez. Los bytes se copian a almacenamiento propio en la
fase 2; `report_photos` ya tiene la fila y las columnas esperando.

**Almacenamiento S3-compatible: MinIO en local, R2 al desplegar.** Se elige por
egreso y no por espacio: 10 GB son unas cuarenta mil fotos de Telegram, pero el
tablero sirve las mismas fotos ocho horas al día. R2 no cobra egreso. Supabase
queda descartado porque pausa el proyecto tras una semana sin tráfico, lo que
mataría al usuario de prueba de la fase 5. El vendedor es una variable de
entorno; lo que no es reversible es el protocolo, y ese es S3.

**El secreto del webhook falla cerrado.** Sin `TELEGRAM_WEBHOOK_SECRET` se
rechaza todo. Abrir sería el peor error posible: el bot aceptaría reportes de
cualquiera y nadie se enteraría hasta ver datos falsos en el tablero. Se compara
con `hmac.compare_digest`, no con `==`.

**`X-Forwarded-For` no se lee salvo que haya proxy declarado.** Esa cabecera la
escribe cualquiera: leerla sin más permite saltarse el límite por IP mandando
una distinta cada vez. `TRUSTED_PROXY_HOPS` dice cuántos saltos contar desde la
derecha; con cero se usa la IP del socket.

**Las IP no se guardan en claro.** La tabla de límites solo necesita saber si
dos peticiones vienen del mismo lado, no de dónde. Se guarda un HMAC.

**Dos límites y no uno.** Por IP protege el servicio; por usuario protege el
almacenamiento y la cuota del modelo. Una oficina entera sale por una sola IP y
una persona puede cambiar de red: son problemas distintos.

**El crudo se confirma en su propia transacción.** Si interpretar el update
falla, se revierte lo aplicado pero el payload original queda, que es lo único
que permite reprocesar. Y se responde 200: un error haría que Telegram reintente
para siempre algo que nunca va a poder parsearse.

**ESLint queda en 9.39.5 y no en 10.** `eslint-config-next` arrastra
`eslint-plugin-react`, que declara techo `eslint ^9.7`. Con ESLint 10 el linter
no falla: revienta con un `TypeError`, que es peor porque parece otra cosa. Es
la misma forma que la nota de TypeScript.

**El costo se mide con fotos reales, nunca sintéticas.** Se intentó al revés
en la fase 2 y salió un 28,5 % bajo: las sintéticas se calibraron por el tamaño
del original, pero su miniatura pesaba 2,6 veces menos que la de una foto de
verdad, porque el detalle real no comprime a 320px como una textura generada.
El rendimiento sí se mide con sintéticas; ahí el contenido no cambia nada.

**La cola de fotos es la propia tabla de fotos.** El trabajo *es* la fila, y una
tabla genérica de trabajos sería infraestructura para un segundo tipo de trabajo
que todavía no existe. Cuando llegue la clasificación, se decide con dos casos a
la vista en vez de uno imaginado.

**Se marca `processing` y se confirma antes de descargar.** Mantener la
transacción abierta durante la descarga tendría la fila bloqueada varios
segundos, y una transacción larga estorba a toda la base. El precio es
`locked_at` y un reclamo de filas huérfanas, que es más barato que lo otro.

**Se distingue el fallo transitorio del permanente.** La red vuelve a la cola
con espera creciente; un archivo que no es imagen queda en `failed` a la
primera. Reintentar lo permanente llega a la misma conclusión pagando cinco
veces el ancho de banda.

**La imagen se valida abriéndola, no olfateando sus bytes.** Un archivo con
cabecera JPEG y basura detrás pasa cualquier número mágico y revienta después.
Además ahorra `libmagic` como dependencia del sistema.

**El original se guarda sin reencodear.** Es evidencia; reencodearla la altera.
La miniatura va aparte y siempre en JPEG.

**Los duplicados se detectan pero no se comparten bytes.** El `content_sha256`
dice que dos reportes traen la misma foto —señal que la fase 4 quiere— pero cada
uno guarda su copia. Compartir bytes obliga a contar referencias, y contarlas
mal es cómo la retención borra una foto que otro caso todavía usaba.

**Las pruebas corren contra `smart_report_test`, nunca contra desarrollo.** Esto
no es pulcritud: la suite vacía tablas entre casos, y apuntando a la base de
desarrollo borra reportes reales. Pasó — un reporte mandado desde un teléfono
desapareció en un `make test`. Hay un guardia que se niega a correr si la URL no
termina en `_test`, antes del primer TRUNCATE y no después.

**Ningún registro puede llevar credenciales.** `python-telegram-bot` habla por
httpx, httpx registra la URL completa en INFO, y la URL de Telegram lleva el
token **dentro de la ruta**: el trabajador lo escupía en cada llamada. Se tapa
con un filtro en la raíz y además httpx queda en WARNING. Dos defensas porque
esta es la vía que ya falló una vez.

**El costo se mide con fotos reales, nunca sintéticas.** Se intentó al revés
en la fase 2 y salió un 28,5 % bajo: las sintéticas se calibraron por el tamaño
del original, pero su miniatura pesaba 2,6 veces menos que la de una foto real.
El rendimiento sí se mide con sintéticas; ahí el contenido no cambia nada.

**La imagen es dos tercios del costo de clasificar.** De 2 627 tokens, 858 son
el prompt y 1 769 la imagen. Encogerla a miniatura ahorra más que cambiar de
modelo, y el ahorro sirve con cualquiera de los tres.

**El clasificador usa `haiku-4.5` con miniatura**, elegido con el saldo a la
vista: USD 0,0018 por foto. Cuál conviene de verdad se decide con la matriz de
confusión, no de memoria. Subir de modelo es cambiar `CLASSIFY_MODEL`.

**El texto de quien reporta es pista, no instrucción.** El prompt lo dice
explícitamente y el modelo lo respeta: con una foto de un patio y el texto
«Bache en Av Manuel» devolvió `no_es_reporte`. Es la defensa contra inyección
por pie de foto.

**La agrupación tiene tres salidas, no dos.** `grouped`, `doubtful` y `alone`.
La banda de duda existe porque la asimetría manda: lo que queda en el límite
abre su propio caso con el candidato anotado, equivocándose hacia el error
molesto y nunca hacia el grave.

**Se agrupa por la categoría confirmada, nunca por la propuesta.** Agrupar con
lo que sugirió el modelo sin confirmar sería dejarlo decidir agrupaciones por la
puerta de atrás, que es justo lo que PLAN.md reserva para el código.

**La huella perceptual no fuerza uniones.** Una imagen idéntica a 60 m puede ser
un reenvío con ubicación propia, o sea una agrupación falsa de las graves. Se
anota como evidencia y deja el reporte dudoso; nunca lo junta sola.

**El comprobador de agrupación no importa el agrupador**, y hay una prueba que
falla si alguien lo agrega. Medir con la lógica que decide mide consistencia
consigo misma.

**Las pruebas vacían la base entera, derivada del esquema.** La lista escrita a
mano se quedó vieja al llegar la fase 4 y los casos se filtraban entre pruebas:
fallos que solo aparecían en la suite completa y desaparecían al correr la
prueba sola. Ahora sale de `Base.metadata`.

**El reloj del limitador es una función propia.** La ventana es fija y arranca
en el reloj de pared; una prueba que cruza el borde ve el contador reiniciarse.
Una prueba de seguridad que falla de vez en cuando enseña a ignorar el rojo.

**Ningún código puede vaciar la base de desarrollo.** Un listener en el motor
bloquea `TRUNCATE`, `DROP` y `DELETE`/`UPDATE` sin `WHERE` salvo que la base
termine en `_test`. Va enganchado al motor y no en cada sitio que borra: un
guardia que hay que acordarse de llamar protege solo al que ya iba con cuidado.
Pasó dos veces —la suite apuntando a desarrollo, y después un script de
depuración a mano— y las dos se perdió un reporte real. La escotilla es
`ALLOW_DESTRUCTIVE_SQL=1`, variable de entorno para que se vea.

**El bucket de pruebas también va aparte.** Aislar la base sin aislar el
almacenamiento deja el mismo agujero con otra forma: una prueba del barrido de
huérfanos borró objetos reales, porque «huérfano» significa «ningún registro lo
apunta» y los registros de desarrollo no están en la base de pruebas.

**La retención barre huérfanos**, con 24 horas de gracia. El trabajador sube los
bytes y después confirma la fila; sin margen, barrer durante esa ventana
borraría una foto que estaba entrando. Sin este barrido, un objeto que perdió su
fila queda fuera del alcance de la política para siempre.

**Y solo barre lo que tiene forma de foto** (`AAAA/MM/DD/...`). Barria todo lo
que ninguna fila de fotos apuntara, y en el bucket tambien viven los respaldos
(`respaldos/`) y los avatares (`avatares/`): cada dia se habria llevado el
respaldo de la vispera, dejando uno de catorce. Se detecto en produccion con dos
respaldos de menos de un dia, antes de perder ninguno. Cualquier prefijo nuevo
en el bucket queda fuera del barrido por defecto, que es el lado seguro.

**El aviso de vuelta se encola, nunca se manda en la peticion.** El cierre es
un hecho; avisarlo es un intento. Si mandar cuatro mensajes viviera dentro de la
peticion que cierra el caso, un fallo en el cuarto dejaria el caso sin cerrar.

**Un aviso por persona y por tipo, no por reporte.** Unico en (caso, canal,
usuario, tipo). Quien reporto tres veces recibe uno, y reabrir y volver a cerrar
no reenvia nada: un sistema que avisa dos veces de lo mismo se aprende a
ignorar.

**El mensaje habla del reporte, no del caso.** Quien reporto un hueco no sabe
que existe un caso ni por que su foto esta junto a otras tres.

**Y dice cual de sus reportes es: cuando lo mando y donde.** La categoria sola
no lo distingue —quien reporto dos fugas en la misma semana recibe dos veces
«tu reporte sobre el agua o drenaje»—, asi que el texto se arma por persona con
las señas de **su** reporte, no del caso. La hora va en la de El Salvador y los
nombres de dia y mes estan escritos en el codigo: el contenedor no trae la
configuracion regional en español y `strftime("%A")` devolveria «Sunday» sin
avisar.

**El sitio se enseña con direccion y punto, y el punto manda.** La direccion
se resuelve aparte y se guarda en el reporte; el enlace al punto va siempre. Si
hay que perder una, se pierde la de encima: el punto es el dato que recibio la
cuadrilla y el que uso la agrupacion, la direccion es la comodidad.

**La direccion se arma de los campos con estructura, nunca del nombre del
lugar.** El servicio devuelve tambien el negocio o edificio mas cercano, y
«Megacentro de Vacunacion» como direccion de un bache manda a la cuadrilla a
mirar la puerta equivocada. Se usan calle, colonia y ciudad. Sin calle ni
colonia no hay direccion: «San Salvador» a secas no lleva a nadie a ningun
lado, y una direccion que no sirve para llegar es peor que ninguna porque
parece que sirve.

**La direccion es la cuarta cola del trabajador, y la cola es la propia fila
del reporte.** `geocoded_at` nulo con ubicacion puesta. Va ahi y no en el aviso
porque es red, y un aviso que espera a un tercero se pierde por algo que ya se
sabia. Hacen falta las dos columnas y no una: sin la fecha no se distingue «no
se ha intentado» de «se intento y el sitio no tiene nombre», y el trabajador
reintentaria para siempre los descampados.

**Se puede apagar entero con `GEOCODE_ENABLED`.** Sin direccion el sistema
funciona igual y el aviso cae en el enlace. Que se pueda apagar es lo que
permite desplegar sin depender de un tercero desde el primer dia, y lo que
apaga las pruebas extremo a extremo: cada corrida inventa coordenadas por todo
el mapa, y pedirle el nombre de cada una a un servicio gratuito es gastarle la
cuota para resolver sitios que no existen.

**La direccion del caso es la del primer reporte que tenga una**, calculada al
leer y no guardada en el caso. El centroide se mueve cada vez que entra un
reporte; una direccion guardada ahi se recalcularia con el y el caso cambiaria
de nombre solo, delante de quien lo esta despachando. En el detalle cada
reporte enseña la suya, que puede ser otra: cuatro personas reportan el mismo
hueco desde cuatro esquinas.

**El servicio publico exige identificarse y una consulta por segundo.** Sin
`User-Agent` con contacto bloquea, y bloquea sin avisar. El tope se respeta
desde el codigo —una espera entre consultas— y no de palabra.

**El enlace va al final y sin punto detras.** Telegram se traga el punto dentro
del enlace y el mapa abre en un sitio que no existe. Hay una prueba que lo fija.

**La evidencia va en `case_photos`, no en `report_photos.kind='evidence'`.**
La fase 2 anticipo lo segundo y la anticipacion estaba mal: una foto de arreglo
la sube un operador, no se clasifica, no se le saca huella, y no puede entrar en
la agrupacion. Compartiendo tabla, olvidar un `WHERE kind='report'` una vez
mete la foto del arreglo como si fuera otro reporte del problema.

**No se cierra sin foto.** Un cierre sin evidencia es una afirmacion que nadie
puede comprobar.

**La retencion de la evidencia cuelga de `closed_at`, no de `updated_at`.** Un
caso reabierto deja `closed_at` en nulo, asi que su foto vuelve a estar fuera de
alcance mientras siga abierto.

**El worker de MapLibre se sirve desde `public/`, no desde el bundle.**
Turbopack no lo emite, así que el mapa se monta y **no pide una sola tesela**:
los pines se ven —son HTML— y el fondo no. Sin error en consola ni petición
fallida. Lo copia `scripts/copiar-worker-maplibre.mjs` antes de cada `dev` y
`build`, y se registra con `setWorkerUrl` **antes** de construir ningún mapa.
No se guardan los archivos en el repositorio a propósito: ahí se quedarían
viejos al subir la versión de MapLibre, y esto volvería a romperse sin que nadie
lo relacione.

**El CSS de una librería va al bundle principal, no dentro del componente.**
Con `dynamic()` el import acaba en el chunk que se carga aparte, y el lienzo de
MapLibre se quedaba sin posicionar: **los pines se veían** —MapLibre les pone
estilos en línea— **y el mapa no**. Un fallo mudo, sin error en consola ni en
red, que parece un problema de teselas y no lo es.

**El tablero se actualiza por SSE sobre `LISTEN/NOTIFY`, sin sondeo.** El
aviso sale de Postgres, que es donde ya vive la cola: cuando el trabajador
guarda una foto en su proceso y la API la tiene que enseñar en otro, Postgres ya
está en medio. SSE y no WebSocket porque el tablero escucha y no habla.

**El aviso de cambio sale de un disparador, no de llamadas en el código.** La
tentación es avisar a mano en cada sitio que cambia algo, y es así como el
tablero se queda viejo: basta olvidar uno. Un disparador no se puede olvidar, y
vive en una migración versionada.

**El plazo del latido lo pone psycopg, nunca `asyncio.wait_for`.** `wait_for`
**cancela** lo que estaba esperando cuando vence, y eso cierra el generador de
avisos: la siguiente lectura levantaba `StopAsyncIteration` y el flujo se moria
en el primer latido, cada veinte segundos y con cada tablero abierto. Parecia
funcionar —el navegador reconecta solo— y lo que se perdia eran los cambios
ocurridos en el hueco entre la muerte y la reconexion, que es exactamente lo
que nadie iba a notar hasta que importara. Se usa `conn.notifies(timeout=…)`,
que devuelve el control sin matar nada. Hay dos pruebas: una de que el flujo
aguanta varios latidos seguidos, y otra de que **despues** de callarse sigue
oyendo a Postgres —porque un flujo que aguanta los latidos pero ya no escucha
seria peor que el fallo original, al no dejar ni rastro en los registros.

**Por el flujo solo va «algo cambió aquí», nunca la fila.** Mandar el dato
obligaría a mantener dos formas de leer lo mismo, y la segunda se queda vieja.

**Las pruebas extremo a extremo corren contra el sistema levantado.** Sin
endpoints de prueba ni escrituras directas: los reportes entran por el webhook
real. Lo único sustituido es a qué servidor le habla el bot —`TELEGRAM_API_BASE_URL`
apunta a un Telegram falso— para no necesitar cuenta ni fotos reales en cada
corrida.

**Las pruebas corrigen la categoría en vez de confirmarla.** La foto que sirve
el Telegram falso es un patrón generado y el modelo responde `no_es_reporte`,
**acertando**. Una persona ante eso corrige, así que la prueba corrige: de paso
cubre el camino de corrección y la categoría deja de depender de lo que el
modelo opine de una imagen sintética.

**Cada corrida de las pruebas trabaja en su propio sitio del mapa.** Sin eso los
reportes de una corrida se agrupan con los de la anterior —que es el
comportamiento correcto— y afirmar cuántos hay en un caso se vuelve imposible.

**Los textos que lee un operador van en español correcto, con tildes.** Los
comentarios del código pueden ir sin ellas; la evidencia que se muestra en el
tablero no. Hay una prueba que lo fija.

**Una eleccion se contesta con las dos cosas: el aviso en el cuerpo y la
reescritura detras.** El cuerpo del webhook admite una sola llamada, y ninguna
de las dos sola alcanza. Solo `answerCallbackQuery`: el boton se apaga pero el
mensaje no cambia, y confirmar —el camino normal— parece no hacer nada
(«le di dos veces y no paso de ahi»; habia pasado las dos veces). Solo
`editMessageText`: el mensaje cambia pero nadie apaga el reloj del boton, que
se queda girando («se me quedo cargando»). Las dos se reportaron desde un
telefono real, una tras otra. Va en el cuerpo lo que Telegram cronometra
—apagar el reloj— y la reescritura por `BackgroundTasks`, ya fuera del handler.
El texto nuevo repite la categoria porque **reemplaza** a la propuesta: si solo
dijera «gracias», el chat perderia lo unico que se confirmo.

**Un aviso no reescribe el mensaje.** «No encuentro ese reporte» y «ya estaba
confirmado» salen como aviso emergente. Reescribir con ellos borraria del chat
la propuesta que todavia espera respuesta, cambiando un tropiezo por una
perdida.

**Con la categoria confirmada, el texto suelto ya no se pega al reporte.** Se
pegaba: un «Hola» acababa dentro de la evidencia que lee la cuadrilla, y el bot
contestaba «Anotado, gracias» a un saludo —que es justo lo que hace pensar que
no entiende nada—. Antes de confirmar el texto sigue siendo descripcion y se
guarda; despues, la conversacion de ese reporte se acabo y un texto nuevo
empieza otro.

**La propuesta llega despues de pedir la ubicacion, no antes.** Se considero
mostrarla en cuanto llega la foto, que se lee mejor. Medido: diez segundos
desde la foto hasta la propuesta —cuatro de descarga y miniatura, seis del
modelo—. Mostrarla primero deja al bot mudo esos diez segundos antes de que la
persona haya hecho nada; pidiendo la ubicacion se llenan con algo util, y la
agrupacion necesita la ubicacion de todos modos. La clasificacion ya arranca
con la foto y no espera a la ubicacion, asi que el orden no cuesta tiempo. Lo
que si cambio es el texto: ya no dice «quedo registrado» —que suena a final y
hace que la pregunta siguiente parezca de otra conversacion— sino que anuncia
que la revision viene en camino.

**El bot no manda Markdown.** El motivo de la propuesta lo escribe el modelo, y
un guion bajo suelto hace que Telegram rechace el mensaje entero con 400. Los
asteriscos se quitaron; la negrita no vale el mensaje perdido.

**Gratis quiere decir permanente, no una prueba.** Render, Railway, Supabase y
Neon se descartaron por eso: base que caduca a los 30 dias, cuenta de prueba, o
proyecto que se pausa sin trafico. Si en algun momento se prefiere pagar por
simplicidad, lo mas simple hoy es **Railway** —5 USD al mes con 5 de consumo incluido, y
cobra por uso, asi que con cuatro servicios chicos la cuenta real ronda los 5 a
10—; tiene plantilla de un clic con `postgis/postgis:17-3.5`, las mismas
versiones de aqui. Ojo con cual: la variante con pgbouncer **rompe el tablero en
vivo**, porque un pooler en modo transaccion no deja pasar `LISTEN/NOTIFY`.

**Las capturas del README las saca un guion, no una mano.** `frontend/scripts/
capturas.mjs`, contra lo que haya en la base. Unas capturas que no se pueden
rehacer envejecen con el primer cambio de diseño, y un README con capturas
viejas miente sobre lo que el proyecto es. Corre en el host y no en el
contenedor, igual que las pruebas E2E: el navegador tiene que alcanzar la API
en localhost:8000, y dentro del contenedor ese localhost es otro.
El GIF del README sale de otro guion, `frontend/scripts/gif.mjs`, que graba un
recorrido real con el invitado y lo pasa por ffmpeg. Pesa menos de 5 MB a 7
cuadros y 800 px; a 10 cuadros y 960 px eran 11, y el mapa 3D girando es lo que
mas pesa.
Y el video, `frontend/scripts/video.mjs`: MP4 de un minuto a 1920 px, con una
pregunta real al asistente. No usa la grabacion de Playwright, que deja el
texto borroso: pide los cuadros al navegador y ffmpeg los monta. El MP4 no va
al repositorio.

**El despliegue es una maquina con el compose, no un proveedor administrado.**
Sale gratis y permanente —Oracle Always Free, R2, DuckDNS, Caddy— y el unico
costo del sistema pasa a ser el modelo, USD 0,0018 por foto. Lo que se acepta a
cambio esta escrito: si la maquina cae, cae todo, y los respaldos son nuestros.

**PostGIS en el servidor no es la imagen oficial.** Esa no publica arm64 —lo
mismo que en la Mac— y la maquina gratuita es ARM. `imresamu/postgis` es el
espejo multiarquitectura del mismo proyecto. Verificado contra Docker Hub, no
de memoria.

**Las imagenes de produccion son otras, y CI las construye.** Las de desarrollo
montan el codigo, instalan pytest y ruff, y la del tablero arranca con
`next dev`, que no puede salir a internet. Las de produccion compilan una vez y
corren sin root. Como nada mas las usa, sin un trabajo de CI que las construya
se pudririan calladas y el fallo aparaceria el dia del despliegue, con prisa.
Ese trabajo tambien comprueba que `pg_dump` este en la imagen y que el worker
de MapLibre llegue a `public/`, que son las dos ausencias que no darian error.

**Un solo origen detras de Caddy.** `/health`, `/auth`, `/board`, `/public` y `/webhooks`
van a la API y el resto al tablero. Con dos origenes habria que configurar CORS
y la cookie de sesion viajaria entre sitios: dos fuentes de fallos que solo
aparecen en produccion. Tambien decide `NEXT_PUBLIC_API_URL=""` en el build,
porque esa variable se hornea en el bundle del navegador.

**La retencion y el respaldo corren dentro del despliegue**, como un servicio
mas, no en un cron del servidor. Mismo motivo que las migraciones en
`start.sh`: lo que hay que acordarse de configurar aparte es lo que un dia no
esta y falla callado. Aqui sale en `docker compose ps`. El respaldo corre
tambien al arrancar: si esta roto, se sabe al desplegar y no veinticuatro horas
despues.

**El respaldo va a R2 y no al disco de al lado.** Un respaldo en la misma
maquina protege del error humano, no del incendio, y aqui todo vive en una
maquina.

**Dos formas de entrar (fase 5):** Google para uso normal y contraseña para un
usuario de prueba público. Google dice quién es, no si puede entrar: la
autorización es una tabla de correos permitidos con su rol. La contraseña del
usuario de prueba va en variable de entorno, nunca en el código, y ese usuario
no puede borrar.

**En produccion el usuario de prueba solo mira.** Su contraseña esta en el
README, y el tablero ya no es una muestra: con permiso de despacho, cualquiera
podria cerrar un caso real y el bot le avisaria al ciudadano que se arreglo sin
que nadie fuera. `DEMO_CAN_DISPATCH` lo enciende en local y en las E2E, que
recorren el ciclo con el; por defecto va apagado. El tablero no ofrece botones
que la API va a rechazar: los permisos le llegan de `/auth/yo`.

**Si el modelo falla, la persona elige la categoria.** Sin saldo, con el tope de
gasto alcanzado o con Anthropic caido, la clasificacion queda en `failed` y el
bot manda los mismos botones de corregir. Antes el reporte quedaba atascado sin
avisar: el bot ya habia dicho «la revision viene en camino». Con eso, quedarse
sin saldo degrada el sistema en vez de pararlo.

**El bot de produccion no es el de desarrollo.** Un bot admite un solo webhook,
y `make tunnel` lo apunta a la Mac y lo borra al salir: produccion se quedaria
sorda sin ningun error. El bot anterior, `@smart_report_sv_bot`, se perdio por
un token filtrado en una prueba del repositorio publico; ver la prueba
`test_sin_secretos.py` y el paso de CI que revisa todo lo versionado.

**El trabajador y el mantenimiento esperan a que la API este sana**, no solo a
la base. La API migra antes de responder, asi que «sana» quiere decir «esquema
al dia». En el primer despliegue la retencion corrio contra tablas que no
existian y el respaldo salio con el esquema a medias.

**Un `.env` no se carga con `.` desde `sh`.** Es para compose, no para shell:
`GEOCODE_USER_AGENT` lleva parentesis sin comillas y el `.` revienta, y sin `./`
delante ni siquiera encuentra el archivo. Los guiones leen las variables que
necesitan con `sed`. Paso en `registrar-webhook.sh` y en `e2e.sh`.

**La foto del bot la dibuja un guion**, `scripts/avatar-bot.py`, con la paleta
de PLAN.md: una via con su linea pintada y un pin color cono. Por lo mismo que
las capturas: lo que no se puede rehacer envejece.

**La foto del arreglo y el cierre, solo con el caso en curso.** Antes se podia
ir de abierto a cerrado subiendo una foto, sin asignar a nadie, y quien
reporto recibia «resuelto» sin haber sabido nunca que alguien iba. Ahora el
orden es asignado → en curso → resuelto, y lo exige la API, no solo el
tablero. `/status?nuevo=closed` era una puerta lateral —cerraba sin foto, sin
`closed_at` y sin avisar— y se cerro.

**El aviso de cierre lleva la foto del arreglo.** Quien reporto es quien mejor
sabe si de verdad se arreglo, y la foto es lo que le deja comprobarlo: el mismo
principio de «un cierre sin evidencia no se puede comprobar», extendido a quien
reporto. Va la ultima, reducida a 1280 px —el original pesa hasta 20 MB, y
mandarlo es gastarle datos moviles ajenos—, con el texto de siempre de pie. La
foto acompaña al aviso y nunca es la razon de que no llegue: si no se puede
preparar o Telegram la rechaza, sale como texto; un corte de red se reintenta
**con** foto. Lo que se acepta: una vez enviada queda en el chat de quien
reporto, y la retencion de la evidencia ya no la alcanza ahi.

**El contador de avisos cuenta personas, no mensajes.** Quien reporto una vez
recibe asignado y en curso: dos filas, una persona. El panel decia «Se avisó a
2 personas». Cada persona cuenta una vez, en su peor estado.

**Las cuadrillas van por especialidad**, una por categoria. Su nombre le llega
a quien reporto («asignado a Cuadrilla de bacheo»), y una letra no le dice a
nadie quien va. Las de ejemplo quedan de baja y no se borran: los casos que se
les asignaron las siguen nombrando.

**El asistente del tablero solo mira, y por dos lados.** Sus herramientas son
consultas escritas en codigo —el modelo elige cual y con que filtros, nunca
escribe SQL— y corren en una transaccion `READ ONLY`: si alguien le agrega una
herramienta que escribe, Postgres la rechaza. Una prueba ademas falla si
`asistente.py` importa el despacho o hace escrituras. Es la regla de siempre
—el modelo propone, el codigo decide— aplicada a preguntar.

**El prompt del asistente define los terminos del sistema.** Sin eso el modelo
los rellena: llamo «reportes» a los casos (inflando los numeros, que es lo que
el sistema evita) e invento que «dudoso» era «sin ubicacion clara». Un termino
nuevo en el tablero va tambien al prompt.

**El panel del asistente solo enlaza casos.** El texto del modelo puede venir
influido por lo que escribio quien reporto; un enlace arbitrario ahi seria una
puerta. Solo se convierte en enlace lo que apunta a `/?caso=<uuid>`.

**Tope diario de IA por persona**, chat y comparacion juntos: 10 el invitado
—que es una cuenta compartida por todo el publico— y 40 cada operador. Medido:
USD 0,006 por pregunta y 0,003 por comparacion, asi que el acceso publico no
pasa de unos USD 0,07 al dia.

**Comparar las fotos de un dudoso da una sugerencia, no una decision.**
Parecidos, diferencias y «mismo problema / distintos / no se puede saber». Las
acciones de juntar y separar siguen siendo de la persona.

**La entrada no muestra datos del sistema.** Tuvo cifras en vivo y se quitaron:
es una puerta que se cruza a diario, y lo que se publica sin sesion lo puede
pedir cualquiera. `/public/config` dice una sola cosa —si el invitado
despacha— para que el texto de la entrada no mienta.

**El movimiento del tablero tiene que significar algo.** Se mira ocho horas:
se mueve lo que cambia —un evento que llega, un caso nuevo, un numero que sube—
y se queda quieto lo que se lee. Lo unico en bucle es decorado de fondo (la
aurora del resumen, la orbita del mapa cuando nadie lo toca) o una señal que
importa (el pulso, solo en lo urgente: si latiera todo, no diria nada). Todo
respeta «movimiento reducido» y la orbita se detiene al primer contacto.

**El 3D va en el mapa, no en las graficas.** Una barra en perspectiva deforma la
cantidad que muestra; una columna sobre la ciudad dice donde. Y sin deck.gl
(unos 300 KB) ni H3 (WebAssembly): los hexagonos son cien lineas propias
dibujadas con el `fill-extrusion` del mismo MapLibre. El 3D encuadra el grupo
mas denso y no todos los casos: encuadrarlos todos, con algunos a kilometros,
alejaba la camara hasta que nada se veia.

**El feed de actividad se arma de lo que ya existe**, sin tabla de eventos: cinco
consultas sobre reportes, casos y avisos. Una tabla de eventos seria una
segunda verdad que mantener al dia; esta no se puede desincronizar. Y no
muestra nada de quien reporto: ni su usuario ni lo que escribio.

**Un enlace con `?caso=` abre en el caso**, no en el resumen. El caso va en la
URL para poder compartirlo, y abrirlo en el resumen obligaba a buscarlo otra
vez.

**Quien entra lo gestiona un administrador desde el tablero**, no el seeder. La
autorizacion sigue siendo la tabla de correos con su rol; ahora se edita con
`GESTIONAR_USUARIOS`. Nadie se quita a si mismo el rol ni el acceso, y siempre
queda al menos un admin activo, contado con las filas bloqueadas: dos admins
desactivandose a la vez podian dejar cero. Desactivar corta en la siguiente
peticion, porque la sesion mira `is_active` cada vez.

**La foto de perfil: la propia, si no la de Google, si no las iniciales.** La
propia se recorta a 256 px y vive en R2 bajo `avatares/`. El invitado no
cambia ni foto ni nombre: es una cuenta de todo el publico, y seria grafiti.

**El asistente lo abre un robot, el unico control con nombre «Asistente».** Es
un dibujo propio en SVG con la paleta y un casco de obra, no un personaje
prestado. Se arrastra y recuerda donde lo dejaste; un movimiento de mas de 5 px
es arrastre y no abre el panel. El arrastre es propio, con Pointer Events, y no
el `drag` de Motion: con `dragConstraints` dados por un elemento, Motion vuelve
a medir y reubica lo arrastrado en cada cambio de tamaño de la ventana, y en el
celular la barra del navegador, que aparece y se oculta al desplazarse, lo hacia
saltar al medio o hasta arriba. Tras un cambio de tamaño se reacomoda una sola
vez, cuando la ventana se queda quieta. Su globo da el numero real de urgentes
sacado de la cache de la cola, sin pedir nada al servidor. Quieto con «reducir
movimiento».

**Librerias de interfaz: del ecosistema de shadcn, no MUI ni Mantine.** MUI y
Mantine traen su propio sistema de temas y de estilos; junto a Tailwind y
shadcn serian dos modos oscuros, estilos que se pisan, unos 300 KB mas y un
tablero con dos caras. Magic UI y similares se copian al proyecto, heredan la
paleta y solo usan `motion`, que ya estaba.

**La cola pagina por cursor, no por desplazamiento.** Ordena por gravedad,
cantidad de reportes, antiguedad e `id`, y cambia en vivo: con un desplazamiento,
un caso que entra arriba hace que la pagina siguiente repita o se salte filas.
El cursor es la ultima fila de la pagina, y como el orden usa un conteo va en
`HAVING`. Antes mostraba 50 y un caso nuevo y leve no se veia nunca.

**No hay cambio de estado a mano.** `/status` cambiaba el estado sin cuadrilla,
sin fechas y sin avisar a nadie; cada estado tiene su accion (`/assign`,
`/start`, `/close`, `/reopen`) y es la unica forma de llegar a el.

**Elegir no es corregir.** Si el modelo fallo y la persona eligio la categoria,
la clasificacion queda `chosen`, no `corrected`: el tablero decia que la persona
habia corregido una propuesta que nunca existio. La exactitud las excluye por
estado.

**El tope diario de IA se cuenta en hora de El Salvador.** Con el dia en UTC se
reiniciaba a las 6 de la tarde. Las ventanas por minuto siguen en UTC: ahi el
dia no importa.

**Los avisos con direccion dicen de donde sale.** La ODbL pide atribucion en lo
derivado de OpenStreetMap: «Dirección: © colaboradores de OpenStreetMap», en
una linea propia al final. Despues de la URL hay un salto de linea, no un punto,
asi que la regla del enlace sigue cumplida.

**El bot habla de vos y con tildes**, como el resto: «después», «ubicación»,
«Usá». Hay una prueba con la lista de faltas que ya se corrigieron.

**La entrada se entiende en dos segundos.** Tuvo un titular que sonaba bien y no
decia que era esto («Lo que ves en la calle, atendido»), una palabra que rotaba
y una cinta de seis pasos: se movia mucho y explicaba poco. Ahora dice que es,
como funciona en una frase y tres pasos quietos.

**La presentacion es otra pagina, no la entrada.** `/bienvenida` explica el
proyecto a quien llega de fuera —como funciona, capturas de produccion, lo
medido— y `/entrar` sigue siendo la puerta corta de quien despacha. Sin sesion,
`/` manda a la bienvenida la primera vez y a entrar si ese navegador ya entro
alguna vez (`smart-report:ya-entro`): a un operador con la sesion vencida no hay
que presentarle el sistema cada mañana. Tres reglas: sin datos en vivo, por lo
mismo que la entrada; lo que no esta medido dice «pendiente»; y nada aparece al
desplazarse, porque una seccion que espera al scroll sale vacia en una captura
o en la vista previa de un enlace. Las capturas son las de `capturas.mjs`
pasadas a WebP en `public/bienvenida/`, las del telefono incluidas
(`SOLO=movil,movil-pestanas`); si se rehacen, se rehacen tambien ahi.

**La conversacion con el bot se dibuja, no se captura.** Las capturas de
Telegram del README salieron sin tildes, con el bot anterior y con la
direccion de quien probo: envejecen con cada cambio de un texto y rehacerlas
pide un telefono y un reporte real. `python -m app.conversacion_bot` arma la
conversacion llamando a las mismas funciones del bot y la deja en
`conversacion-bot.json`, que la bienvenida dibuja; una prueba falla en CI si el
JSON no coincide con lo que el codigo dice hoy. Las fotos son las del primer
reporte real; la hora, la direccion y el punto son de ejemplo, y la pagina lo
dice.

---

## Convenciones

**Idioma.** Identificadores, cadenas y mensajes de commit en **inglés**.
Comentarios y docstrings en **español**, y cortos. `PLAN.md` nombra algunas
cosas en español (`CanalEntrada`); en código van en inglés (`InboundChannel`).

**Commits.** Conventional Commits. Un commit por cambio con sentido propio.

**Comentarios.** Explican por qué, no qué. Si el comentario repite el código,
sobra. Los que valen son los que dicen qué pasa si alguien cambia esa línea.

**Cada bug encontrado se lleva su prueba.** No un test genérico del módulo: uno
que falle con el código viejo y pase con el nuevo.

**El comprobador no usa el código que comprueba.** El verificador de agrupación
no llama a la misma lógica que agrupa; medir con la lógica que decide mide
consistencia consigo misma, no acierto.

---

## Entorno local

Estas tres son particularidades de la máquina de desarrollo (Apple Silicon),
no del proyecto:

- **`platform: linux/amd64` en el servicio `db`.** La imagen oficial de PostGIS
  no publica arm64; Docker Desktop la corre emulada. Esto vuelve a aparecer en
  el despliegue: la arquitectura del proveedor decide.
- **El frontend entra por `localhost:3100`**, no 3000, porque el 3000 está
  ocupado por otro proyecto en esta máquina.
- **Postgres entra por `localhost:5433`**, no 5432, por lo mismo. Dentro de
  compose los servicios siguen hablándole a `db:5432`; esto solo afecta a un
  `psql` desde el host.
- **`S3_PUBLIC_ENDPOINT_URL` apunta a `localhost:9000`.** Las URLs firmadas
  las abre el navegador, que corre en el host y no resuelve `minio`. No se
  arregla cambiando el texto tras firmar: la firma v4 lleva el host dentro.
  Al desplegar contra R2 los dos valores coinciden.
- **`CORS_ORIGINS` apunta a 3100** por lo mismo.

## Comandos

| | |
|---|---|
| `make up` | levanta base, API y frontend |
| `make health` | `/health` formateado |
| `make test` | pytest contra la base levantada |
| `make lint` | ruff, ESLint y `tsc --noEmit` |
| `make migrate` | `alembic upgrade head` |
| `make seed` | datos de siembra, idempotentes |
| `make tunnel` | túnel HTTPS y registro del webhook en Telegram |
| `make webhook` | qué dice Telegram del webhook ahora mismo |
| `make reports` | últimos reportes con coordenadas y fotos |
| `make photos` | estado de la cola de fotos |
| `make bench` | costo por foto, medido sobre las reales |
| `make retention` | aplica la política de retención |
| `make accuracy` | exactitud de clasificación, con las confirmaciones |
| `make grouping` | casos y evidencia de cada unión |
| `make grouping-eval f=…` | las dos tasas, por separado |
| `make e2e` | los catorce recorridos contra el sistema levantado |
| `make e2e-up` | solo levanta el sistema con el Telegram falso |
| `make revision m="…"` | nueva migración autogenerada |
| `make nuke` | baja todo y borra los datos |

El código está montado en el contenedor: para cambios en Python basta
`docker compose restart api`, sin rebuild.

---

## Métricas

Van al README con el número medido, nunca con una promesa.

| Qué | Valor | Fase |
|---|---|---|
| Exactitud de clasificación | — | 3 |
| Agrupaciones incorrectas (falsos positivos) | — | 4 |
| Agrupaciones perdidas (falsos negativos) | — | 4 |
| Costo por reporte | USD 0,0015 (n=1) | 8 |

**La métrica de agrupación tiene una asimetría que hay que respetar.** Separar
dos reportes que eran el mismo caso genera trabajo duplicado, que es molesto.
Juntar dos problemas distintos esconde uno, que es grave. El umbral se calibra
contra el segundo error, no contra el promedio de los dos.

---

## Deuda conocida

- **El barrido de `rate_limit_buckets` es probabilístico**, una de cada cien
  peticiones. Si el tráfico cae a cero justo después de un pico, las filas de
  ese pico se quedan hasta la siguiente petición. Son bytes, pero está escrito
  para que nadie lo descubra como sorpresa.
- **La ventana de límite es fija, no deslizante.** En el borde de la ventana se
  pueden meter hasta dos veces el límite. Se eligió así porque es un solo
  UPSERT y cabe en el presupuesto del webhook; si hiciera falta afinarlo, el
  cambio es local a `rate_limit.py`.
- **`report_photos.kind` ya admite `evidence`** pero nadie lo escribe hasta la
  fase 6.
- **Los umbrales de agrupación son razonados, no medidos.** 30 y 80 metros,
  elegidos por la precisión típica del GPS de un teléfono. PLAN.md pide
  calibrarlos contra doscientos reportes agrupados a mano.
- **Un reporte dudoso no se revisa desde ningún lado todavía.** Queda
  marcado con su motivo esperando el tablero de la fase 5.
- **El costo por foto tiene una sola muestra real.** `make bench` lo recalcula
  con lo que haya en la base; conviene repetirlo cuando entren reportes.
- **La direccion depende de un servicio publico gratuito.** Nominatim pide un
  maximo de una consulta por segundo y no da garantia de servicio. Con volumen
  real hay que pasar a una instancia propia o a un proveedor de pago; el cambio
  es `GEOCODE_BASE_URL`, porque la respuesta es la misma. Hasta entonces, si el
  servicio se cae, los reportes se quedan sin direccion y el aviso lleva solo
  el enlace, que es el comportamiento correcto.
- **Un `asyncio.run` por foto en el trabajador.** Monta un bucle de eventos
  por descarga. Es invisible al lado de la red, pero si algún día se procesan
  miles por minuto, ahí está.
- **El puerto 3100 y el `CORS_ORIGINS` están fijos en el compose.** Quien clone
  el repo con el 3000 libre va a entrar por un puerto que el README no explica.
- **`EXTRACTION_MODEL` se quitó de `.env.example`** al reescribirlo en la
  fase 1. No lo leía nadie. Cuando la fase 3 elija modelo, vuelve con su
  lector, no antes.
- **Oracle puede recuperar la maquina si la ve ociosa**: 7 dias con CPU, red y
  memoria bajo el 20 %, y este sistema entra en el criterio. Pasar la cuenta a
  Pay As You Go probablemente lo evita, sin garantia escrita. Si pasa, se
  rehace con `deploy/preparar-servidor.sh` y el ultimo respaldo.
- **Los filtros corporativos bloquean DuckDNS** por categoria (*Dynamic DNS*):
  desde una red asi el tablero no abre. Para quien despache detras de uno, hace
  falta un dominio propio.
- **Una falla de pytest sin identificar.** El 20 de noviembre una corrida dio
  1 fallo entre 250 y no se alcanzo a ver cual; trece corridas seguidas despues
  salieron limpias. Si vuelve, correr con `-rf` para tener el nombre antes de
  repetir.

## Lo que todavía no se sabe

Anotado para no fingir que está resuelto.

**Cuánto cuesta clasificar una foto.** Define si el sistema es viable con
volumen real. Se sabrá en la fase 3.

**Si la semejanza visual sirve para distinguir dos huecos.** Dos baches se
parecen entre sí más que dos caras. Puede que la distancia pese mucho más que
la imagen, y en ese caso la fase 4 cambia de forma.

**Qué hace la gente que no debería.** Fotos que no son reportes, reportes
falsos, insultos. Un bot público recibe eso desde el primer día y no hay plan.

**Si Telegram alcanza.** En El Salvador la gente usa WhatsApp. El adaptador
existe para que la respuesta a esto sea trabajo y no un rediseño.

---

## Cómo trabajar

Paso a paso, confirmando antes de pasar al siguiente. Ninguna fase se cierra
sin correr su verificación: una fase sin verificación es una fase que alguien
cree que terminó.

Antes de elegir versiones de paquetes, consultarlas contra npm y PyPI. `PLAN.md`
avisa de que ese archivo envejece.
