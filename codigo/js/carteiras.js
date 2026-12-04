/*
 * Guia do Investidor — v1.0
 * carteiras.js: telas 10 (Minhas carteiras) e 12 (Confirmar exclusão de carteira).
 *   RF08 — exibe carteiras salvas
 *   RF09 — abrir, exportar CSV e imprimir/PDF
 *   RF10 — excluir carteira com confirmação
 *   RF11 — exibir histórico de perfis ao refazer o questionário
 */
(function () {
  'use strict';
  var u = Dados.exigirLogin();
  if (!u) return;

  function formatarData(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR');
  }

  function baixarCSV(c) {
    var csv = Regras.carteiraParaCSV({
      nome: c.nome,
      data: c.data,
      objetivo: c.objetivo ? c.objetivo.objetivo : c.nome,
      perfilCalculado: c.perfil ? c.perfil.classe : '—',
      perfilUsado: c.carteira ? c.carteira.perfilUsado : '—',
      aporte: c.objetivo ? c.objetivo.aporte : 0,
      prazo: c.objetivo ? c.objetivo.prazo : 0,
      itens: c.carteira ? c.carteira.itens : []
    });
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'carteira-' + String(c.nome || 'salva').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // Tela 10: Minhas carteiras
  var corpoLista = document.getElementById('lista-carteiras');
  if (corpoLista) {
    var estado = document.getElementById('cart-estado');
    var tabelaWrap = document.getElementById('cart-tabela-wrap');
    var lista = Dados.listarCarteiras();

    if (!lista.length) {
      estado.className = 'info';
      estado.setAttribute('role', 'status');
      estado.textContent = 'Você ainda não salvou nenhuma carteira. Gere sua carteira no dashboard e clique em "Salvar carteira".';
      estado.hidden = false;
      tabelaWrap.hidden = true;
    } else {
      estado.hidden = true;
      tabelaWrap.hidden = false;
      corpoLista.textContent = '';

      lista.forEach(function (c) {
        var tr = document.createElement('tr');

        var tdNome = document.createElement('td');
        tdNome.textContent = c.nome || 'Carteira';
        tr.appendChild(tdNome);

        var tdData = document.createElement('td');
        tdData.textContent = formatarData(c.data);
        tr.appendChild(tdData);

        var tdPerfil = document.createElement('td');
        tdPerfil.textContent = c.perfil ? c.perfil.classe : '—';
        tr.appendChild(tdPerfil);

        var tdAcoes = document.createElement('td');

        var linkAbrir = document.createElement('a');
        linkAbrir.href = '08-dashboard.html?carteira=' + encodeURIComponent(c.id);
        linkAbrir.textContent = 'Abrir';
        tdAcoes.appendChild(linkAbrir);

        tdAcoes.appendChild(document.createTextNode(' · '));

        var btnCsv = document.createElement('button');
        btnCsv.type = 'button';
        btnCsv.className = 'link-acao';
        btnCsv.textContent = 'CSV';
        btnCsv.addEventListener('click', function () { baixarCSV(c); });
        tdAcoes.appendChild(btnCsv);

        tdAcoes.appendChild(document.createTextNode(' · '));

        var linkExcluir = document.createElement('a');
        linkExcluir.href = '12-excluir-carteira.html?id=' + encodeURIComponent(c.id);
        linkExcluir.textContent = 'Excluir';
        tdAcoes.appendChild(linkExcluir);

        tr.appendChild(tdAcoes);
        corpoLista.appendChild(tr);
      });
    }

    // RF11: Histórico de perfis
    var histSec = document.getElementById('hist-perfis-sec');
    var histLista = document.getElementById('hist-perfis-lista');
    var hist = Array.isArray(u.historicoPerfis) ? u.historicoPerfis : [];
    if (histSec && histLista && hist.length) {
      histLista.textContent = '';
      hist.forEach(function (h) {
        var li = document.createElement('li');
        li.textContent = formatarData(h.data) + ' — ' + h.classe + ' (' + h.pontos + ' de 32 pontos)';
        histLista.appendChild(li);
      });
      histSec.hidden = false;
    }
  }

  // Tela 12: Confirmar exclusão de carteira
  var formExcluir = document.getElementById('excluir-carteira-card');
  if (formExcluir) {
    var params = new URLSearchParams(location.search);
    var id = params.get('id');
    var alvo = id ? Dados.buscarCarteira(id) : null;
    var msg = document.getElementById('excluir-msg');
    var btnConfirmar = document.getElementById('btn-confirmar-exclusao');

    if (!alvo) {
      msg.textContent = 'Carteira não encontrada ou já excluída.';
      btnConfirmar.hidden = true;
      return;
    }

    msg.textContent = 'A carteira "' + alvo.nome + '" será excluída permanentemente e não poderá ser recuperada.';
    btnConfirmar.addEventListener('click', function () {
      try {
        Dados.excluirCarteira(alvo.id);
        location.href = '10-minhas-carteiras.html';
      } catch (e) {
        msg.textContent = 'Não foi possível excluir a carteira. Verifique o armazenamento do navegador e tente novamente.';
      }
    });
  }
})();
