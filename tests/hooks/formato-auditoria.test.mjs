import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { esConsultaDeAuditoria, respuesta, PAUTAS } from '../../hooks/formato-auditoria.mjs';

const script = fileURLToPath(new URL('../../hooks/formato-auditoria.mjs', import.meta.url));
const ejecutar = (entrada) => spawnSync('node', [script], { input: entrada, encoding: 'utf8' });

test('detecta consultas de auditoría con y sin tildes', () => {
  for (const texto of [
    'Audito las cuentas anuales de 2025 de Talleres Ejemplo',
    '¿Tengo un problema de independencia según la LAC?',
    'Prepara la carta de encargo',
    'Revisa la memoria de las cuentas',
    'Qué dice la NIA-ES 700 sobre la opinión con salvedades',
    'Entidad de interés público y rotación',
  ]) assert.equal(esConsultaDeAuditoria(texto), true, texto);
});

test('ignora consultas que no son de auditoría', () => {
  for (const texto of ['Arregla el test de login', 'lacio y largo', 'Refactoriza la función', '', null]) {
    assert.equal(esConsultaDeAuditoria(texto), false, String(texto));
  }
});

test('devuelve additionalContext para UserPromptSubmit', () => {
  const salida = respuesta({ prompt: 'Duda sobre la NIA-ES 220' });
  assert.equal(salida.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.equal(salida.hookSpecificOutput.additionalContext, PAUTAS);
  assert.match(PAUTAS, /mermaid/);
  assert.match(PAUTAS, /Fuentes consultadas/);
  assert.equal(respuesta({ prompt: 'hola' }), null);
});

test('el script responde por stdout y nunca falla', () => {
  const si = ejecutar(JSON.stringify({ prompt: 'Audito una sociedad, ¿hay incompatibilidad?' }));
  assert.equal(si.status, 0);
  assert.equal(JSON.parse(si.stdout).hookSpecificOutput.additionalContext, PAUTAS);
  const no = ejecutar(JSON.stringify({ prompt: 'Escribe un script de bash' }));
  assert.equal(no.status, 0);
  assert.equal(no.stdout, '');
  const roto = ejecutar('esto no es json');
  assert.equal(roto.status, 0);
  assert.equal(roto.stdout, '');
});
