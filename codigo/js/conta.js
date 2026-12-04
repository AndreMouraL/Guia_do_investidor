/*
 * Guia do Investidor — v1.0
 * conta.js: telas 11 (Minha conta) e 13 (Excluir minha conta). RF12.
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  // Tela 11: Minha conta
  var formConta = document.getElementById('form-conta');
  if (formConta) {
    var campoNome = document.getElementById('nome');
    var campoEmail = document.getElementById('email-conta');
    var campoNova = document.getElementById('nova');
    var statusConta = document.getElementById('conta-status');
    var btnSalvar = document.getElementById('btn-salvar-conta');

    campoNome.value = u.nome || '';
    if (campoEmail) campoEmail.value = u.email || '';

    ['nome', 'nova'].forEach(function (id) {
      var campo = document.getElementById(id);
      if (!campo) return;
      campo.addEventListener('input', function () {
        if (!campo.classList.contains('campo-erro')) return;
        campo.classList.remove('campo-erro');
        campo.removeAttribute('aria-invalid');
        // A nova senha continua ligada à dica de 8 caracteres depois que o erro some.
        if (id === 'nova') campo.setAttribute('aria-describedby', 'dica-nova');
        else campo.removeAttribute('aria-describedby');
        var msg = document.getElementById(id + '-e');
        if (msg) msg.remove();
      });
    });

    formConta.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      statusConta.hidden = true;
      btnSalvar.disabled = true;
      btnSalvar.textContent = 'Salvando...';

      var r;
      try {
        r = await Dados.atualizarConta(campoNome.value, campoNova.value);
      } catch (e) {
        btnSalvar.disabled = false;
        btnSalvar.textContent = 'Salvar alterações';
        UI.mostrarErros(formConta, {}, 'Não foi possível salvar as alterações. Verifique o armazenamento do navegador.');
        return;
      }

      btnSalvar.disabled = false;
      btnSalvar.textContent = 'Salvar alterações';

      if (!r.ok) {
        UI.mostrarErros(formConta, r.erros, 'Corrija os campos destacados antes de salvar.');
        if (r.erros.nova) campoNova.setAttribute('aria-describedby', 'nova-e dica-nova');
        return;
      }

      UI.limparErros(formConta);
      campoNova.value = '';
      if (r.usuario) campoNome.value = r.usuario.nome; // mostra o nome como foi salvo, sem espaços extras
      var ola = document.getElementById('ola');
      if (ola && r.usuario) ola.textContent = 'Olá, ' + r.usuario.nome.split(' ')[0];
      statusConta.className = 'info';
      statusConta.setAttribute('role', 'status');
      statusConta.textContent = 'Alterações salvas com sucesso.';
      statusConta.hidden = false;
    });
  }

  // Tela 13: Confirmar exclusão de conta
  var btnExcluirConta = document.getElementById('btn-confirmar-excluir-conta');
  if (btnExcluirConta) {
    var aviso = document.getElementById('excluir-conta-msg');
    btnExcluirConta.addEventListener('click', function () {
      try {
        Dados.excluirConta();
        location.href = 'index.html?conta=excluida';
      } catch (e) {
        aviso.textContent = 'Não foi possível excluir sua conta agora. Verifique o armazenamento do navegador.';
      }
    });
  }
})();
