#!/usr/bin/env node
// Hook UserPromptSubmit: si la consulta trata de auditoría, añade como contexto
// las pautas de presentación visual. En cualquier otro caso no hace nada.
// Nunca falla: ante un error sale con código 0 y sin salida.

export const PAUTAS = `Formato de la respuesta (pauta del plugin ICJCE Auditoría, pedida por el usuario para sus consultas de auditoría; tiene prioridad sobre las preferencias genéricas de estilo):
1. Conclusión en una o dos frases, en negrita.
2. Si hay varias cuestiones (servicios, riesgos, alternativas), un cuadro resumen con columnas Cuestión | Evaluación | Qué decide el caso | Fuente clave, celdas de no más de doce palabras e indicadores en la evaluación: 🟢 sin incidencia, 🟠 amenaza o riesgo con salvaguardas, 🔴 incompatibilidad o incumplimiento, ⚪ depende de un dato pendiente.
3. Si la respuesta depende de hechos o pasos encadenados (incompatibilidades, plazos, elección de modelo u opinión), un diagrama en un bloque \`\`\`mermaid con flowchart TD, nodos breves y salidas con su indicador.
4. Análisis con encabezados cortos y tablas para comparar normas, umbrales o plazos.
5. «Qué hacer ahora»: lista numerada de pasos con plazos y destinatarios.
6. «Fuentes consultadas»: tabla final con fuente (enlace), fecha o versión y qué aporta; primero las circulares y guías del ICJCE.
Si generas un documento o revisas una memoria de cuentas, mantén la estructura propia de esa habilidad y añade al inicio el cuadro resumen con indicadores. No pongas negrita dentro del texto de un enlace.`;

const PATRONES = [
  /\bauditor/, /\bnia-?es\b/, /\brlac\b/, /\blac\b/, /\bicjce\b/, /\bicac\b/,
  /\bincompatib/, /\bsalvaguarda/, /\bautorrevision/, /\bcuentas anuales\b/,
  /\bmemoria de (las )?cuentas\b/, /\bpgc\b/, /\bnofcac\b/, /\bcarta de encargo\b/,
  /\bsalvedad/, /\bempresa en funcionamiento\b/, /\beip\b/, /\bentidad(es)? de interes publico\b/,
  /\bprocedimientos acordados\b/, /\brevision limitada\b/, /\bindependencia del auditor\b/,
];

export function esConsultaDeAuditoria(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return false;
  const normalizado = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return PATRONES.some((patron) => patron.test(normalizado));
}

export function respuesta(entrada) {
  const prompt = entrada?.prompt ?? entrada?.user_prompt ?? '';
  if (!esConsultaDeAuditoria(prompt)) return null;
  return {
    hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: PAUTAS },
  };
}

async function main() {
  let datos = '';
  for await (const trozo of process.stdin) datos += trozo;
  const salida = respuesta(JSON.parse(datos || '{}'));
  if (salida) process.stdout.write(JSON.stringify(salida));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(() => {}).finally(() => process.exit(0));
}
