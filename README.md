# ESG 4000
Panel de sostenibilidad en español para equipos de trabajo. Empresas y contratos, indicadores con metas, registro de actividades GEI, diagnóstico, informe imprimible y exportación CSV y JSON.

## Despliegue privado
1. Usar Dockerfile o ejecutar con Bun y Python 3. Configurar ESG_HASH con el hash Argon2id de una contraseña propia, generado con Bun.password.hash. No registrar contraseñas en el repositorio.
2. En Railway montar un volumen en /data, usar una sola réplica y HTTPS. En local ejecutar python build.py y bun server.ts. El puerto predeterminado es 3000. Healthcheck en /health.
3. La matriz del propietario se excluye del repositorio. El módulo espera dist/banco.js con const bank = [[codigo,componente,pregunta,escala,sector,nombreComponente]] antes de compilar, o la variable privada ESG_BANK_GZIP con el mismo archivo comprimido en gzip y codificado en base64. Sin ella el cuestionario queda vacío.
4. La base SQLite contiene el estado de un espacio de trabajo con control de revisión. Respaldar con la exportación JSON y copias del volumen. La rotación de contraseña en Mi cuenta invalida las sesiones existentes.
5. Los datos iniciales son ficticios. Para empezar sin mediciones, abrir Empresas y contratos > Nueva empresa. Los factores deben revisarse antes de su uso. Los informes son de gestión interna.
6. El HTML portátil generado en la carpeta superior guarda en el navegador sin autenticación. Mantener privado cualquier archivo con la matriz original.

Iconos Lucide incluidos con licencia en dist/Lucide-LICENSE.txt.

## Método piloto 0.1
El motor de dist/method.js calcula un índice provisional por perfil. Cada dimensión pesa un tercio. La categoría interna requiere completar la revisión y resolver todos los controles críticos. Los identificadores históricos de respuestas se mantienen. Los cortes y acciones se almacenan dentro del espacio de trabajo existente.

Ejecutar node tests/engine.cjs para probar umbrales y bloqueos. El test usa una muestra sintética si no se ha instalado la matriz privada. El banco completo activa también las pruebas de perfiles y conteos.

## Inicio y descargas
Los perfiles Consulta, Colaborador y Supervisor ven el tiempo de una localidad elegida y noticias ambientales. La localidad se recuerda en el navegador. El buscador permite elegir entre 346 comunas de 16 regiones. El pronóstico de MET Norway corresponde a un punto representativo por comuna. El catálogo utiliza las coordenadas existentes y datos geográficos de [Comunas de Chile](https://github.com/altazor-1967/Comunas-de-Chile), recopilados a partir del [anexo de comunas](https://es.wikipedia.org/wiki/Anexo:Comunas_de_Chile), con ajustes en nombres y regiones.

Sostenibilidad al día alterna noticias chilenas e internacionales. Muestra seis tarjetas y permite ampliar hasta doce según disponibilidad. Consulta los canales del Ministerio del Medio Ambiente, Mongabay Latam, EFEverde y Noticias ONU. Si fallan los canales, ofrece lecturas de referencia identificadas como tales. En Resultados se puede elegir el año y descargar un PDF limitado a los contratos autorizados. Administración conserva el informe completo y el ejecutivo.

## Portal y panel ejecutivo
El administrador entra como **admin** con su contraseña habitual. Selecciona primero la empresa. En **Usuarios → Crear usuario** asigna un perfil, una clave de 12 a 180 caracteres y un vencimiento. **Usuarios → Permisos** permite actualizar una cuenta existente y cierra sus sesiones. Comparte el acceso por un canal privado.

- **Consulta** permite leer los resultados del ámbito asignado e imprimir el resumen. Las cuentas anteriores mantienen este perfil.
- **Colaborador** puede guardar borradores y enviar datos desde las tareas de **Mi trabajo** al iniciar sesión. Para restringir el acceso, desmarca la opción de toda la empresa y marca los contratos autorizados. Para delegar una acción, edítala en Plan de mejora y selecciona la cuenta que registrará avances.
- **Supervisor** entra directamente a la bandeja de revisión y trabaja en toda la empresa asignada. Puede revisar las entregas de otros usuarios y proponer indicadores y metas. Otro supervisor o el administrador debe validar sus propias entregas.
- **Administrador** revisa desde Inicio → Revisar entregas. Los cambios que realiza directamente en el panel administrativo se aplican de inmediato.

Las cargas del equipo solo afectan los resultados al aprobarse. Quien rechaza debe escribir un motivo. El autor puede corregir y reenviar una nueva entrega conservando el rechazo original. Los adjuntos admitidos son PDF, JPG y PNG de hasta 2 MB. El avance al 100 % queda en revisión para validar el cierre del plan.

La copia JSON del panel incluye los registros aprobados. Para conservar además cuentas, permisos, historial, borradores, adjuntos y decisiones, respalda la base SQLite completa del volumen. La revocación impide el acceso futuro y las copias ya descargadas permanecen en poder de sus destinatarios.

Prueba los permisos y la aprobación con `node tests/team.cjs` en Node 24 usando SQLite en memoria.

La pantalla Registros admite una plantilla CSV de hasta 1.000 registros. Usa UTF-8, delimitador punto y coma y fecha AAAA-MM-DD. El importador rechaza el lote si detecta errores o duplicados.
La versión HTML autónoma es monousuario. Las cuentas y el portal funcionan solo en el servidor.

## Navegación
En Inicio se muestran las tareas frecuentes y el acceso al Panel ejecutivo. Ayuda explica cada sección y permite abrirla directamente.

En Empresas y contratos, Eliminar mueve los datos a la Papelera. El contrato sale de los informes junto con sus registros. Eliminar una empresa suspende el acceso de sus usuarios y cierra sus sesiones. Al recuperarla, las cuentas vigentes vuelven a poder iniciar sesión. La papelera se incluye en el respaldo JSON.

## Registros y evaluación por contrato
En Registros, la selección múltiple se limita al período, contrato y búsqueda visibles. La papelera de registros recupera lotes por contrato. Para recuperar mediciones de un contrato eliminado, restaurar primero el contrato.

En Evaluación ESG, la empresa conserva las respuestas previas. Cada contrato mantiene por separado su sector, respuestas, referencias, acciones y cortes. El período afecta a las mediciones. Los cortes conservan el histórico del cuestionario. Eliminar evaluación permite restaurar el conjunto desde Evaluaciones eliminadas. Quitar una respuesta individual también elimina su referencia de respaldo. Eliminar un corte es definitivo.

## Resultados y mejora continua
La madurez se muestra junto a la cobertura de cada dimensión. Los cortes comparables usan el mismo perfil y edición. Las referencias descriptivas de 3 y 4,5 puntos orientan la revisión y se distinguen de la clasificación final. Una medición sin meta no se clasifica como buena o mala.

La propuesta prioriza hasta seis hallazgos del perfil activo y tres indicadores fuera de meta del período. Los plazos y responsables son orientativos. Una acción solo se incorpora al aceptar la selección o al guardarla manualmente. Cada plan agrupa acciones por nombre dentro de la empresa o contrato. El avance previsto supone trabajo uniforme en días corridos. La media de avance usa igual peso por acción.

Informes permite descargar el resumen PDF o el informe completo con criterios del perfil, anexo de los demás sectores, referencias, cronograma e historial. El PDF se genera en el navegador, con texto en alfabeto latino y sin adjuntos. Revisar la confidencialidad de las referencias antes de compartirlo.

Ejecutar node tests/progress.cjs para probar la generación de vistas, los planes y el PDF con datos ficticios.

## Huella de carbono
En Datos y metas → Huella de carbono, Registrar actividad propone el alcance al seleccionar la categoría. El primer registro permite guardar unidad, factor en kg CO₂e por unidad y fuente. No se asignan factores reales por defecto. Las ediciones del catálogo no recalculan registros anteriores.

Configurar administra categorías y subcategorías de la empresa, y permite desactivar alcances para altas manuales e importación CSV. Los registros históricos siempre forman parte del total. Las metas e intensidades se guardan por empresa o contrato y por período. Comparar muestra valores absolutos, sin normalizar la cobertura de los registros de cada organización.

Ejecutar node tests/carbon.cjs para verificar cálculos y conservación de los datos históricos.
