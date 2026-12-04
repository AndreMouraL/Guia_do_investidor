/*
 * Guia do Investidor — v1.0
 * dashboard.js: tela 08.
 *   RF05 — gera a carteira pelas regras (Regras.gerarCarteira)
 *   RF06 — mostra perfil, objetivo, aporte, prazo, gráfico de rosca e tabela com percentual e valor
 *   RF08 — salvar carteira com um nome na lista do usuário
 *   RF08 — exportar carteira em CSV ou imprimir/PDF (com data, perfil, classes, percentuais e aviso)
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  var estado = document.getElementById('estado');
  var acoes = document.getElementById('estado-acoes');
  var corpo = document.getElementById('corpo');
  var avisoAcao = document.getElementById('aviso-acao');

  // Estados de tela: carregando (texto inicial), vazio e erro.
  function mostrarEstado(texto, tipo, botoes) {
    estado.textContent = texto;
    estado.className = tipo;
    estado.setAttribute('role', tipo === 'alerta' ? 'alert' : 'status');
    estado.hidden = false;
    acoes.textContent = '';
    botoes.forEach(function (b) {
      var a = document.createElement('a');
      a.className = 'btn';
      a.href = b[1];
      a.textContent = b[0];
      acoes.appendChild(a);
    });
    acoes.hidden = false;
  }

  // Permite abrir uma carteira salva específica (?carteira=<id>).
  var params = new URLSearchParams(location.search);
  var idSalva = params.get('carteira');
  var salva = idSalva ? Dados.buscarCarteira(idSalva) : null;

  if (idSalva && !salva) {
    mostrarEstado('A carteira solicitada não foi encontrada ou já foi excluída.', 'alerta',
      [['Ver minhas carteiras', '10-minhas-carteiras.html'], ['Ir para carteira atual', '08-dashboard.html']]);
    return;
  }

  var perfilBase = salva ? salva.perfil : u.perfil;
  var objetivoBase = salva ? salva.objetivo : u.objetivo;

  if (!perfilBase) {
    mostrarEstado('Você ainda não tem uma carteira. Responda o questionário para descobrirmos o seu perfil.', 'info',
      [['Responder o questionário', '04-questionario.html']]);
    return;
  }
  if (!objetivoBase) {
    mostrarEstado('Falta definir o seu objetivo para montarmos a carteira.', 'info',
      [['Definir objetivo', '06-objetivo.html']]);
    return;
  }

  try {
    var CORES = ['#ff7a00', '#ffc27a', '#ffffff', '#8c8c8c', '#b34700'];
    var M = Regras.moeda;
    var o = objetivoBase;
    var cart = (salva && salva.carteira) ? salva.carteira : Regras.gerarCarteira(perfilBase.classe, o.aporte, o.prazo);

    function el(id) { return document.getElementById(id); }
    function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

    // Indicadores
    el('k-perfil').textContent = perfilBase.classe;
    el('k-objetivo').textContent = o.objetivo;
    el('k-aporte').textContent = M(o.aporte);
    el('k-prazo').textContent = o.prazo + (o.prazo === 1 ? ' mês' : ' meses');
    var FEM = { Conservador: 'Conservadora', Moderado: 'Moderada', Arrojado: 'Arrojada' };
    el('d-centro').textContent = FEM[cart.perfilUsado];

    // Gráfico de rosca (SVG): circunferência = 100, então cada % vira 1 unidade de traço.
    var svg = '', acumulado = 0;
    cart.itens.forEach(function (it, i) {
      if (it.percentual > 0) {
        var traco = Math.max(it.percentual - 0.6, 0.1);
        svg += '<circle class="seg" data-i="' + i + '" cx="21" cy="21" r="15.9155" stroke="' + CORES[i] +
          '" stroke-dasharray="' + traco + ' ' + (100 - traco) + '" stroke-dashoffset="' + (-acumulado) + '"/>';
      }
      acumulado += it.percentual;
    });
    el('d-svg').innerHTML = svg;
    el('donut').setAttribute('aria-label', 'Gráfico de rosca: ' +
      cart.itens.map(function (it) { return it.percentual + '% ' + it.classe; }).join(', '));

    // Tabela
    var linhas = cart.itens.map(function (it, i) {
      // RNF01: botão "?" com a dica curta da classe (mouse, teclado ou toque; Esc fecha)
      var dica = Regras.DICAS[it.classe];
      var botaoDica = dica ? ' <button type="button" class="termo" aria-label="O que é ' + esc(it.classe) + '?"' +
        ' aria-describedby="dica-' + i + '" aria-expanded="false" data-dica="' + i + '">?</button>' +
        '<span class="dica-termo" id="dica-' + i + '" hidden>' + esc(dica) + '</span>' : '';
      return '<tr data-i="' + i + '" tabindex="0"><td><span class="sw" style="background:' + CORES[i] + '"></span>' +
        esc(it.classe) + botaoDica + '</td><td class="n">' + it.percentual + '%</td><td class="n">' + M(it.valor) + '</td></tr>';
    }).join('');
    var totalPct = cart.itens.reduce(function (s, it) { return s + it.percentual; }, 0);
    var totalVal = cart.itens.reduce(function (s, it) { return s + Math.round(it.valor * 100); }, 0) / 100;
    linhas += '<tr><th>Total</th><th class="n">' + totalPct + '%</th><th class="n">' + M(totalVal) + '</th></tr>';
    el('t-corpo').innerHTML = linhas;

    // RNF01: dicas dos termos. Abrem ao passar o mouse ou focar; um toque/clique fixa; Esc fecha todas.
    document.querySelectorAll('.termo').forEach(function (b) {
      var caixa = el('dica-' + b.dataset.dica);
      var fixa = false;
      function mostrar(sim) { caixa.hidden = !sim; b.setAttribute('aria-expanded', sim ? 'true' : 'false'); }
      b.addEventListener('mouseenter', function () { mostrar(true); });
      b.addEventListener('mouseleave', function () { if (!fixa) mostrar(false); });
      b.addEventListener('focus', function () { mostrar(true); });
      b.addEventListener('blur', function () { fixa = false; mostrar(false); });
      b.addEventListener('click', function () { fixa = !fixa; mostrar(fixa); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { fixa = false; mostrar(false); ev.stopPropagation(); }
      });
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      document.querySelectorAll('.termo').forEach(function (b) {
        el('dica-' + b.dataset.dica).hidden = true; b.setAttribute('aria-expanded', 'false');
      });
    });

    // Como as regras chegaram a esta carteira
    var prazoTxt = o.prazo + (o.prazo === 1 ? ' mês' : ' meses');
    var regra = 'Pontuação ' + perfilBase.pontos + ' (' + perfilBase.classe + ') e prazo de ' + prazoTxt + ': ';
    if (!cart.ajustadoPeloPrazo) regra += 'vale a carteira do perfil calculado.';
    else regra += 'como o prazo é curto, usamos a carteira ' + FEM[cart.perfilUsado] +
      ' (menos de 24 meses: Conservadora; de 24 a 60 meses: no máximo Moderada).';
    el('regra').textContent = regra;

    // Realce entre tabela e gráfico
    var donut = el('donut');
    var itens = document.querySelectorAll('[data-i]');
    function on(i) { donut.classList.add('dim'); itens.forEach(function (e) { e.classList.toggle('hl', e.dataset.i === i); }); }
    function off() { donut.classList.remove('dim'); itens.forEach(function (e) { e.classList.remove('hl'); }); }
    itens.forEach(function (e) {
      e.addEventListener('mouseenter', function () { on(e.dataset.i); }); e.addEventListener('mouseleave', off);
      e.addEventListener('focus', function () { on(e.dataset.i); }); e.addEventListener('blur', off);
    });

    // Link de explicação leva o id se for carteira salva
    var btnExplicacao = el('btn-explicacao');
    if (btnExplicacao && salva) btnExplicacao.href = '09-explicacao.html?carteira=' + encodeURIComponent(salva.id);

    // RF08: data da carteira (aparece na tela, no PDF impresso e no CSV)
    var dataCarteira = salva ? salva.data : new Date().toISOString();
    el('data-geracao').textContent = (salva ? 'Salva em ' : 'Gerada em ') + Regras.formatarData(dataCarteira);

    // RF08: salvar carteira com o nome que a pessoa escolher (o objetivo vem como sugestão)
    var btnSalvar = el('btn-salvar');
    var campoNome = el('nome-carteira');
    var blocoSalvar = el('bloco-salvar');
    // Nome da carteira: na tela só para carteira salva; no PDF sempre (com o nome digitado no campo)
    var nomeExib = el('nome-exib');
    function mostrarNome(nome) { nomeExib.textContent = 'Carteira: ' + nome; }
    if (salva) {
      blocoSalvar.hidden = true;
      mostrarNome(salva.nome);
      nomeExib.classList.remove('so-impressao');
    } else {
      campoNome.value = o.objetivo;
      mostrarNome(o.objetivo);
      campoNome.addEventListener('input', function () { mostrarNome(campoNome.value.trim() || o.objetivo); });
    }
    if (btnSalvar) {
      if (salva) {
        btnSalvar.textContent = 'Carteira salva';
        btnSalvar.disabled = true;
      } else {
        btnSalvar.addEventListener('click', function () {
          var nome = campoNome.value.trim();
          if (!nome) {
            avisoAcao.className = 'alerta';
            avisoAcao.setAttribute('role', 'alert');
            avisoAcao.textContent = 'Dê um nome à carteira para salvar.';
            avisoAcao.hidden = false;
            campoNome.setAttribute('aria-invalid', 'true');
            campoNome.focus();
            return;
          }
          campoNome.removeAttribute('aria-invalid');
          try {
            var criada = Dados.salvarCarteira({
              nome: nome,
              perfil: perfilBase,
              objetivo: o,
              carteira: cart
            });
            avisoAcao.className = 'info';
            avisoAcao.setAttribute('role', 'status');
            avisoAcao.textContent = 'Carteira "' + criada.nome + '" salva em Minhas carteiras.';
            avisoAcao.hidden = false;
            btnSalvar.textContent = 'Salva';
            btnSalvar.disabled = true;
            campoNome.readOnly = true;
          } catch (err) {
            avisoAcao.className = 'alerta';
            avisoAcao.setAttribute('role', 'alert');
            avisoAcao.textContent = 'Não foi possível salvar a carteira. Verifique o armazenamento do navegador.';
            avisoAcao.hidden = false;
          }
        });
      }
    }

    // RF08: exportar CSV
    var btnCsv = el('btn-csv');
    if (btnCsv) {
      btnCsv.addEventListener('click', function () {
        var nomeCsv = salva ? salva.nome : (campoNome.value.trim() || o.objetivo);
        var csv = Regras.carteiraParaCSV({
          nome: nomeCsv,
          data: dataCarteira,
          objetivo: o.objetivo,
          perfilCalculado: perfilBase.classe,
          perfilUsado: cart.perfilUsado,
          aporte: o.aporte,
          prazo: o.prazo,
          itens: cart.itens
        });
        var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'carteira-' + nomeCsv.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    // RF08: imprimir / salvar em PDF
    var btnPdf = el('btn-pdf');
    if (btnPdf) {
      btnPdf.addEventListener('click', function () { window.print(); });
    }

    estado.hidden = true;
    corpo.hidden = false;
  } catch (e) {
    mostrarEstado('Não foi possível montar a sua carteira. Tente de novo ou refaça o questionário.', 'alerta',
      [['Tentar de novo', '08-dashboard.html'], ['Refazer questionário', '04-questionario.html']]);
  }
})();
