# Controle Financeiro Pessoal

Aplicação web local de **Controle Financeiro Pessoal** desenvolvida no curso **Harness Engineering**.

O projeto foi construído de forma guiada por especificações, utilizando HTML5, CSS3 e JavaScript Vanilla (ES6+), com persistência exclusiva em `localStorage`, sem backend e sem dependências externas.

## Funcionalidades

- **Cadastro de transações:** registre receitas e despesas com descrição (até 80 caracteres), valor positivo em reais (`R$`), categoria e data.
- **Validação com feedback imediato:** impede o cadastro de descrições vazias ou valores menores ou iguais a zero, exibindo mensagens claras.
- **Categorias dinâmicas:** ao alternar entre **Receita** e **Despesa**, o seletor de categorias é atualizado automaticamente:
  - **Receitas:** Salário, Freelance, Investimentos, Outras Receitas.
  - **Despesas:** Alimentação, Moradia, Transporte, Saúde, Lazer, Educação, Outras Despesas.
- **Resumo financeiro em 4 cartões:**
  - `Saldo Total`: acumulado geral de todas as receitas menos todas as despesas, independente do mês filtrado.
  - `Receitas do Mês`, `Despesas do Mês` e `Saldo do Mês`: calculados conforme o mês/ano selecionado no cabeçalho.
- **Histórico mensal:** lista os lançamentos do período selecionado da data mais recente para a mais antiga, com exclusão individual, recálculo imediato dos totais e estado vazio amigável quando não há registros.
- **Persistência local:** os dados são salvos automaticamente no navegador (`localStorage`, chave `pft_transactions_v1`) e permanecem disponíveis após recarregar a página.
- **Interface responsiva:** tema escuro de alto contraste com números tabulares (`tabular-nums`), layout em duas colunas no desktop e coluna única em telas menores (até `375px`), sem rolagem horizontal.

## Estrutura do Projeto

```text
personal-fin/
├── index.html   # Estrutura semântica da interface
├── styles.css   # Estilização, variáveis CSS do tema escuro e responsividade
├── app.js       # Estado, persistência, cálculos puros, renderização e eventos
└── README.md    # Documentação do projeto
```

### Camadas em `app.js`

1. **Constantes e Configuração:** chave do `localStorage` (`pft_transactions_v1`) e listas imutáveis de categorias.
2. **Camada de Persistência:** funções `loadTransactions()` (com `try/catch` e fallback seguro) e `saveTransactions()`.
3. **Camada de Domínio e Cálculos:** funções puras para saldo total, resumo mensal, filtragem, ordenação e validação.
4. **Camada de Renderização no DOM:** atualização dos cartões de resumo, categorias, histórico e formatação monetária com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
5. **Inicialização e Eventos:** listeners de envio do formulário, troca de tipo, filtro de mês e exclusão de transações.

## Tecnologias Utilizadas

- **HTML5** semântico
- **CSS3** (Flexbox, CSS Grid e variáveis CSS)
- **JavaScript Vanilla (ES6+)**
- **`window.localStorage`**

> Sem frameworks, sem build step, sem CDN e sem servidor obrigatório.

## Como Executar

1. Clone ou baixe este repositório.
2. Abra o arquivo `index.html` diretamente no navegador (duplo clique), mesmo offline.

---

Projeto desenvolvido como exercício prático no curso **[Harness Engineering](https://fabiosantina.com.br/)**.
