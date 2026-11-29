/*
 * Guia do Investidor — Sprint 3
 * objetivo.js: tela 06. RF04 — informar objetivo, aporte mensal e prazo, com validação,
 * dicas contextuais de prazo e tratamento explícito dos estados da tela.
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;
  if (!u.perfil) { location.replace('04-questionario.html'); return; }

  var form = document.getElementById('form-objetivo');
  var estadoEl = document.getElementById('estado-objetivo');
  var erroArmEl = document.getElementById('erro-armazenamento');
  var btnTentar = document.getElementById('btn-tentar-novamente');
  var btnGerar = document.getElementById('btn-gerar');
  var dicaPrazo = document.getElementById('dica-prazo');
  var DICA_PADRAO = 'Dica: prazos de até 23 meses usam carteira Conservadora; de 24 a 60 meses, até Moderada; acima de 60 meses, vale o seu perfil.';
  var rotuloBotao = u.objetivo ? 'Atualizar carteira' : 'Gerar carteira';

  function atualizarEstadoInicial() {
    if (estadoEl) {
      estadoEl.hidden = false;
      estadoEl.textContent = u.objetivo
        ? 'Você já informou um objetivo. Edite os campos abaixo para atualizar sua carteira.'
        : 'Nenhum objetivo cadastrado ainda. Preencha os três campos abaixo para gerar sua primeira carteira.';
    }
    if (btnGerar) btnGerar.textContent = rotuloBotao;
  }

  function atualizarDicaPrazo() {
    if (!dicaPrazo) return;
    var valor = Number(String(form.prazo.value || '').trim());
    if (!form.prazo.value.trim() || !isFinite(valor) || valor <= 0 || Math.floor(valor) !== valor) {
      dicaPrazo.textContent = DICA_PADRAO;
      dicaPrazo.classList.remove('ok');
      return;
    }
    var perfilUsado = Regras.perfilParaCarteira(u.perfil.classe, valor);
    if (perfilUsado !== u.perfil.classe) {
      dicaPrazo.textContent = 'Com prazo de ' + valor + (valor === 1 ? ' mês' : ' meses') +
        ', sua carteira será ajustada para o perfil ' + perfilUsado + ' por segurança.';
    } else {
      dicaPrazo.textContent = 'Com prazo de ' + valor + (valor === 1 ? ' mês' : ' meses') +
        ', vale a carteira do seu perfil (' + u.perfil.classe + ').';
    }
    dicaPrazo.classList.add('ok');
  }

  function preservarDescricaoPrazo() {
    var erroPrazo = form.querySelector('#prazo-e');
    if (erroPrazo) {
      form.prazo.setAttribute('aria-describedby', 'prazo-e dica-prazo');
    } else {
      form.prazo.setAttribute('aria-describedby', 'dica-prazo');
    }
  }

  function limparErroDoCampo(campo, chaveRegra) {
    if (!campo.classList.contains('campo-erro')) return;
    var dados = { objetivo: form.obj.value, aporte: form.aporte.value, prazo: form.prazo.value };
    var erros = Regras.validarObjetivo(dados);
    if (!erros[chaveRegra]) {
      campo.classList.remove('campo-erro');
      campo.removeAttribute('aria-invalid');
      var msg = form.querySelector('#' + campo.id + '-e');
      if (msg) msg.remove();
      if (campo.id === 'prazo') {
        campo.setAttribute('aria-describedby', 'dica-prazo');
      } else {
        campo.removeAttribute('aria-describedby');
      }
      if (!form.querySelector('.campo-erro')) {
        var alerta = form.querySelector('.alerta[data-gerado]');
        if (alerta) alerta.remove();
      }
    }
  }

  if (u.objetivo) { // preenche com o último objetivo informado
    form.obj.value = u.objetivo.objetivo;
    form.aporte.value = u.objetivo.aporte;
    form.prazo.value = u.objetivo.prazo;
  }
  atualizarEstadoInicial();
  atualizarDicaPrazo();

  form.obj.addEventListener('input', function () { limparErroDoCampo(form.obj, 'objetivo'); });
  form.aporte.addEventListener('input', function () { limparErroDoCampo(form.aporte, 'aporte'); });
  form.prazo.addEventListener('input', function () {
    atualizarDicaPrazo();
    limparErroDoCampo(form.prazo, 'prazo');
  });

  function salvarEAvancar() {
    if (erroArmEl) erroArmEl.hidden = true;
    var dados = { objetivo: form.obj.value, aporte: form.aporte.value, prazo: form.prazo.value };
    var erros = Regras.validarObjetivo(dados);
    if (Object.keys(erros).length) {
      var porCampo = {};
      if (erros.objetivo) porCampo.obj = erros.objetivo;
      if (erros.aporte) porCampo.aporte = erros.aporte;
      if (erros.prazo) porCampo.prazo = erros.prazo;
      UI.mostrarErros(form, porCampo, 'Corrija os campos destacados para gerar a carteira.');
      preservarDescricaoPrazo();
      return;
    }

    UI.limparErros(form);
    preservarDescricaoPrazo();

    if (btnGerar) {
      btnGerar.disabled = true;
      btnGerar.textContent = 'Gerando carteira...';
    }
    if (estadoEl) {
      estadoEl.hidden = false;
      estadoEl.textContent = 'Salvando objetivo e calculando sua carteira...';
    }

    try {
      Dados.atualizarUsuario({
        objetivo: {
          objetivo: dados.objetivo.trim(),
          aporte: Number(String(dados.aporte).replace(',', '.')),
          prazo: Number(dados.prazo)
        }
      });
    } catch (e) {
      if (btnGerar) {
        btnGerar.disabled = false;
        btnGerar.textContent = rotuloBotao;
      }
      atualizarEstadoInicial();
      if (erroArmEl) erroArmEl.hidden = false;
      if (btnTentar) btnTentar.focus();
      return;
    }

    setTimeout(function () {
      location.href = '08-dashboard.html';
    }, 400);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    salvarEAvancar();
  });

  if (btnTentar) {
    btnTentar.addEventListener('click', function () {
      salvarEAvancar();
    });
  }
})();
