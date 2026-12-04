/*
 * Testes das regras de negócio (RF03, RF04, RF05). Rodar com: node testes/regras.test.js
 * Não precisa instalar nada (usa o módulo assert do próprio Node).
 */
const assert = require('assert');
const R = require('../codigo/js/regras.js');
let ok = 0;
function teste(nome, fn) { fn(); ok++; console.log('ok -', nome); }

teste('RF03: 8 respostas "1" = 8 pontos, Conservador', () => {
  const p = R.calcularPerfil([1, 1, 1, 1, 1, 1, 1, 1]);
  assert.strictEqual(p.pontos, 8); assert.strictEqual(p.classe, 'Conservador');
});
teste('RF03: limites das faixas (16, 17, 24, 25)', () => {
  assert.strictEqual(R.calcularPerfil([2, 2, 2, 2, 2, 2, 2, 2]).classe, 'Conservador'); // 16
  assert.strictEqual(R.calcularPerfil([3, 2, 2, 2, 2, 2, 2, 2]).classe, 'Moderado');    // 17
  assert.strictEqual(R.calcularPerfil([3, 3, 3, 3, 3, 3, 3, 3]).classe, 'Moderado');    // 24
  assert.strictEqual(R.calcularPerfil([4, 3, 3, 3, 3, 3, 3, 3]).classe, 'Arrojado');    // 25
});
teste('RF03: exemplo do protótipo, 21 pontos = Moderado', () => {
  const p = R.calcularPerfil([3, 3, 3, 2, 3, 2, 3, 2]);
  assert.strictEqual(p.pontos, 21); assert.strictEqual(p.classe, 'Moderado');
});
teste('RF02/RF03: questionário incompleto é recusado', () => {
  assert.throws(() => R.calcularPerfil([1, 2, 3]));
});
teste('RF04: aporte 0 e prazo vazio geram as duas mensagens', () => {
  const e = R.validarObjetivo({ objetivo: 'Aposentadoria', aporte: '0', prazo: '' });
  assert.strictEqual(e.aporte, 'O aporte deve ser maior que zero.');
  assert.ok(e.prazo);
  assert.strictEqual(e.objetivo, undefined);
});
teste('RF04: dados válidos não geram erro', () => {
  assert.deepStrictEqual(R.validarObjetivo({ objetivo: 'Casa', aporte: '1500', prazo: '120' }), {});
});
teste('RF05: Moderado, R$ 1.500, 120 meses = 35/25/10/20/10 e R$ 525/375/150/300/150', () => {
  const c = R.gerarCarteira('Moderado', 1500, 120);
  assert.deepStrictEqual(c.itens.map(i => i.percentual), [35, 25, 10, 20, 10]);
  assert.deepStrictEqual(c.itens.map(i => i.valor), [525, 375, 150, 300, 150]);
});
teste('RF05: toda carteira soma 100% e o total bate com o aporte', () => {
  for (const perfil of ['Conservador', 'Moderado', 'Arrojado']) {
    for (const prazo of [6, 36, 120]) {
      const c = R.gerarCarteira(perfil, 333.33, prazo);
      assert.strictEqual(c.itens.reduce((s, i) => s + i.percentual, 0), 100);
      assert.strictEqual(Math.round(c.itens.reduce((s, i) => s + i.valor * 100, 0)), 33333);
    }
  }
});
teste('RF05: prazo curto deixa a carteira mais segura', () => {
  assert.strictEqual(R.gerarCarteira('Arrojado', 1000, 12).perfilUsado, 'Conservador');
  assert.strictEqual(R.gerarCarteira('Arrojado', 1000, 48).perfilUsado, 'Moderado');
  assert.strictEqual(R.gerarCarteira('Arrojado', 1000, 61).perfilUsado, 'Arrojado');
});
teste('moeda: 1500 = "R$ 1.500,00"', () => {
  assert.strictEqual(R.moeda(1500), 'R$ 1.500,00');
});
teste('RF04: rejeita prazo decimal, aporte infinito e campos ausentes', () => {
  const e1 = R.validarObjetivo({ objetivo: 'Viagem', aporte: 'Infinity', prazo: '12.5' });
  assert.ok(e1.aporte);
  assert.ok(e1.prazo);
  const e2 = R.validarObjetivo({});
  assert.ok(e2.objetivo && e2.aporte && e2.prazo);
});
teste('RF05: ajuste de centavos incide na maior classe do perfil Arrojado', () => {
  const c = R.gerarCarteira('Arrojado', 100.01, 120);
  assert.strictEqual(Math.round(c.itens.reduce((s, i) => s + i.valor * 100, 0)), 10001);
  // Maior classe de Arrojado é Ações brasileiras (35%, índice 3)
  assert.strictEqual(c.itens[0].valor, 15);
  assert.strictEqual(c.itens[3].valor, 35.01);
});
teste('RF05: fronteiras exatas de prazo (23, 24, 60, 61 meses)', () => {
  assert.strictEqual(R.perfilParaCarteira('Arrojado', 23), 'Conservador');
  assert.strictEqual(R.perfilParaCarteira('Arrojado', 24), 'Moderado');
  assert.strictEqual(R.perfilParaCarteira('Conservador', 24), 'Conservador');
  assert.strictEqual(R.perfilParaCarteira('Arrojado', 60), 'Moderado');
  assert.strictEqual(R.perfilParaCarteira('Arrojado', 61), 'Arrojado');
});
teste('RF05: critério de aceite do PRD v2 (Arrojado 120/48/12, Moderado 60, Arrojado 61)', () => {
  const pct = (p, prazo) => R.gerarCarteira(p, 1000, prazo).itens.map(i => i.percentual);
  assert.deepStrictEqual(pct('Arrojado', 120), [15, 20, 15, 35, 15]);
  assert.deepStrictEqual(pct('Arrojado', 48), [35, 25, 10, 20, 10]);
  assert.deepStrictEqual(pct('Arrojado', 12), [60, 25, 5, 5, 5]);
  assert.strictEqual(R.gerarCarteira('Moderado', 1000, 60).perfilUsado, 'Moderado');
  assert.strictEqual(R.gerarCarteira('Arrojado', 1000, 61).perfilUsado, 'Arrojado');
});
teste('RF09: exportação CSV contém cabeçalho, classes, total 100% e aviso educacional', () => {
  const c = R.gerarCarteira('Moderado', 1500, 120);
  const csv = R.carteiraParaCSV({
    objetivo: 'Aposentadoria',
    perfilCalculado: 'Moderado',
    perfilUsado: c.perfilUsado,
    aporte: 1500,
    prazo: 120,
    itens: c.itens
  });
  assert.ok(csv.includes('"Objetivo";"Aposentadoria"'));
  assert.ok(csv.includes('"Total";"100%";"R$ 1.500,00"'));
  assert.ok(csv.includes('não é recomendação de investimento'));
});
teste('RF08: CSV traz nome da carteira e data (dd/mm/aaaa), como pede o PRD v2', () => {
  const c = R.gerarCarteira('Moderado', 1500, 120);
  const csv = R.carteiraParaCSV({
    nome: 'Minha aposentadoria',
    data: new Date(2026, 11, 4, 15, 30),
    objetivo: 'Aposentadoria',
    perfilCalculado: 'Moderado',
    perfilUsado: c.perfilUsado,
    aporte: 1500,
    prazo: 120,
    itens: c.itens
  });
  assert.ok(csv.includes('"Nome da carteira";"Minha aposentadoria"'));
  assert.ok(csv.includes('"Data";"04/12/2026"'));
  assert.ok(csv.includes('"Carteira aplicada";"Moderado"'));
  assert.ok(csv.includes('"Ações brasileiras";"20%";"R$ 300,00"'));
});
teste('RF08: formatarData aceita texto ISO e recusa data inválida', () => {
  assert.strictEqual(R.formatarData(new Date(2026, 0, 9)), '09/01/2026');
  assert.strictEqual(R.formatarData('não é data'), '—');
});
teste('RNF01: toda classe de ativo tem dica curta (até 160 caracteres)', () => {
  R.CLASSES.forEach((c) => {
    assert.ok(R.DICAS[c], 'sem dica: ' + c);
    assert.ok(R.DICAS[c].length <= 160, 'dica longa: ' + c);
  });
});
console.log(`\n${ok} testes passaram.`);
