/*
 * Guia do Investidor — Sprint 2 (ajustes S3)
 * questionario.js: tela 04. RF02 (responder as 8 perguntas) e RF03 (calcular o perfil ao final).
 * Mostra uma pergunta por vez; só avança se a pergunta atual tiver resposta.
 * Estados da tela: carregando (texto no HTML até o script rodar), com dados, vazio (perguntas não
 * carregaram) e erro (não foi possível salvar o perfil no navegador).
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  var form = document.getElementById('form-quest');
  var prog = document.getElementById('prog');
  var barra = document.getElementById('barra');
  var area = document.getElementById('pergunta');
  var erro = document.getElementById('quest-erro');
  var vazio = document.getElementById('quest-vazio');
  var falha = document.getElementById('quest-falha');
  var btnAnt = document.getElementById('anterior');
  var btnProx = document.getElementById('proxima');
  var btnTentar = document.getElementById('btn-tentar-novamente');

  // Estado vazio: sem a lista de perguntas não há o que mostrar.
  var P = window.Regras && Array.isArray(Regras.PERGUNTAS) ? Regras.PERGUNTAS : [];
  if (!P.length) {
    area.innerHTML = '';
    prog.hidden = true; barra.hidden = true; btnAnt.hidden = true; btnProx.hidden = true;
    vazio.hidden = false;
    document.getElementById('btn-recarregar').addEventListener('click', function () { location.reload(); });
    return;
  }

  var CHAVE = 'gi_respostas_' + u.email;
  var estado;
  try { estado = JSON.parse(sessionStorage.getItem(CHAVE)); } catch (e) { estado = null; }
  if (!estado || !Array.isArray(estado.respostas) || estado.respostas.length !== P.length) {
    estado = { atual: 0, respostas: P.map(function () { return null; }) };
  }

  // Guarda o progresso; se o sessionStorage estiver bloqueado, o questionário continua funcionando
  // (só não sobrevive a um recarregar da página).
  function salvar() {
    try { sessionStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* segue sem guardar */ }
  }

  function respondidas() {
    return estado.respostas.filter(function (r) { return r !== null; }).length;
  }

  function desenhar() {
    var i = estado.atual, q = P[i], n = respondidas();
    prog.textContent = 'Pergunta ' + (i + 1) + ' de ' + P.length + ' · ' + n + (n === 1 ? ' respondida' : ' respondidas');
    barra.setAttribute('aria-valuenow', i + 1);
    barra.firstElementChild.style.width = ((i + 1) / P.length * 100) + '%';
    erro.hidden = true;
    falha.hidden = true;

    var html = '<legend>' + q.texto + '</legend>';
    q.opcoes.forEach(function (txt, k) {
      var pontos = k + 1, id = 'q' + i + '_' + k, marcado = estado.respostas[i] === pontos;
      html += '<div class="opt' + (marcado ? ' sel' : '') + '"><input type="radio" name="resp" id="' + id +
        '" value="' + pontos + '"' + (marcado ? ' checked' : '') + '><label for="' + id + '">' + txt + '</label></div>';
    });
    area.innerHTML = html;
    area.querySelectorAll('input').forEach(function (r) {
      r.addEventListener('change', function () {
        estado.respostas[i] = Number(r.value); salvar(); erro.hidden = true;
        area.querySelectorAll('.opt').forEach(function (o) { o.classList.remove('sel'); });
        r.closest('.opt').classList.add('sel');
      });
    });
    btnAnt.hidden = i === 0;
    btnProx.disabled = false;
    btnProx.textContent = i === P.length - 1 ? 'Finalizar e ver meu perfil' : 'Próxima';
  }

  // Leva o foco para a resposta já marcada (ou para a primeira opção, se ainda não houver resposta).
  function focarOpcao() {
    var marcada = area.querySelector('input:checked');
    (marcada || area.querySelector('input')).focus();
  }

  // Última pergunta: calcula o perfil (RF03) e guarda no usuário (com histórico, RF11).
  function finalizar() {
    var perfil = Regras.calcularPerfil(estado.respostas);
    try {
      Dados.atualizarPerfil(
        { pontos: perfil.pontos, classe: perfil.classe, data: new Date().toISOString() },
        estado.respostas.slice()
      );
    } catch (e) {
      // Estado de erro: o navegador não deixou gravar (armazenamento cheio ou bloqueado).
      falha.hidden = false;
      btnTentar.focus();
      return;
    }
    try { sessionStorage.removeItem(CHAVE); } catch (e) { /* nada a limpar */ }
    location.href = '05-resultado-perfil.html';
  }

  btnAnt.addEventListener('click', function () {
    if (estado.atual > 0) { estado.atual--; salvar(); desenhar(); focarOpcao(); }
  });

  btnTentar.addEventListener('click', finalizar);

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (estado.respostas[estado.atual] === null) { // critério de aceite: não avança sem resposta
      erro.hidden = false; focarOpcao(); return;
    }
    if (estado.atual < P.length - 1) { estado.atual++; salvar(); desenhar(); focarOpcao(); return; }
    finalizar();
  });

  desenhar();
})();
