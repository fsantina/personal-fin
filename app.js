(() => {
  'use strict';

  /* ==========================================================================
     1. Constantes e Configuração
     ========================================================================== */
  const STORAGE_KEY = 'pft_transactions_v1';
  const MAX_DESCRIPTION_LENGTH = 80;

  const CATEGORIES = Object.freeze({
    income: Object.freeze([
      'Salário',
      'Freelance',
      'Investimentos',
      'Outras Receitas',
    ]),
    expense: Object.freeze([
      'Alimentação',
      'Moradia',
      'Transporte',
      'Saúde',
      'Lazer',
      'Educação',
      'Outras Despesas',
    ]),
  });

  const MONTH_NAMES = Object.freeze([
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ]);

  const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  /* ==========================================================================
     2. Camada de Persistência
     ========================================================================== */
  function isValidTransaction(item) {
    if (!item || typeof item !== 'object') return false;
    if (item.type !== 'income' && item.type !== 'expense') return false;
    if (typeof item.id !== 'string' || item.id.trim() === '') return false;
    if (typeof item.description !== 'string' || item.description.trim() === '') return false;
    if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) return false;
    if (typeof item.category !== 'string' || !CATEGORIES[item.type].includes(item.category)) return false;
    if (typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return false;
    return true;
  }

  function loadTransactions() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidTransaction).map((item) => ({
        id: item.id,
        type: item.type,
        description: item.description.trim(),
        amount: item.amount,
        category: item.category,
        date: item.date,
      }));
    } catch {
      return [];
    }
  }

  function saveTransactions(transactions) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }

  /* ==========================================================================
     3. Camada de Domínio e Cálculos (Funções Puras)
     ========================================================================== */
  function getTodayISO(referenceDate = new Date()) {
    const year = referenceDate.getFullYear();
    const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
    const day = String(referenceDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getCurrentMonthISO(referenceDate = new Date()) {
    return getTodayISO(referenceDate).slice(0, 7);
  }

  function generateTransactionId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function calculateTotalBalance(transactions) {
    const cents = transactions.reduce((sum, tx) => {
      const txCents = Math.round(tx.amount * 100);
      return tx.type === 'income' ? sum + txCents : sum - txCents;
    }, 0);
    return cents / 100;
  }

  function filterTransactionsByMonth(transactions, monthKey) {
    if (!monthKey) return [];
    return transactions.filter((tx) => tx.date.startsWith(monthKey));
  }

  function sortTransactionsDesc(transactions) {
    return [...transactions].sort((a, b) => {
      if (b.date !== a.date) {
        return b.date.localeCompare(a.date);
      }
      return b.id.localeCompare(a.id);
    });
  }

  function calculateMonthlySummary(transactions, monthKey) {
    const monthly = filterTransactionsByMonth(transactions, monthKey);
    let incomeCents = 0;
    let expenseCents = 0;

    for (const tx of monthly) {
      const txCents = Math.round(tx.amount * 100);
      if (tx.type === 'income') {
        incomeCents += txCents;
      } else {
        expenseCents += txCents;
      }
    }

    return {
      income: incomeCents / 100,
      expense: expenseCents / 100,
      balance: (incomeCents - expenseCents) / 100,
      transactions: sortTransactionsDesc(monthly),
    };
  }

  function validateTransactionInput({ type, description, amountRaw, category, date }) {
    if (type !== 'income' && type !== 'expense') {
      return { valid: false, error: 'Selecione um tipo válido (Receita ou Despesa).' };
    }

    const cleanDescription = String(description || '').trim();
    if (!cleanDescription) {
      return { valid: false, error: 'Informe uma descrição para a transação.' };
    }
    if (cleanDescription.length > MAX_DESCRIPTION_LENGTH) {
      return {
        valid: false,
        error: `A descrição deve ter no máximo ${MAX_DESCRIPTION_LENGTH} caracteres.`,
      };
    }

    const normalizedAmount = String(amountRaw || '').trim().replace(',', '.');
    const parsedAmount = Number(normalizedAmount);
    if (!normalizedAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return { valid: false, error: 'Informe um valor positivo maior que zero.' };
    }
    const roundedAmount = Math.round(parsedAmount * 100) / 100;
    if (roundedAmount <= 0) {
      return { valid: false, error: 'Informe um valor positivo maior que zero.' };
    }

    if (!CATEGORIES[type].includes(category)) {
      return { valid: false, error: 'Selecione uma categoria compatível com o tipo.' };
    }

    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { valid: false, error: 'Informe uma data válida.' };
    }

    return {
      valid: true,
      transaction: {
        id: generateTransactionId(),
        type,
        description: cleanDescription,
        amount: roundedAmount,
        category,
        date,
      },
    };
  }

  /* ==========================================================================
     4. Camada de Renderização no DOM
     ========================================================================== */
  function formatCurrency(value) {
    const safeValue = Object.is(value, -0) ? 0 : value;
    return BRL_FORMATTER.format(safeValue);
  }

  function formatDisplayDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  }

  function formatMonthLabel(monthKey) {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return 'Mês selecionado';
    const [year, month] = monthKey.split('-');
    const index = Number(month) - 1;
    const monthName = MONTH_NAMES[index] || month;
    return `${monthName} de ${year}`;
  }

  function applyBalanceTone(element, value) {
    element.classList.remove('value-income', 'value-expense');
    if (value > 0) {
      element.classList.add('value-income');
    } else if (value < 0) {
      element.classList.add('value-expense');
    }
  }

  function renderCategories(selectEl, type, preserveValue = '') {
    const options = CATEGORIES[type] || [];
    selectEl.innerHTML = '';

    for (const category of options) {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      selectEl.appendChild(option);
    }

    if (preserveValue && options.includes(preserveValue)) {
      selectEl.value = preserveValue;
    }
  }

  function showFeedback(feedbackEl, message, kind) {
    feedbackEl.textContent = message;
    feedbackEl.dataset.kind = kind;
    feedbackEl.hidden = false;
  }

  function hideFeedback(feedbackEl) {
    feedbackEl.textContent = '';
    feedbackEl.hidden = true;
    delete feedbackEl.dataset.kind;
  }

  function renderSummary(elements, totalBalance, monthlySummary, monthKey) {
    const periodText = formatMonthLabel(monthKey);

    elements.totalBalance.textContent = formatCurrency(totalBalance);
    applyBalanceTone(elements.totalBalance, totalBalance);

    elements.monthlyIncome.textContent = formatCurrency(monthlySummary.income);
    elements.monthlyExpense.textContent = formatCurrency(monthlySummary.expense);

    elements.monthlyBalance.textContent = formatCurrency(monthlySummary.balance);
    applyBalanceTone(elements.monthlyBalance, monthlySummary.balance);

    elements.monthlyIncomeLabel.textContent = periodText;
    elements.monthlyExpenseLabel.textContent = periodText;
    elements.monthlyBalanceLabel.textContent = `Resultado em ${periodText}`;
  }

  function createTransactionElement(tx) {
    const li = document.createElement('li');
    li.className = `transaction-item ${tx.type === 'income' ? 'is-income' : 'is-expense'}`;

    const info = document.createElement('div');
    info.className = 'transaction-info';

    const desc = document.createElement('p');
    desc.className = 'transaction-description';
    desc.textContent = tx.description;

    const meta = document.createElement('div');
    meta.className = 'transaction-meta';

    const dateSpan = document.createElement('span');
    dateSpan.className = 'tabular-nums';
    dateSpan.textContent = formatDisplayDate(tx.date);

    const categorySpan = document.createElement('span');
    categorySpan.className = 'transaction-category';
    categorySpan.textContent = tx.category;

    meta.appendChild(dateSpan);
    meta.appendChild(categorySpan);

    info.appendChild(desc);
    info.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'transaction-actions';

    const amountSpan = document.createElement('span');
    amountSpan.className = `transaction-amount tabular-nums ${
      tx.type === 'income' ? 'value-income' : 'value-expense'
    }`;
    const prefix = tx.type === 'income' ? '+ ' : '- ';
    amountSpan.textContent = `${prefix}${formatCurrency(tx.amount)}`;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-delete';
    deleteBtn.dataset.deleteId = tx.id;
    deleteBtn.textContent = 'Excluir';
    deleteBtn.setAttribute('aria-label', `Excluir transação ${tx.description}`);

    actions.appendChild(amountSpan);
    actions.appendChild(deleteBtn);

    li.appendChild(info);
    li.appendChild(actions);

    return li;
  }

  function renderHistory(elements, transactions, monthKey) {
    const count = transactions.length;
    elements.historyPeriod.textContent = `Lançamentos de ${formatMonthLabel(monthKey)}`;
    elements.historyCount.textContent = count === 1 ? '1 item' : `${count} itens`;

    elements.transactionList.innerHTML = '';

    if (count === 0) {
      elements.emptyState.hidden = false;
      return;
    }

    elements.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();
    for (const tx of transactions) {
      fragment.appendChild(createTransactionElement(tx));
    }
    elements.transactionList.appendChild(fragment);
  }

  /* ==========================================================================
     5. Inicialização e Eventos
     ========================================================================== */
  function initApp() {
    const elements = {
      monthPicker: document.getElementById('month-picker'),
      totalBalance: document.getElementById('total-balance'),
      monthlyIncome: document.getElementById('monthly-income'),
      monthlyExpense: document.getElementById('monthly-expense'),
      monthlyBalance: document.getElementById('monthly-balance'),
      monthlyIncomeLabel: document.getElementById('monthly-income-label'),
      monthlyExpenseLabel: document.getElementById('monthly-expense-label'),
      monthlyBalanceLabel: document.getElementById('monthly-balance-label'),
      form: document.getElementById('transaction-form'),
      typeIncome: document.getElementById('type-income'),
      typeExpense: document.getElementById('type-expense'),
      description: document.getElementById('description'),
      amount: document.getElementById('amount'),
      date: document.getElementById('date'),
      category: document.getElementById('category'),
      feedback: document.getElementById('form-feedback'),
      historyPeriod: document.getElementById('history-period'),
      historyCount: document.getElementById('history-count'),
      emptyState: document.getElementById('empty-state'),
      transactionList: document.getElementById('transaction-list'),
    };

    const state = {
      transactions: loadTransactions(),
      selectedMonth: getCurrentMonthISO(),
    };

    let feedbackTimer = null;

    function clearFeedbackTimer() {
      if (feedbackTimer) {
        window.clearTimeout(feedbackTimer);
        feedbackTimer = null;
      }
    }

    function getSelectedType() {
      return elements.typeExpense.checked ? 'expense' : 'income';
    }

    function render() {
      const totalBalance = calculateTotalBalance(state.transactions);
      const monthlySummary = calculateMonthlySummary(
        state.transactions,
        state.selectedMonth
      );

      renderSummary(elements, totalBalance, monthlySummary, state.selectedMonth);
      renderHistory(elements, monthlySummary.transactions, state.selectedMonth);
    }

    // Valores iniciais
    elements.monthPicker.value = state.selectedMonth;
    elements.date.value = getTodayISO();
    renderCategories(elements.category, getSelectedType());

    // Alternância entre Receita e Despesa
    function handleTypeChange() {
      renderCategories(elements.category, getSelectedType());
      hideFeedback(elements.feedback);
      clearFeedbackTimer();
    }

    elements.typeIncome.addEventListener('change', handleTypeChange);
    elements.typeExpense.addEventListener('change', handleTypeChange);

    // Filtro de mês
    elements.monthPicker.addEventListener('change', () => {
      state.selectedMonth = elements.monthPicker.value || getCurrentMonthISO();
      elements.monthPicker.value = state.selectedMonth;
      render();
    });

    // Submissão do formulário
    elements.form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearFeedbackTimer();

      const result = validateTransactionInput({
        type: getSelectedType(),
        description: elements.description.value,
        amountRaw: elements.amount.value,
        category: elements.category.value,
        date: elements.date.value,
      });

      if (!result.valid) {
        showFeedback(elements.feedback, result.error, 'error');
        return;
      }

      state.transactions.push(result.transaction);
      saveTransactions(state.transactions);

      const defaultDate = getTodayISO();
      elements.description.value = '';
      elements.amount.value = '';
      elements.date.value = defaultDate;
      renderCategories(elements.category, getSelectedType());

      render();
      elements.description.focus();

      showFeedback(
        elements.feedback,
        'Transação adicionada com sucesso.',
        'success'
      );
      feedbackTimer = window.setTimeout(() => {
        hideFeedback(elements.feedback);
      }, 3000);
    });

    // Exclusão de transação no histórico (delegação de eventos)
    elements.transactionList.addEventListener('click', (event) => {
      const target = event.target.closest('button[data-delete-id]');
      if (!target) return;

      const { deleteId } = target.dataset;
      state.transactions = state.transactions.filter((tx) => tx.id !== deleteId);
      saveTransactions(state.transactions);
      render();
    });

    // Renderização inicial
    render();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
