# Guia do Investidor (v1.0)

Aplicação web educacional que identifica o perfil do investidor por um questionário curto e sugere, por regras determinísticas, uma carteira diversificada por classe de ativo (soma sempre 100%), exibida em dashboard interativo com explicação, salvamento, histórico e exportação. **Conteúdo educacional; não é recomendação de investimento.**

Disciplina: Desenvolvimento de Sistemas Web (EECP0036) · UFMA · 2026.2 · Prof. Renan Sousa Freire

## Equipe GuiaInvest

- André Moura Lima
- Arthur Sampaio Pereira
- Luã Coimbra Santiago Saunders
- Keven Gustavo dos Santos Gomes
- Josean Silva Lima
- Ítalo Matheus Rodrigues Sousa

## Site publicado

O site é publicado com HTTPS no GitHub Pages a cada push na `main`, depois que os testes passam (`.github/workflows/publicar.yml`):

**https://andremoural.github.io/Guia_do_investidor/**

## Como rodar

Não precisa instalar dependências nem configurar banco de dados.

1. Baixe ou clone o repositório:
   ```bash
   git clone https://github.com/AndreMouraL/Guia_do_investidor.git
   ```
2. Abra `codigo/index.html` no navegador (Chrome, Edge ou Firefox) — ou sirva a pasta `codigo/` com qualquer servidor estático (ex.: `npx serve codigo` ou `python3 -m http.server -d codigo 8000`).
3. Clique em **Criar conta**, responda o questionário de 8 perguntas, informe seu objetivo, aporte e prazo e explore a carteira no dashboard.

### Testes automatizados das regras de negócio

[![Testes](https://github.com/AndreMouraL/Guia_do_investidor/actions/workflows/testes.yml/badge.svg)](https://github.com/AndreMouraL/Guia_do_investidor/actions/workflows/testes.yml)

Os testes rodam sozinhos no GitHub Actions a cada push e a cada pull request (`.github/workflows/testes.yml`), que também mede a cobertura do módulo de regras (`codigo/js/regras.js`) e falha se ela ficar abaixo de 80%. Para rodar na sua máquina, só é preciso ter o Node.js instalado (usa o módulo nativo `assert`):

```bash
node testes/regras.test.js
```

Para ver a cobertura (Node.js 22 ou mais recente):

```bash
node --test --experimental-test-coverage --test-coverage-include=codigo/js/regras.js testes/regras.test.js
```

## Arquitetura, dados e API externa

- **Persistência local (`localStorage`):** os dados do usuário (contas, perfis, histórico de perfis, objetivos e carteiras salvas) ficam armazenados no navegador do próprio usuário nas chaves `gi_usuarios` e `gi_sessao` (`sessionStorage` guarda o andamento temporário do questionário por e-mail em `gi_respostas_<email>`).
  - **Justificativa:** por ser uma aplicação web educacional sem custódia financeira, o armazenamento local elimina custos de infraestrutura, simplifica a privacidade (nenhum dado pessoal sai do dispositivo do usuário) e permite execução offline imediata.
  - **Segurança:** a senha nunca é gravada em texto puro; é armazenada como resumo **SHA-256** (`crypto.subtle.digest` com fallback em JavaScript puro para contextos sem HTTPS/WebCrypto). Nenhuma chave secreta existe no código ou no histórico do repositório.
  - Para apagar os dados manualmente: *DevTools → Aplicativo → Armazenamento local → limpar*, ou usar a opção **Excluir minha conta** em *Minha conta*.
- **Consumo de API pública (`fetch` com `async/await`):** na tela de **Explicação da carteira** (`codigo/09-explicacao.html` / `js/explicacao.js`), o sistema consulta a API pública oficial do **Banco Central do Brasil** (série SGS 432 — Taxa Selic meta, sem necessidade de chave de API) usando `fetch` com `AbortController` (timeout de 8 s). Todos os dados retornados são inseridos exclusivamente via `textContent`. Em caso de falha de rede, timeout ou erro HTTP (`!resp.ok`), a interface exibe alerta acessível (`role="alert"`) com botão **"Tentar novamente"** e mantém a explicação educacional padrão funcionando.

## Requisitos atendidos na v1.0

Todos os requisitos essenciais (100%) e complementares do PRD funcionam no código entregue:

- **RF01:** Cadastro, login e encerramento de sessão; quem abre uma tela interna sem estar logado vai ao login com o aviso "Entre na sua conta para continuar." e, depois de entrar, volta para a tela que tinha pedido (`01-login.html`, `02-cadastro.html`, `js/auth.js`, `js/dados.js`).
- **RF02:** Questionário de perfil com 8 perguntas, navegação anterior/próxima e glossário (`04-questionario.html`, `js/questionario.js`).
- **RF03:** Cálculo determinístico do perfil (Conservador, Moderado, Arrojado) e faixas de pontuação (`05-resultado-perfil.html`, `js/resultado.js`, `js/regras.js`).
- **RF04:** Cadastro de objetivo, aporte mensal e prazo com validação e dica dinâmica de prazo (`06-objetivo.html`, `js/objetivo.js`).
- **RF05:** Geração determinística da carteira com ajuste por prazo (< 24 meses Conservadora; 24 a 60 meses até Moderada; > 60 meses perfil calculado) e arredondamento de centavos na maior classe (`js/regras.js`).
- **RF06:** Dashboard com indicadores, gráfico de rosca SVG acessível e tabela interativa sincronizada por mouse e teclado (`08-dashboard.html`, `js/dashboard.js`).
- **RF07:** Botão "Explicar minha carteira" no dashboard, com explicação educacional da carteira, consulta `fetch` à taxa Selic (BCB) e fallback em caso de falha de rede/API (`09-explicacao.html`, `js/explicacao.js`).
- **RF08 / RF09 / RF10:** Salvar carteiras com o nome escolhido pelo usuário, listar da mais recente para a mais antiga, reabrir, exportar em CSV e imprimir/PDF (ambos com nome, data, perfil, classes, percentuais e aviso educacional) e excluir com confirmação (`10-minhas-carteiras.html`, `12-excluir-carteira.html`, `js/carteiras.js`).
- **RF11:** Refazer questionário preservando o histórico de perfis (`js/questionario.js`, `10-minhas-carteiras.html`).
- **RF12:** Gerenciar conta (alterar nome e senha opcional) e excluir conta com confirmação (`11-minha-conta.html`, `13-excluir-conta.html`, `js/conta.js`).
- **RF13:** Aviso educacional visível em todas as telas.

## Acessibilidade e responsividade

- Contraste de texto ≥ 4,5:1 (WCAG AA) conferido em todas as combinações de cor.
- Todos os campos associados a `<label>`, imagens com `alt` adequado e mensagens de erro/status com `role="alert"` / `role="status"` e `aria-describedby`.
- Navegação completa por teclado, foco visível (`#FFD166`), atalho **"Pular para o conteúdo"** com `<main id="conteudo" tabindex="-1">` em todas as telas.
- Layout responsivo testado em desktop e celular (360 px), sem rolagem horizontal.
- Termos técnicos com dica curta: cada classe de ativo do dashboard tem um botão "?" que mostra uma explicação ao passar o mouse, ao receber foco pelo teclado ou ao tocar, e fecha com Esc.

## Estrutura de pastas

```text
codigo/
  index.html                 página inicial pública (RF01, RF13)
  01-login.html              login (RF01)
  02-cadastro.html           cadastro (RF01)
  04-questionario.html       questionário de perfil (RF02, RF03)
  05-resultado-perfil.html   resultado do perfil (RF03)
  06-objetivo.html           objetivo, aporte e prazo (RF04)
  08-dashboard.html          carteira sugerida, salvar e exportar (RF05, RF06, RF08, RF09, RF13)
  09-explicacao.html         explicação educacional + fetch Selic/BCB (RF07, RF13)
  10-minhas-carteiras.html   carteiras salvas e histórico de perfis (RF08–RF11)
  11-minha-conta.html        alterar nome/senha (RF12)
  12-excluir-carteira.html   confirmar exclusão de carteira (RF10)
  13-excluir-conta.html      confirmar exclusão da conta (RF12)
  app.js                     comportamentos comuns (mostrar senha, sair, erros de formulário)
  style.css                  estilos responsivos, acessíveis e impressão
  js/regras.js               regras de negócio puras e exportação CSV
  js/dados.js                persistência em localStorage, sessão e SHA-256
  js/auth.js                 lógica de login e cadastro
  js/questionario.js         lógica do questionário e salvamento de perfil
  js/resultado.js            lógica do resultado do perfil
  js/objetivo.js             lógica de objetivo, aporte e prazo
  js/dashboard.js            lógica do dashboard, gráfico SVG, salvar e exportar
  js/explicacao.js           lógica da explicação e fetch da taxa Selic (BCB)
  js/carteiras.js            lógica de listagem, histórico, CSV e exclusão de carteiras
  js/conta.js                lógica de atualização e exclusão de conta
testes/regras.test.js        testes automatizados das regras de negócio (Node.js)
docs/                        relatórios das sprints (S1, S2, S3)
```

## Uso de IA

A equipe utilizou ferramentas de IA (Claude, ChatGPT e Antigravity/Gemini) como apoio na geração do protótipo inicial (S1), implementação e refatoração do JavaScript, melhorias de acessibilidade/estados de tela e testes automatizados. Todo código sugerido foi revisado, ajustado e validado pela equipe nos navegadores e via `node testes/regras.test.js`, garantindo aderência ao PRD e domínio técnico por cada integrante.
