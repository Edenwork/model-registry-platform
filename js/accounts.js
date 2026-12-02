const accountModal = document.getElementById('account-modal');
const accountEditor = document.getElementById('account-editor');
const accountConfirmation = document.getElementById('account-confirmation');
const accountQuery = document.getElementById('account-query');
const accountStatusFilter = document.getElementById('account-status-filter');
const accountRows = document.getElementById('account-rows');
const accountPagination = createListPagination('account', '帳號', renderAccounts);
const addAccountButton = document.getElementById('add-account');
const accountStatusSection = document.getElementById('account-editor-status');
const accountEditStatus = document.getElementById('account-edit-status');
const accountLoginEmail = accountEditor.elements.email;
const accountContactEmail = accountEditor.elements.contactEmail;
const accountContactSame = document.getElementById('account-contact-same');
const accountSave = document.getElementById('account-save');
const accountInitialPassword = document.getElementById('account-initial-password');
const accountResetPassword = document.getElementById('account-reset-password');
const accountPasswordResult = document.getElementById('account-password-result');
const accountResultPassword = document.getElementById('account-result-password');
const currentAccountId = 1;
const accountRoleLabels = { admin: '系統管理員', member: '使用者' };
const accounts = [
  { id: currentAccountId, name: '平台管理員', email: 'admin@example.com', role: 'admin', enabled: true, lastLogin: '2026/11/24 09:20' },
  { id: 2, name: '模型維護人員', email: 'models@example.com', role: 'member', enabled: true, lastLogin: '2026/11/23 16:31' },
  { id: 3, name: '模型上傳人員', email: 'uploader@example.com', role: 'member', enabled: false, lastLogin: '2026/11/18 10:58' }
];
let activeAccount;
let accountModalTrigger;
let accountConfirmationMode;
let manualAccountContactEmail = '';

function renderAccounts(focusAccount) {
  const query = accountQuery.value.trim().toLowerCase();
  const status = accountStatusFilter.value;
  const results = accounts.filter(account =>
    (account.name.toLowerCase().includes(query) || account.email.toLowerCase().includes(query))
    && (!status || account.enabled === (status === 'enabled'))
  );
  accountRows.innerHTML = accountPagination.visibleRows(results, focusAccount).map(account => {
    const name = escapeHtml(account.name);
    return `<tr data-account-id="${account.id}">
      <th scope="row">${name}</th>
      <td>${escapeHtml(account.email)}</td>
      <td><span class="pill">${accountRoleLabels[account.role]}</span></td>
      <td><span class="pill ${account.enabled ? 'state' : 'state-withdrawn'}">${account.enabled ? '啟用' : '停用'}</span></td>
      <td>${account.lastLogin ?? '尚未登入'}</td>
      <td><button class="btn" type="button" data-account-edit aria-label="編輯 ${name}">編輯</button></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="6">查無符合條件的帳號</td></tr>';
}

function showAccountEditor(focusTarget) {
  setText('account-modal-title', activeAccount ? '編輯帳號' : '新增帳號');
  setText('account-modal-description', '平台內部操作人員');
  accountStatusSection.hidden = !activeAccount;
  accountEditStatus.disabled = !activeAccount || activeAccount.id === currentAccountId;
  accountEditStatus.value = activeAccount?.enabled ? 'enabled' : 'disabled';
  document.getElementById('account-initial-password-section').hidden = Boolean(activeAccount);
  document.getElementById('account-password-actions').hidden = !activeAccount;
  accountSave.disabled = !activeAccount && !accountInitialPassword.value;
  accountConfirmation.hidden = true;
  accountPasswordResult.hidden = true;
  accountEditor.hidden = false;
  focusTarget.focus();
}

function openAccountModal(trigger, account) {
  activeAccount = account;
  accountModalTrigger = trigger;
  accountEditor.reset();
  accountPasswordToggle(accountInitialPassword).disabled = true;
  setText('account-generate-feedback', '');
  const { firstName, lastName, role } = accountEditor.elements;
  firstName.setCustomValidity('');
  accountLoginEmail.setCustomValidity('');
  if (account) {
    firstName.value = account.firstName ?? account.name;
    lastName.value = account.lastName ?? '';
    accountLoginEmail.value = account.email;
    role.value = account.role;
    accountContactEmail.value = account.contactEmail ?? account.email;
    accountContactSame.checked = account.contactMatchesLogin ?? (accountContactEmail.value === accountLoginEmail.value);
  }
  manualAccountContactEmail = accountContactEmail.value;
  syncAccountContactEmail();
  accountModal.hidden = false;
  workspaceShell.inert = true;
  showAccountEditor(accountLoginEmail);
}

function syncAccountContactEmail() {
  accountContactEmail.readOnly = accountContactSame.checked;
  if (accountContactSame.checked) accountContactEmail.value = accountLoginEmail.value;
}

function closeAccountModal(restoreFocus = true) {
  accountInitialPassword.value = '';
  setAccountPasswordVisibility(accountInitialPassword, false);
  clearAccountPasswordResult();
  accountModal.hidden = true;
  workspaceShell.inert = false;
  if (restoreFocus) accountModalTrigger?.focus();
  activeAccount = undefined;
  accountModalTrigger = undefined;
  accountConfirmationMode = undefined;
}

function accountEditControl(account) {
  return accountRows.querySelector('[data-account-id="' + account.id + '"] [data-account-edit]') ?? accountQuery;
}

function dismissAccountModal() {
  if (!accountConfirmation.hidden) {
    showAccountEditor(accountConfirmationMode === 'password' ? accountResetPassword : accountEditStatus);
  } else if (!accountPasswordResult.hidden && activeAccount) {
    clearAccountPasswordResult();
    showAccountEditor(accountResetPassword);
  } else {
    closeAccountModal();
  }
}

function generateAccountPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
}

function accountPasswordToggle(input) {
  return input.parentElement.querySelector('[data-account-password-toggle]');
}

function setAccountPasswordVisibility(input, visible) {
  input.type = visible ? 'text' : 'password';
  const toggle = accountPasswordToggle(input);
  toggle.setAttribute('aria-pressed', String(visible));
  toggle.querySelector('use').setAttribute('href', visible ? '#eye-off' : '#eye');
}

function clearAccountPasswordResult() {
  accountResultPassword.value = '';
  setAccountPasswordVisibility(accountResultPassword, false);
  setText('account-copy-feedback', '');
}

function showAccountPasswordResult(account, password) {
  const reset = Boolean(activeAccount);
  clearAccountPasswordResult();
  setText('account-modal-title', reset ? '密碼已重設' : '帳號已建立');
  setText('account-modal-description', account.email);
  setText('account-result-label', reset ? '新密碼（示意）' : '初始密碼（示意）');
  accountInitialPassword.value = '';
  setAccountPasswordVisibility(accountInitialPassword, false);
  accountResultPassword.value = password;
  accountEditor.hidden = true;
  accountConfirmation.hidden = true;
  accountPasswordResult.hidden = false;
  document.getElementById('account-copy-password').focus();
}

function showAccountConfirmation(mode) {
  const { enabled, name, email } = activeAccount;
  const reset = mode === 'password';
  const action = reset ? '重設密碼' : enabled ? '停用帳號' : '啟用帳號';
  accountConfirmationMode = mode;
  setText('account-modal-title', '確認' + action);
  setText('account-modal-description', '請確認這次操作的帳號。');
  setText('account-confirm-name', name);
  setText('account-confirm-email', email);
  const message = document.getElementById('account-confirm-message');
  message.textContent = reset ? '確認後舊密碼將失效，請將新密碼交付該帳號的使用者。'
    : enabled ? '停用後將停止該帳號的登入權限。' : '啟用後可登入平台。';
  message.classList.toggle('withdraw-warning', reset || enabled);
  const confirm = document.getElementById('account-confirm-submit');
  confirm.textContent = reset ? '確認重設' : enabled ? '確認停用' : '確認啟用';
  confirm.classList.toggle('withdraw-confirm', !reset && enabled);
  confirm.classList.toggle('primary', reset || !enabled);
  accountEditor.hidden = true;
  accountConfirmation.hidden = false;
  accountConfirmation.querySelector('[data-close-account]').focus();
}

document.getElementById('account-filters').addEventListener('submit', event => event.preventDefault());
accountQuery.addEventListener('input', accountPagination.reset);
accountStatusFilter.addEventListener('change', accountPagination.reset);
addAccountButton.addEventListener('click', () => openAccountModal(addAccountButton));

accountRows.addEventListener('click', event => {
  const button = event.target.closest('[data-account-edit]');
  if (!button) return;

  const id = Number(button.closest('[data-account-id]').dataset.accountId);
  const account = accounts.find(item => item.id === id);
  if (account) openAccountModal(button, account);
});

accountEditStatus.addEventListener('change', () => {
  if (accountModal.hidden || accountEditor.hidden || accountEditStatus.disabled) return;

  if ((accountEditStatus.value === 'enabled') !== activeAccount.enabled) showAccountConfirmation('status');
});

document.getElementById('account-generate-password').addEventListener('click', () => {
  if (accountModal.hidden || accountEditor.hidden || activeAccount) return;

  const regenerated = Boolean(accountInitialPassword.value);
  accountInitialPassword.value = generateAccountPassword();
  setAccountPasswordVisibility(accountInitialPassword, false);
  accountPasswordToggle(accountInitialPassword).disabled = false;
  accountSave.disabled = false;
  setText('account-generate-feedback', regenerated ? '已重新產生初始密碼。' : '已產生初始密碼，儲存後可複製。');
});

accountResetPassword.addEventListener('click', () => {
  if (!accountModal.hidden && !accountEditor.hidden && activeAccount) showAccountConfirmation('password');
});

document.getElementById('account-copy-password').addEventListener('click', async () => {
  if (accountModal.hidden || accountPasswordResult.hidden) return;

  const password = accountResultPassword.value;
  try {
    await navigator.clipboard.writeText(password);
    if (accountResultPassword.value === password) setText('account-copy-feedback', '已複製密碼。');
  } catch {
    if (accountResultPassword.value !== password) return;
    setAccountPasswordVisibility(accountResultPassword, true);
    accountResultPassword.select();
    setText('account-copy-feedback', '請手動複製選取的密碼。');
  }
});

accountModal.addEventListener('click', event => {
  const toggle = event.target.closest('[data-account-password-toggle]');
  if (toggle) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    setAccountPasswordVisibility(input, input.type === 'password');
  }
  if (event.target.closest('[data-close-account]') || !event.target.closest('.modal-content')) dismissAccountModal();
});

accountModal.addEventListener('keydown', event => handleAdminModalKeyboard(event, dismissAccountModal));

accountEditor.addEventListener('input', event => {
  if (event.target.matches('input')) event.target.setCustomValidity('');
  if (event.target === accountLoginEmail) syncAccountContactEmail();
});

accountContactSame.addEventListener('change', () => {
  if (accountContactSame.checked) manualAccountContactEmail = accountContactEmail.value;
  else accountContactEmail.value = manualAccountContactEmail;
  syncAccountContactEmail();
});

accountEditor.addEventListener('submit', event => {
  event.preventDefault();
  if (accountModal.hidden || accountEditor.hidden || (!activeAccount && !accountInitialPassword.value)) return;

  const fields = accountEditor.elements;
  const firstName = fields.firstName.value.trim();
  const lastName = fields.lastName.value.trim();
  const email = accountLoginEmail.value.trim();
  const contactMatchesLogin = accountContactSame.checked;
  const contactEmail = contactMatchesLogin ? email : accountContactEmail.value.trim();
  const role = fields.role.value;
  if (!firstName) {
    fields.firstName.setCustomValidity('請輸入名字。');
    fields.firstName.reportValidity();
    return;
  }
  if (accounts.some(account => account !== activeAccount && account.email.toLowerCase() === email.toLowerCase())) {
    accountLoginEmail.setCustomValidity('此登入帳號已存在。');
    accountLoginEmail.reportValidity();
    return;
  }

  const separator = /^\p{Script=Han}+$/u.test(lastName + firstName) ? '' : ' ';
  const name = [lastName, firstName].filter(Boolean).join(separator);
  const account = activeAccount ?? { id: accounts.length + 1, enabled: true };
  Object.assign(account, { name, firstName, lastName, email, contactEmail, contactMatchesLogin, role });
  if (!activeAccount) accounts.push(account);
  renderAccounts(account);
  if (!activeAccount) {
    accountModalTrigger = accountEditControl(account);
    showAccountPasswordResult(account, accountInitialPassword.value);
    return;
  }
  closeAccountModal(false);
  accountEditControl(account).focus();
});

accountConfirmation.addEventListener('submit', event => {
  event.preventDefault();
  if (accountModal.hidden || accountConfirmation.hidden || !activeAccount) return;

  if (accountConfirmationMode === 'password') {
    showAccountPasswordResult(activeAccount, generateAccountPassword());
    return;
  }
  if (activeAccount.id === currentAccountId) return;

  activeAccount.enabled = accountEditStatus.value === 'enabled';
  renderAccounts(activeAccount);
  accountModalTrigger = accountEditControl(activeAccount);
  showAccountEditor(accountEditStatus);
});
