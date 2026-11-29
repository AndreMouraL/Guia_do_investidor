/*
 * Guia do Investidor — Sprint 2 (ajustes S3)
 * resultado.js: tela 05. RF03 — mostra a pontuação e a classificação calculadas.
 * Estados da tela: carregando (texto no HTML até o script rodar), com dados,
 * vazio (usuário ainda não respondeu o questionário) e erro (perfil salvo inválido).
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  var titulo = document.getElementById('titulo');
  var estado = document.getElementById('estado');
  var acoes = document.getElementById('estado-acoes');
  var corpo = document.getElementById('corpo');

  function mostrarEstado(texto, tipo, botao) {
    estado.textContent = texto;
    estado.className = tipo;
    estado.setAttribute('role', tipo === 'alerta' ? 'alert' : 'status');
    acoes.innerHTML = '<a class="btn" href="' + botao[1] + '">' + botao[0] + '</a>';
    acoes.hidden = false;
    titulo.focus();
  }

  // Estado vazio: em vez de redirecionar sem explicar, diz o que falta e oferece o caminho.
  if (!u.perfil) {
    mostrarEstado('Você ainda não tem um perfil. Responda o questionário de 8 perguntas para descobrir.', 'info',
      ['Responder o questionário', '04-questionario.html']);
    return;
  }

  var faixa = Regras.FAIXAS.filter(function (f) { return f.classe === u.perfil.classe; })[0];
  var pontos = Number(u.perfil.pontos);

  // Estado de erro: perfil salvo corrompido ou fora das faixas (antes a tela quebrava em branco).
  if (!faixa || !(pontos >= faixa.min && pontos <= faixa.max)) {
    mostrarEstado('Não foi possível ler o seu perfil salvo neste navegador. Refaça o questionário para calcular de novo.', 'alerta',
      ['Refazer o questionário', '04-questionario.html']);
    return;
  }

  document.getElementById('classe').textContent = faixa.classe;
  document.getElementById('pontos').textContent =
    'Pontuação: ' + pontos + ' de 32 (faixa ' + faixa.classe + ': ' + faixa.min + ' a ' + faixa.max + ').';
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

  estado.hidden = true;
  corpo.hidden = false;
  // Leva o foco ao título para o leitor de tela anunciar o resultado assim que a tela abre.
  titulo.focus();
})();
