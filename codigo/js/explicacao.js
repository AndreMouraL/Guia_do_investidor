/*
 * Guia do Investidor — v1.0
 * explicacao.js: tela 09. RF07 — explicação educacional da carteira.
 *
 * - Os percentuais são sempre os das regras determinísticas (nunca alterados pela explicação).
 * - Busca a taxa Selic atual na API pública do Banco Central do Brasil (SGS série 432, sem chave)
 *   usando fetch + async/await + AbortController (timeout de 8s).
 * - Todo dado externo da API é exibido exclusivamente com textContent.
 * - Trata carregando, sucesso, resposta HTTP inválida (!resp.ok) e erro de rede/timeout (catch),
 *   mantendo a explicação padrão do perfil disponível mesmo offline.
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  var estado = document.getElementById('exp-estado');
  var estadoAcoes = document.getElementById('exp-estado-acoes');
  var corpo = document.getElementById('exp-corpo');

  function mostrarEstado(texto, tipo, botoes) {
    estado.textContent = texto;
    estado.className = tipo;
    estado.setAttribute('role', tipo === 'alerta' ? 'alert' : 'status');
    estado.hidden = false;
    estadoAcoes.textContent = '';
    botoes.forEach(function (b) {
      var a = document.createElement('a');
      a.className = 'btn';
      a.href = b[1];
      a.textContent = b[0];
      estadoAcoes.appendChild(a);
    });
    estadoAcoes.hidden = false;
  }

  var params = new URLSearchParams(location.search);
  var idSalva = params.get('carteira');
  var salva = idSalva ? Dados.buscarCarteira(idSalva) : null;

  if (idSalva && !salva) {
    mostrarEstado('A carteira solicitada não foi encontrada.', 'alerta',
      [['Ver minhas carteiras', '10-minhas-carteiras.html'], ['Ir para minha carteira', '08-dashboard.html']]);
    return;
  }

  var perfilBase = salva ? salva.perfil : u.perfil;
  var objetivoBase = salva ? salva.objetivo : u.objetivo;

  if (!perfilBase) {
    mostrarEstado('Você ainda não tem um perfil calculado. Responda o questionário primeiro.', 'info',
      [['Responder o questionário', '04-questionario.html']]);
    return;
  }
  if (!objetivoBase) {
    mostrarEstado('Informe o seu objetivo antes de ver a explicação da carteira.', 'info',
      [['Definir objetivo', '06-objetivo.html']]);
    return;
  }

  var TEXTOS_PERFIL = {
    Conservador: 'Esta alocação prioriza estabilidade e liquidez. A maior parte fica em renda fixa pós-fixada e atrelada à inflação, reduzindo oscilações no curto e médio prazo, enquanto uma parcela pequena em renda variável ajuda a diversificar.',
    Moderado: 'Esta alocação equilibra segurança e crescimento. Mais da metade fica em renda fixa para dar previsibilidade, enquanto fundos imobiliários, ações brasileiras e investimentos no exterior ampliam o potencial de retorno no médio e longo prazo.',
    Arrojado: 'Esta alocação busca maior potencial de crescimento no longo prazo. A parcela principal está em ativos que oscilam mais (ações brasileiras, fundos imobiliários e exterior), mantendo ainda uma base de renda fixa para reserva e equilíbrio.'
  };

  try {
    var cart = (salva && salva.carteira)
      ? salva.carteira
      : Regras.gerarCarteira(perfilBase.classe, objetivoBase.aporte, objetivoBase.prazo);

    document.getElementById('exp-perfil').textContent = perfilBase.classe;
    document.getElementById('exp-aplicado').textContent = cart.perfilUsado;
    document.getElementById('exp-texto').textContent = TEXTOS_PERFIL[cart.perfilUsado] || '';

    var notaPrazo = document.getElementById('exp-prazo');
    if (cart.ajustadoPeloPrazo) {
      notaPrazo.textContent = 'Ajuste pelo prazo: seu perfil calculado é ' + perfilBase.classe +
        ', mas como o prazo informado é de ' + objetivoBase.prazo +
        (objetivoBase.prazo === 1 ? ' mês' : ' meses') +
        ', aplicamos a carteira ' + cart.perfilUsado + ' para reduzir risco de oscilação perto do resgate.';
      notaPrazo.hidden = false;
    }

    var lista = document.getElementById('exp-lista');
    lista.textContent = '';
    cart.itens.forEach(function (it, i) {
      var li = document.createElement('li');
      var strong = document.createElement('strong');
      strong.textContent = it.classe + ': ';
      li.appendChild(strong);
      li.appendChild(document.createTextNode(it.percentual + '% (' + Regras.moeda(it.valor) + ')'));
      // RNF01: botão "?" com a dica curta da classe (mesmo comportamento do dashboard)
      var dica = Regras.DICAS && Regras.DICAS[it.classe];
      if (dica) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'termo';
        b.textContent = '?';
        b.dataset.dica = i;
        b.setAttribute('aria-label', 'O que é ' + it.classe + '?');
        b.setAttribute('aria-describedby', 'dica-' + i);
        b.setAttribute('aria-expanded', 'false');
        var caixa = document.createElement('span');
        caixa.className = 'dica-termo';
        caixa.id = 'dica-' + i;
        caixa.hidden = true;
        caixa.textContent = dica;
        li.appendChild(b);
        li.appendChild(caixa);
      }
      lista.appendChild(li);
    });
    UI.ativarDicas(lista);

    var btnVoltar = document.getElementById('btn-voltar-dash');
    if (btnVoltar && salva) btnVoltar.href = '08-dashboard.html?carteira=' + encodeURIComponent(salva.id);

    estado.hidden = true;
    corpo.hidden = false;
  } catch (e) {
    mostrarEstado('Não foi possível gerar a explicação da carteira.', 'alerta',
      [['Voltar ao dashboard', '08-dashboard.html']]);
    return;
  }

  // Fetch real (API pública do Banco Central do Brasil — Taxa Selic meta, sem chave)
  var URL_SELIC = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json';
  var apiBox = document.getElementById('api-selic');
  var apiTexto = document.getElementById('api-selic-texto');
  var btnRecarregarApi = document.getElementById('btn-recarregar-api');

  async function carregarSelic() {
    apiBox.className = 'info';
    apiBox.setAttribute('role', 'status');
    apiTexto.textContent = 'Consultando a taxa Selic atual no Banco Central do Brasil...';
    btnRecarregarApi.hidden = true;

    var controlador = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controlador ? setTimeout(function () { controlador.abort(); }, 8000) : null;

    try {
      var resp = await fetch(URL_SELIC, controlador ? { signal: controlador.signal } : undefined);
      if (timer) clearTimeout(timer);

      if (!resp.ok) {
        throw new Error('HTTP ' + resp.status);
      }
      var dados = await resp.json();
      if (!Array.isArray(dados) || !dados.length || !dados[0].valor) {
        throw new Error('Resposta vazia da API');
      }

      var valor = String(dados[0].valor).replace('.', ',');
      var dataRef = String(dados[0].data || '');
      apiBox.className = 'info';
      apiBox.setAttribute('role', 'status');
      apiTexto.textContent = 'Referência atual (Banco Central do Brasil, ' + dataRef + '): taxa Selic meta em ' +
        valor + '% ao ano. A parcela de renda fixa pós-fixada da sua carteira acompanha de perto essa taxa.';
    } catch (err) {
      if (timer) clearTimeout(timer);
      apiBox.className = 'alerta';
      apiBox.setAttribute('role', 'alert');
      apiTexto.textContent = 'Não foi possível consultar a taxa Selic online (sem internet, tempo esgotado ou indisponibilidade da API do Banco Central). A explicação padrão do seu perfil acima continua válida e os percentuais da carteira não mudam.';
      btnRecarregarApi.hidden = false;
    }
  }

  btnRecarregarApi.addEventListener('click', carregarSelic);
  carregarSelic();
})();
