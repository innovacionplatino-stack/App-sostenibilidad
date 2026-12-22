# ESG 4000
Panel de sostenibilidad en español para un administrador. Empresas y contratos, indicadores con metas, registro de actividades GEI, diagnóstico, informe imprimible y exportación CSV y JSON.

## Despliegue privado
1. Usar Dockerfile o ejecutar con Bun y Python 3. Configurar ESG_HASH con el hash Argon2id de una contraseña propia, generado con Bun.password.hash. No registrar contraseñas en el repositorio.
2. En Railway montar un volumen en /data, usar una sola réplica y HTTPS. En local ejecutar python build.py y bun server.ts. El puerto predeterminado es 3000. Healthcheck en /health.
3. La matriz del propietario se excluye del repositorio. El módulo espera dist/banco.js con const bank = [[codigo,componente,pregunta,escala,sector,nombreComponente]] antes de compilar, o la variable privada ESG_BANK_GZIP con el mismo archivo comprimido en gzip y codificado en base64. Sin ella el cuestionario queda vacío.
4. La base SQLite contiene el estado de un espacio de trabajo con control de revisión. Respaldar con la exportación JSON y copias del volumen. La rotación de contraseña en Configuración invalida las sesiones existentes.
5. Los datos iniciales son ficticios. Para empezar sin mediciones, usar Configuración y Nueva empresa. Los factores deben revisarse antes de su uso. Los informes son de gestión interna.
6. El HTML portátil generado en la carpeta superior guarda en el navegador sin autenticación. Mantener privado cualquier archivo con la matriz original.

Iconos Lucide incluidos con licencia en dist/Lucide-LICENSE.txt.

## Método piloto 0.1
El motor de dist/method.js calcula un índice provisional por perfil. Cada dimensión pesa un tercio. La categoría interna requiere completar la revisión y resolver todos los controles críticos. Los identificadores históricos de respuestas se mantienen. Los cortes y acciones se almacenan dentro del espacio de trabajo existente.

Ejecutar node tests/engine.cjs para probar umbrales y bloqueos. El test usa una muestra sintética si no se ha instalado la matriz privada. El banco completo activa también las pruebas de perfiles y conteos.
