const accountModal = document.getElementById('account-modal');
const accountEditor = document.getElementById('account-editor');
const accountConfirmation = document.getElementById('account-confirmation');
const accountQuery = document.getElementById('account-query');
const accountStatusFilter = document.getElementById('account-status-filter');
const accountRows = document.getElementById('account-rows');
const addAccountButton = document.getElementById('add-account');
const accountShell = document.querySelector('.shell');
const currentAccountId = 1;
const accountRoleLabels = { admin: '系統管理員', member: '使用者' };
const accounts = [
  { id: currentAccountId, name: '平台管理員', email: 'admin@example.com', role: 'admin', enabled: true, lastLogin: '2026/11/24 09:20' },
  { id: 2, name: '模型維護人員', email: 'models@example.com', role: 'member', enabled: true, lastLogin: '2026/11/23 16:31' },
  { id: 3, name: '模型上傳人員', email: 'uploader@example.com', role: 'member', enabled: false, lastLogin: '2026/11/18 10:58' }
];
let activeAccount;
let accountModalTrigger;

function renderAccounts() {
  const query = accountQuery.value.trim().toLowerCase();
  const status = accountStatusFilter.value;
  const results = accounts.filter(account =>
    (account.name.toLowerCase().includes(query) || account.email.toLowerCase().includes(query))
    && (!status || account.enabled === (status === 'enabled'))
  );
  accountRows.innerHTML = results.map(account => {
    const name = escapeHtml(account.name);
    const statusAction = account.enabled ? '停用' : '啟用';
    return `<tr data-account-id="${account.id}">
      <th scope="row">${name}</th>
      <td>${escapeHtml(account.email)}</td>
      <td><span class="pill">${accountRoleLabels[account.role]}</span></td>
      <td><span class="pill ${account.enabled ? 'state' : 'state-withdrawn'}">${account.enabled ? '啟用' : '停用'}</span></td>
      <td>${account.lastLogin ?? '尚未登入'}</td>
      <td><div class="account-row-actions">
        <button class="btn" type="button" data-account-action="edit" aria-label="編輯 ${name}">編輯</button>
        ${account.id === currentAccountId ? '' : `<button class="btn" type="button" data-account-action="status" aria-label="${statusAction} ${name}">${statusAction}</button>`}
      </div></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="6">查無符合條件的帳號</td></tr>';
  setText('account-count', '共 ' + results.length + ' 筆帳號');
}

function openAccountModal(trigger, account, edit) {
  activeAccount = account;
  accountModalTrigger = trigger;
  accountEditor.hidden = !edit;
  accountConfirmation.hidden = edit;

  if (edit) {
    setText('account-modal-title', account ? '編輯帳號' : '新增帳號');
    setText('account-modal-description', '平台內部操作人員');
    accountEditor.reset();
    const { name, email, role } = accountEditor.elements;
    name.setCustomValidity('');
    email.setCustomValidity('');
    if (account) {
      name.value = account.name;
      email.value = account.email;
      role.value = account.role;
    }
  } else {
    const action = account.enabled ? '停用' : '啟用';
    setText('account-modal-title', '確認' + action + '帳號');
    setText('account-modal-description', '請確認這次操作的帳號。');
    setText('account-confirm-name', account.name);
    setText('account-confirm-email', account.email);
    const message = document.getElementById('account-confirm-message');
    message.textContent = account.enabled ? '停用後將停止該帳號的登入權限。' : '啟用後可登入平台。';
    message.classList.toggle('withdraw-warning', account.enabled);
    const confirm = document.getElementById('account-confirm-submit');
    confirm.textContent = '確認' + action;
    confirm.classList.toggle('withdraw-confirm', account.enabled);
    confirm.classList.toggle('primary', !account.enabled);
  }

  accountModal.hidden = false;
  accountShell.inert = true;
  const initialFocus = edit ? accountEditor.elements.name : accountConfirmation.querySelector('[data-close-account]');
  initialFocus.focus();
}

function closeAccountModal(restoreFocus = true) {
  accountModal.hidden = true;
  accountShell.inert = false;
  if (restoreFocus) accountModalTrigger?.focus();
  activeAccount = undefined;
  accountModalTrigger = undefined;
}

function finishAccountChange(account, action) {
  renderAccounts();
  closeAccountModal(false);
  const control = accountRows.querySelector('[data-account-id="' + account.id + '"] [data-account-action="' + action + '"]');
  (control ?? accountQuery).focus();
}

document.getElementById('account-filters').addEventListener('submit', event => event.preventDefault());
accountQuery.addEventListener('input', renderAccounts);
accountStatusFilter.addEventListener('change', renderAccounts);
addAccountButton.addEventListener('click', () => openAccountModal(addAccountButton, undefined, true));

accountRows.addEventListener('click', event => {
  const button = event.target.closest('[data-account-action]');
  if (!button) return;

  const id = Number(button.closest('[data-account-id]').dataset.accountId);
  const account = accounts.find(item => item.id === id);
  const edit = button.dataset.accountAction === 'edit';
  if (account && (edit || id !== currentAccountId)) openAccountModal(button, account, edit);
});

accountModal.addEventListener('click', event => {
  if (event.target.closest('[data-close-account]') || !event.target.closest('.modal-content')) closeAccountModal();
});

accountModal.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeAccountModal();
  } else if (event.key === 'Tab') {
    const controls = [...accountModal.querySelectorAll('button, input, select')].filter(control => !control.closest('[hidden]'));
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

accountEditor.addEventListener('input', event => {
  if (event.target.matches('input')) event.target.setCustomValidity('');
});

accountEditor.addEventListener('submit', event => {
  event.preventDefault();
  if (accountModal.hidden || accountEditor.hidden) return;

  const fields = accountEditor.elements;
  const name = fields.name.value.trim();
  const email = fields.email.value.trim();
  const role = fields.role.value;
  if (!name) {
    fields.name.setCustomValidity('請輸入姓名。');
    fields.name.reportValidity();
    return;
  }
  if (accounts.some(account => account !== activeAccount && account.email.toLowerCase() === email.toLowerCase())) {
    fields.email.setCustomValidity('此登入帳號已存在。');
    fields.email.reportValidity();
    return;
  }

  const account = activeAccount ?? { id: accounts.length + 1, enabled: true };
  Object.assign(account, { name, email, role });
  if (!activeAccount) accounts.push(account);
  finishAccountChange(account, 'edit');
});

accountConfirmation.addEventListener('submit', event => {
  event.preventDefault();
  if (accountModal.hidden || accountConfirmation.hidden || !activeAccount || activeAccount.id === currentAccountId) return;

  activeAccount.enabled = !activeAccount.enabled;
  finishAccountChange(activeAccount, 'status');
});
