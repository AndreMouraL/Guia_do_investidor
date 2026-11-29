/*
 * Guia do Investidor — Sprint 2 (ajustes S3)
 * resultado.js: tela 05. RF03 — mostra a pontuação e a classificação calculadas.
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;
  if (!u.perfil) { location.replace('04-questionario.html'); return; }

  var faixa = Regras.FAIXAS.filter(function (f) { return f.classe === u.perfil.classe; })[0];
  document.getElementById('classe').textContent = u.perfil.classe;
  document.getElementById('pontos').textContent =
    'Pontuação: ' + u.perfil.pontos + ' de 32 (faixa ' + faixa.classe + ': ' + faixa.min + ' a ' + faixa.max + ').';
  document.getElementById('frase').textContent = faixa.frase;

  // A faixa do usuário é marcada por texto e negrito, não só por cor.
  var itens = document.querySelectorAll('#faixas li');
  Array.prototype.forEach.call(itens, function (li) {
    if (li.getAttribute('data-classe') === faixa.classe) {
      li.classList.add('sua');
      li.setAttribute('aria-current', 'true');
      li.insertAdjacentHTML('beforeend', ' <strong>(sua faixa)</strong>');
    }
  });

  // Leva o foco ao título para o leitor de tela anunciar o resultado assim que a tela abre.
  document.getElementById('titulo').focus();
})();
