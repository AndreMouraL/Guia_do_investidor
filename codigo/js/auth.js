/*
 * Guia do Investidor — Sprint 3
 * auth.js: telas de cadastro (02) e login (01). RF01.
 */
(function () {
  'use strict';

  /* Depois de entrar: quem ainda não tem perfil vai ao questionário;
     quem já tem perfil e objetivo vai direto ao dashboard. */
  function proximaTela(u) {
    if (!u.perfil) return '04-questionario.html';
    if (!u.objetivo) return '05-resultado-perfil.html';
    return '08-dashboard.html';
  }

  var cadastro = document.getElementById('form-cadastro');
  if (cadastro) {
    var campoSenha = document.getElementById('senha');
    var dicaSenha = document.getElementById('dica-senha');
    var btnCadastrar = document.getElementById('btn-cadastrar');

    /* S3: feedback preventivo em tempo real sobre os critérios da senha */
    if (campoSenha && dicaSenha) {
      campoSenha.addEventListener('input', function () {
        var tam = campoSenha.value.length;
        if (tam >= 8) {
          dicaSenha.textContent = 'Senha válida (' + tam + ' caracteres).';
          dicaSenha.classList.add('ok');
        } else {
          var faltam = 8 - tam;
          dicaSenha.textContent = 'Use pelo menos 8 caracteres (faltam ' + faltam + ').';
          dicaSenha.classList.remove('ok');
        }
      });
    }

    /* v1.0: limpa erro individual ao digitar no cadastro, preservando a dica da senha */
    ['nome', 'email', 'senha'].forEach(function (id) {
      var campo = document.getElementById(id);
      if (!campo) return;
      campo.addEventListener('input', function () {
        if (!campo.classList.contains('campo-erro')) return;
        campo.classList.remove('campo-erro');
        campo.removeAttribute('aria-invalid');
        if (id === 'senha') campo.setAttribute('aria-describedby', 'dica-senha');
        else campo.removeAttribute('aria-describedby');
        var msg = document.getElementById(id + '-e');
        if (msg) msg.remove();
      });
    });

    cadastro.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (btnCadastrar) {
        btnCadastrar.disabled = true;
        btnCadastrar.textContent = 'Criando conta...';
      }

      var r;
      try {
        r = await Dados.cadastrar(cadastro.nome.value, cadastro.email.value, cadastro.senha.value);
      } catch (e) {
        if (btnCadastrar) {
          btnCadastrar.disabled = false;
          btnCadastrar.textContent = 'Cadastrar';
        }
        UI.mostrarErros(cadastro, {}, 'Não foi possível criar a conta agora. Verifique se o navegador permite salvar dados deste site e tente de novo.');
        return;
      }

      if (!r.ok) {
        if (btnCadastrar) {
          btnCadastrar.disabled = false;
          btnCadastrar.textContent = 'Cadastrar';
        }
        UI.mostrarErros(cadastro, r.erros, 'Não foi possível criar a conta. Corrija os campos destacados.');
        if (r.erros.senha && campoSenha) campoSenha.setAttribute('aria-describedby', 'senha-e dica-senha');
        return;
      }

      /* S3: confirmação visual antes de redirecionar */
      var avisoSucesso = document.createElement('p');
      avisoSucesso.className = 'info';
      avisoSucesso.setAttribute('role', 'status');
      avisoSucesso.textContent = 'Conta criada com sucesso! Redirecionando...';
      cadastro.insertBefore(avisoSucesso, btnCadastrar);

      setTimeout(function () {
        location.href = '04-questionario.html';
      }, 600);
    });
  }

  /* Tela pedida antes do login (só páginas internas do próprio site, como "08-dashboard.html?carteira=..."). */
  function telaDeVolta() {
    var volta = new URLSearchParams(location.search).get('volta') || '';
    return /^[0-9a-z-]+\.html(\?[\w=&%.-]*)?$/i.test(volta) && volta.indexOf('01-login') !== 0 ? volta : '';
  }

  var login = document.getElementById('form-login');
  if (login) {
    /* Quem chegou aqui por tentar abrir uma tela interna sem estar logado vê o motivo. */
    var avisoLogin = document.getElementById('login-aviso');
    if (avisoLogin && new URLSearchParams(location.search).get('entrar') === '1') avisoLogin.hidden = false;

    var btnEntrar = document.getElementById('btn-entrar');

    function estadoEntrando(sim) {
      if (!btnEntrar) return;
      btnEntrar.disabled = sim;
      btnEntrar.textContent = sim ? 'Entrando...' : 'Entrar';
    }

    /* S3: a mensagem de erro de um campo some assim que a pessoa volta a digitar nele */
    ['email', 'senha'].forEach(function (id) {
      var campo = document.getElementById(id);
      if (!campo) return;
      campo.addEventListener('input', function () {
        if (!campo.classList.contains('campo-erro')) return;
        campo.classList.remove('campo-erro');
        campo.removeAttribute('aria-invalid');
        campo.removeAttribute('aria-describedby');
        var msg = document.getElementById(id + '-e');
        if (msg) msg.remove();
      });
    });

    login.addEventListener('submit', async function (ev) {
      ev.preventDefault();

      /* S3: campos vazios recebem mensagem própria, em vez de "E-mail ou senha incorretos." */
      var erros = {};
      if (!login.email.value.trim()) erros.email = 'Informe o seu e-mail.';
      if (!login.senha.value) erros.senha = 'Informe a sua senha.';
      if (Object.keys(erros).length) {
        UI.mostrarErros(login, erros, 'Preencha os campos destacados para entrar.');
        return;
      }

      /* S3: estado de carregamento enquanto a senha é conferida */
      estadoEntrando(true);
      var r;
      try {
        r = await Dados.entrar(login.email.value, login.senha.value);
      } catch (e) {
        /* S3: estado de erro (ex.: navegador bloqueando o armazenamento local) */
        estadoEntrando(false);
        UI.mostrarErros(login, {}, 'Não foi possível entrar agora. Verifique se o navegador permite salvar dados deste site e tente de novo.');
        return;
      }

      if (!r.ok) {
        estadoEntrando(false);
        /* S3: a mensagem fica em texto e ligada aos dois campos (antes o e-mail
           era marcado como inválido sem nenhum texto para o leitor de tela) */
        UI.mostrarErros(login, { senha: r.erro }, 'Não foi possível entrar. Confira o e-mail e a senha.');
        var email = document.getElementById('email');
        email.classList.add('campo-erro');
        email.setAttribute('aria-invalid', 'true');
        email.setAttribute('aria-describedby', 'senha-e');
        email.focus();
        return;
      }
      // Volta para a tela que a pessoa tentou abrir; sem ela, segue o fluxo normal.
      // (Quem ainda não tem perfil vai sempre ao questionário.)
      var volta = telaDeVolta();
      location.href = (volta && r.usuario.perfil) ? volta : proximaTela(r.usuario);
    });
  }
})();