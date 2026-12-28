'use strict'
// Identidades declaradas por quien trabaja en la sesión de administración.
const operators=new Map()
const personLabels=['Nombre completo','Cargo','Unidad','Departamento']
const creditHeaders=['Autor','Carga','Última edición'].flatMap(k=>personLabels.map(l=>k+' · '+l)).concat('Fecha de carga','Último cambio','Origen')
function personFields(prefix,who=[]){
 return personLabels.map((l,i)=>field(l,prefix+i,who[i]||'')).join('')
}
function takePerson(d,prefix){
 return personLabels.map((_,i)=>{const k=prefix+i,v=d[k];delete d[k];return v})
}
function profileCard(){
 const p=operators.get(a?.id)
 return !a?'':`<section class="panel"><h2>Identificación para las cargas</h2><p>${p?esc(p.join(' · ')):'Completa tus datos aquí o al guardar tu primer registro.'}</p><p>Perfil declarado para ${esc(a.name)} en esta sesión. Cámbialo si otra persona realiza la carga.</p>${btn(p?'Cambiar perfil':'Identificarme','changeOperator()','users')}</section>`
}
function changeOperator(){
 form('Mi identificación',personFields('op',operators.get(a.id)),d=>{
 operators.set(a.id,takePerson(d,'op'));$('modal').close();render()
 })
}
function creditedForm(previous,title,body,submit){
 const who=operators.get(a.id),isCSV=title.includes('CSV')
 const capture=`<div class="wide auditForm"><details ${who?'':'open'}><summary>${previous?'Edita':'Carga'} · ${who?esc(who[0])+' · Cambiar':'Completa tu identificación'}</summary><p>Datos declarados para esta empresa. Se reutilizan en la sesión actual.</p><div class="formgrid">${personFields('op',who)}</div></details>
 ${previous?'':`<label class="ccToggle"><input type="checkbox" onchange="this.parentNode.nextElementSibling.disabled=!this.checked;this.parentNode.nextElementSibling.hidden=!this.checked">El dato fue creado por otra persona</label><fieldset disabled hidden><legend>Autor original</legend><div class="formgrid">${personFields('creator')}</div></fieldset>`}</div>`
 form(title,body+capture,d=>{
 const person=takePerson(d,'op'),creator=d.creator0?takePerson(d,'creator'):person
 if(person.some(v=>!v)||creator.some(v=>!v))return 'Indica nombre, cargo, unidad y departamento.'
 const date=new Date().toISOString()
 d.audit=previous?{...previous.audit,edits:[...(previous.audit?.edits||[]),{person,date}]}:{creator,person,date,origin:isCSV?'CSV':'Manual'}
 const result=submit(d)
 if(typeof result!=='string')operators.set(a.id,person)
 return result
 })
}
function creditExport(row){
 const t=row.audit,last=t?.edits?.at(-1)
 return [t?.creator,t?.person,last?.person].flatMap(p=>personLabels.map((_,i)=>p?.[i]||'')).concat(t?.date||'',last?.date||'',t?.origin||'')
}
function creditView(row){
 const t=row.audit
 if(!t)return '<small class="noCredit">Sin autor registrado</small>'
 const stamp=s=>new Date(s).toLocaleString('es-CL',{timeZone:'America/Santiago'})
 const reviewed=z=>z.reviewer?'<small>Cuenta · '+esc(z.login)+' · Aprobó '+esc(z.reviewer.login)+' · '+esc(stamp(z.approved))+'</small>':''
 const block=(label,p,date)=>`<p><b>${label}</b> · ${p?esc(p.join(' · ')):'Sin identificar'}${date?'<br>'+esc(stamp(date)):''}</p>`
 return `<details class="credits"><summary>${esc(t.creator?.[0]||'Sin autor registrado')}${t.person&&t.person[0]!==t.creator?.[0]?' · Carga: '+esc(t.person[0]):''}</summary>${block('Creación',t.creator)}${block('Carga '+esc(t.origin),t.person,t.date)}${reviewed(t)}${(t.edits||[]).map(x=>block(x.kind||'Edición',x.person,x.date)+reviewed(x)).join('')}<small>${t.login?'Cuenta identificada':'Identidad declarada'} · Hora de Chile</small></details>`
}


// Orientación práctica del piloto. El cuestionario original se conserva aparte.
const guides=`Distribución de las tareas ambientales entre áreas y personas|Definir quién ejecuta, quién aprueba y cómo se difunden las instrucciones en cada turno|organigrama y registro de comunicación
Compromisos ambientales de quienes suministran bienes y servicios|Incluir criterios ambientales en la selección y verificar una muestra de contratos|ficha de evaluación de proveedores
Manejo de residuos y sustancias desde su recepción hasta su destino|Inventariar materiales, identificar faltantes de control y asignar responsables de su trazabilidad|inventario y comprobantes de retiro
Preparación ante incidentes que pueden afectar al entorno|Revisar el plan con los responsables de respuesta y documentar las mejoras del último simulacro|plan de emergencia y acta de simulacro
Controles para que los procesos cumplan sus objetivos ambientales|Mapear el proceso, asignar controles a cada etapa y revisar desviaciones con el equipo|procedimiento y registro de inspección
Una política ambiental es la declaración de compromisos de la dirección para prevenir impactos y mejorar su desempeño ambiental|Redactar los compromisos según los impactos de la operación y convertirlos en objetivos medibles|política aprobada y matriz de objetivos
Compromiso de la dirección con la seguridad y salud en el trabajo (SST)|Acordar responsabilidades de prevención con trabajadores y dirección y comunicar la política|política SST y actas de participación
Detección de peligros y valoración de riesgos por tarea|Revisar las tareas con el equipo de prevención y actualizar los riesgos y sus controles|matriz de riesgos vigente
Aplicación efectiva de medidas para controlar riesgos laborales|Contrastar cada riesgo prioritario con su control y corregir las diferencias con prevención|lista de verificación de controles
Formación y participación de las personas en prevención|Identificar competencias faltantes y organizar una capacitación con evaluación de aprendizaje|asistencia y evaluación práctica
Capacidad de coordinar una respuesta ante emergencias laborales|Asignar roles y revisar las lecciones de un simulacro con el equipo competente|plan actualizado y evaluación del simulacro
Revisión de resultados de seguridad y salud laboral|Analizar incidentes y corregir las causas recurrentes con responsables y fechas|informe de desempeño SST
Relación entre propósito, estrategia y prioridades de la organización|Traducir el propósito en objetivos con metas y responsables|plan estratégico aprobado
Distribución de facultades para dirigir, decidir y supervisar|Formalizar qué decisiones toma cada órgano y cómo se informa su cumplimiento|actas y matriz de atribuciones
Prevención de desviaciones mediante controles internos|Relacionar cada riesgo relevante con un control, su frecuencia y el responsable de probarlo|matriz de riesgos y pruebas de control
Conducta ética y manejo de conflictos de interés|Definir cuándo declarar un conflicto y cómo reasignar la decisión|código de ética y registro anonimizado
Información que permite explicar decisiones y rendir cuentas|Fijar quién comunica los resultados y abrir un mecanismo de consultas|informe de gestión y respuestas
Revisión periódica del avance estratégico|Comparar objetivos con resultados y asignar correcciones a las desviaciones|acta de revisión de metas
Integración del impacto social en las decisiones de la dirección|Incorporar objetivos sociales al plan de gestión y asignar recursos|plan de responsabilidad social
Identificación de cómo afecta la operación a las personas|Consultar a los grupos afectados y priorizar medidas por gravedad|mapa de impactos y compromisos
Respeto por la dignidad y las condiciones de trabajo|Revisar prácticas laborales y acordar medidas de reparación con el área competente|revisión laboral sin datos sensibles
Integridad y trato justo en las relaciones comerciales|Aplicar criterios de selección comparables y documentar excepciones|pauta de contratación
Atención de reclamos y necesidades de los clientes|Registrar solicitudes, fijar plazos de respuesta y verificar la solución|registro anonimizado de reclamos
Participación de comunidades afectadas por la operación|Convocar a representantes y asignar seguimiento a cada compromiso|acta de diálogo y seguimiento
Evaluación ética y social de proveedores y contratistas|Priorizar proveedores por riesgo y acordar correcciones verificables|evaluación social de proveedores
Comunicación de avances y obstáculos en compromisos sociales|Contrastar lo publicado con las fuentes y documentar ajustes|reporte social y datos de evidencia
Compromiso de la dirección para prevenir pagos indebidos|Aprobar reglas sobre regalos y pagos y comunicarlas a terceros|política antisoborno vigente
Detección de situaciones expuestas a soborno|Identificar decisiones sensibles y revisar vulnerabilidades por proceso|mapa de riesgos de soborno
Controles antes de contratar, autorizar o realizar pagos|Separar funciones de solicitud y aprobación y revisar antecedentes de terceros|expediente de revisión y autorizaciones
Revisión independiente del sistema de integridad|Asignar revisiones sin conflictos de interés y dar seguimiento a hallazgos|informe de auditoría anonimizado
Capacidad de reconocer y comunicar conductas indebidas|Capacitar con situaciones del área y verificar que se conoce el canal de consulta|evaluación de aprendizaje
Canales de denuncia confidenciales y protección frente a represalias|Definir accesos restringidos y probar el recorrido con una denuncia ficticia|constancia de prueba sin datos personales
Actualización de medidas de integridad según resultados|Revisar incidentes y actualizar controles que no previnieron la desviación|registro de cambios y verificación
Compromiso directivo con la igualdad de género|Asignar recursos y responsables a objetivos de igualdad|política y programa de igualdad
Evaluación de brechas de género y efectos de las medidas|Comparar indicadores agregados por período y priorizar brechas|tablero de igualdad con datos agregados
Compatibilidad del trabajo con las responsabilidades personales y familiares|Consultar necesidades y revisar el acceso efectivo a medidas de conciliación|procedimiento y estadísticas de uso
Aprendizaje y prácticas cotidianas para un trato equitativo|Revisar situaciones de sesgo con los equipos y evaluar el aprendizaje|plan de formación y evaluación
Prevención del acoso y tratamiento confidencial de denuncias|Difundir el protocolo de atención y verificar los canales con casos ficticios|protocolo y constancia de difusión
Igualdad en selección, remuneración y desarrollo laboral|Aplicar pautas objetivas y revisar una muestra anonimizada de decisiones|rúbricas de selección y resultados agregados
Planificación de medidas para reducir desigualdades de género|Cuantificar brechas y asignar metas, responsables y plazos|diagnóstico y plan de igualdad
Conversión de consumos y actividades en emisiones de gases de efecto invernadero|Verificar unidades y factores y recalcular una muestra de consumos|facturas y ficha de cálculo
Límites del inventario de emisiones y fuentes incluidas|Listar instalaciones, período y actividades y justificar toda exclusión|inventario con límites documentados
Trazabilidad y revisión de los datos de carbono|Conciliar actividades con sus fuentes y solicitar una revisión independiente del cálculo|registro de verificación
Tratamiento separado de las emisiones residuales y sus compensaciones|Conciliar los créditos retirados con el período y revisar posibles duplicidades|constancias de retiro y conciliación
Medidas para disminuir emisiones frente a una línea base|Priorizar la fuente principal y ensayar una medida con consumo antes y después|línea base y seguimiento de reducción
Comparación de emisiones entre períodos equivalentes|Homologar cobertura y unidades y explicar variaciones por actividad y factor|informe comparativo de emisiones`.split('\n').map(s=>s.split('|'))
const topicGuide=c=>guides[Number(c.slice(1))-1]||['Práctica de gestión','Definir un responsable y revisar la práctica','registro fechado']
const specials={
 P001:['Comprueba si la dirección aprobó un documento que exprese sus compromisos ambientales y que cubra la operación evaluada. Una lista de buenas intenciones no basta para acreditar su aprobación.','Reunir a operaciones y dirección, identificar los impactos principales y redactar compromisos de prevención, cumplimiento y mejora','política fechada, aprobada y con alcance definido'],
 P002:['Revisa si los compromisos ambientales están alineados con las obligaciones aplicables al alcance evaluado.','Solicitar al área competente que contraste cada compromiso con la matriz de requisitos y documente las diferencias','matriz de revisión con fecha y responsable'],
 P003:['Comprueba que los trabajadores puedan encontrar y consultar la versión vigente.','Publicar la política en un lugar accesible y comprobar con personas de distintos turnos que saben encontrarla','registro de publicación y prueba de acceso'],
 P004:['Evalúa cómo se comunica la política y cómo se verifica su comprensión.','Preparar una inducción breve por turno y verificar la comprensión mediante preguntas prácticas','asistencia y resultados de la inducción'],
 P005:['Verifica que alguien tenga autoridad, tiempo y funciones definidas para aplicar la política.','Designar un encargado y comunicar sus atribuciones y reemplazo a las áreas involucradas','designación formal y descripción de funciones'],
 P006:['Busca objetivos ambientales escritos con un indicador y un plazo que permitan comprobar el avance.','Definir para cada impacto una variable, su valor inicial, una meta y la fecha de revisión','ficha de objetivos con indicador y plazo'],
 P013:['Comprueba que el almacenamiento real coincida con los procedimientos aprobados para cada sustancia.','Pedir al encargado ambiental que compare el inventario y las condiciones observadas con el procedimiento y gestione las desviaciones','acta de inspección y cierre de observaciones'],
 P035:['Comprueba que los controles de los riesgos identificados se apliquen efectivamente en terreno.','Asignar un dueño a cada control y verificar con prevención una muestra de tareas en terreno','matriz de controles y verificación firmada'],
 P041:['Verifica que los escenarios de emergencia tengan responsables, contactos y funciones documentadas.','Actualizar el plan por instalación y validar la coordinación de los responsables en un ejercicio de escritorio','plan aprobado e informe del ejercicio'],
 P053:['Revisa la existencia y difusión de un procedimiento para recibir y derivar denuncias de acoso.','Verificar junto a gestión de personas la ruta de atención y comunicar los canales confidenciales','protocolo vigente y registro de difusión'],
 P067:['Busca controles que cubran las operaciones y permitan detectar vulneraciones a los derechos de las personas.','Revisar condiciones laborales por centro de trabajo y asignar correcciones a brechas documentadas','informe agregado y registro de correcciones'],
 P084:['Comprueba si una persona puede reportar un hecho sin exponer su identidad ante personal no autorizado.','Simular una denuncia con datos ficticios, verificar permisos y corregir cualquier exposición detectada','acta de prueba del canal sin datos reales']
}
function helpIcon(i,component=false){
 return `<button type="button" class="blueInfo" aria-label="${component?'Explicar componente':'Explicar pregunta'}" title="Más información" onclick="explainESG(${i},${component})">i</button>`
}
function explainESG(i,isComponent){
 const q=isComponent?null:bank[i], [c,name]=isComponent?components[i]:[q[1],q[5]]
 const [definition,work,evidence]=topicGuide(c),specific=q&&specials[q[0]]
 const included=evaluate(assessment()).items.filter(x=>x.c===c)
 const guidance=q?`<h3>Qué debes comprobar</h3><p>${esc(specific?.[0]||focusHint(q))}</p>
 <h3>Cómo responder</h3><p>${q[3].includes('Likert')?'Elige el nivel que puedas demostrar. 1 indica una práctica ausente, 2 parcial, 3 documentada, 4 medida y corregida y 5 con mejora demostrada.':'Sí significa que la práctica existe y puedes justificarla. No indica que la práctica falta. Si aún no tienes información, deja la pregunta pendiente.'} ${critical.has(q[0])?'Es un control crítico. Necesita al menos 3 puntos y evidencia aceptada.':'Usa No aplica solo si queda fuera del alcance y documenta por qué.'}</p>`:`<h3>Qué revisa este componente</h3><p>${esc(work)}.</p><p>Sus ${included.length} preguntas pertenecen a la dimensión ${axis(c)}. ESG 4000 promedia las respuestas puntuables del componente y usa ese resultado en la dimensión.</p><ul>${included.map(x=>'<li>'+x.id+' · '+esc(x.q[2])+'</li>').join('')}</ul>`
 showPanel('ESG 4000 · '+c+' · '+name,`<div class="explain"><b>${axis(c)} · ${esc(scopeName())}${q?' · '+q[0]:''}</b><p>${esc(definition)}.</p>${guidance}<h3>Ejemplo de evidencia</h3><p>${esc(specific?.[2]||evidence)}.</p></div>`)
}


function procedureSteps(t){
 if(t.procedure?.trim())return t.procedure.trim().split(/\n+/).map(s=>s.trim()).filter(Boolean)
 const q=t.x?.q||bank.find(q=>q[0]===t.id)
 if(q){
 const [,work,proof]=specials[q[0]]||topicGuide(q[1])
 const raw=assessment().answers?.[q[0]]
 if(raw==='No aplica')return ['Identificar qué parte del proceso queda fuera del alcance y por qué.','Contrastar la exclusión con el responsable y documentar su decisión. Si corresponde aplicar el criterio, volver a evaluarlo.','Adjuntar la justificación y solicitar su revisión.']
 return [(raw==='No' || (raw&& +raw<3)?'Documentar qué falta. ':'Revisar con el responsable si existe evidencia antes de intervenir. ')+q[2],
 'Si hay una brecha, '+work[0].toLowerCase()+work.slice(1)+'.',
 q[0]==='P001'?'Solicitar aprobación de la dirección, publicar la versión vigente y comprobar que el personal pueda consultarla.':'Verificar un caso real con el área responsable y registrar la fecha, las desviaciones y la corrección aplicada.',
 'Adjuntar como evidencia '+proof+'. Actualizar la respuesta y solicitar revisión.']
 }
 const m=t.metric&&a.metrics.find(m=>m.id===t.metric)
 if(m){
 const fix=[[/agua/i,'Revisar lecturas por turno, localizar fugas y coordinar su reparación'],[/energía|electricidad/i,'Identificar equipos con consumo fuera de horario y ajustar su programación con mantenimiento'],[/residuo/i,'Separar los materiales recuperables y coordinar su retiro con el gestor'],[/capacitaci/i,'Reservar sesiones para los turnos con menos horas y validar la asistencia'],[/participación femenina/i,'Revisar barreras de postulación por puesto y ampliar los canales de convocatoria'],[/control/i,'Revisar los controles vencidos, asignar titulares y actualizar las evidencias']].find(([re])=>re.test(m.name))?.[1]
 return ['Contrastar '+m.name+' con los registros de '+t.period+'. Identificar el proceso con mayor desviación.',(fix||'Elegir una causa verificable, acordar un cambio con el equipo y probarlo en ese proceso')+'.','Repetir la medición con la misma unidad y comparar con la meta de '+t.target+'.','Registrar el antes y el después con folio. Si continúa la brecha, asignar una nueva acción.']
 }
 return ['Revisar la causa con el responsable y acordar una medida.','Aplicar la medida y comparar el resultado con el objetivo acordado.','Registrar la evidencia y solicitar validación del cierre.']
}
function procedureView(t){
 const steps=procedureSteps(t)
 return `<details class="howPlan"><summary>Ver procedimiento y evidencia de cierre</summary><ol>${steps.map(v=>'<li>'+esc(v)+'</li>').join('')}</ol></details>`
}


function focusHint(q){
 const hints=[
 [/capacita|formación|inducción|entrenamiento/i,'Revisa quién debía participar, quién asistió y cómo se verificó lo aprendido.'],
 [/difus|comunica|conocim|informa a/i,'Comprueba que el mensaje llegue a las personas afectadas. Pide a una de ellas que explique cómo actuaría.'],
 [/factor.*emisi/i,'Identifica el valor que convierte el consumo en emisiones y comprueba que su unidad, fuente y año coincidan con la actividad.'],
 [/medici|indicador|cuantifi|cálculo/i,'Toma un resultado reciente y reconstruye el cálculo desde la fuente. Comprueba la unidad, el período y los datos incluidos.'],
 [/revisi|periódi|frecuencia|seguimiento/i,'Compara las últimas dos revisiones con la frecuencia prevista y comprueba qué se hizo con los hallazgos.'],
 [/responsable|encargad|liderazgo/i,'Identifica a la persona designada y verifica que pueda tomar decisiones y mostrar una actuación reciente.'],
 [/document|procedimiento|protocolo|política/i,'Busca la versión vigente, su aprobación y a quién se aplica. Contrástala con un ejemplo de uso.'],
 [/denuncia|confidencial/i,'Verifica el recorrido del caso con información ficticia y revisa quién puede acceder a cada etapa.'],
 [/riesgo|peligro|impacto/i,'Identifica un caso concreto, su posible consecuencia y el control que se aplica para prevenirla.'],
 [/proveedor|contratista/i,'Selecciona un contrato vigente y contrasta lo exigido al proveedor con lo efectivamente revisado.']
 ]
 return q[2]+' '+(hints.find(([re])=>re.test(q[2]))?.[1]||'Pide un ejemplo reciente en el ámbito evaluado y verifica con el equipo quién lo realizó, cuándo y con qué resultado.')
}
