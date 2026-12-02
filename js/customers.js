const customerList = document.getElementById('customer-list');
const customerDetail = document.getElementById('customer-detail');
const customerRows = document.getElementById('customer-rows');
const customerQuery = document.getElementById('customer-query');
const customerStatusFilter = document.getElementById('customer-status-filter');
const customerPagination = createListPagination('customer', '客戶', renderCustomers);
const customerModal = document.getElementById('customer-modal');
const customerForm = document.getElementById('customer-modal-form');
const customerEditFields = document.getElementById('customer-edit-fields');
const customerIndustrySelect = document.getElementById('customer-form-industry');
const customerDateFields = document.getElementById('customer-date-fields');
const customerConfirmFields = document.getElementById('customer-confirm-fields');
const customerResult = document.getElementById('customer-result');
const customerStartDate = document.getElementById('customer-date-start');
const customerEndDate = document.getElementById('customer-date-end');
const customerSubmit = document.getElementById('customer-modal-submit');
const customerCancel = document.getElementById('customer-modal-cancel');
const customerFullKey = document.getElementById('customer-result-key');

const customerDateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei', dateStyle: 'short' });
const customerKeyStates = {
  pending: { label: '待核發', style: '', query: '尚無金鑰', download: '尚無金鑰' },
  scheduled: { label: '尚未生效', style: 'pending', query: '不可查詢', download: '不可下載' },
  active: { label: '有效', style: 'state', query: '可查詢', download: '可下載' },
  expired: { label: '已過期', style: 'state-withdrawn', query: '可查詢', download: '不可下載' },
  disabled: { label: '已停用', style: 'state-withdrawn', query: '不可查詢', download: '不可下載' }
};
const customerModalLabels = {
  add: ['新增客戶', '儲存客戶'],
  edit: ['編輯客戶', '儲存客戶'],
  issue: ['新增金鑰', '確認核發'],
  extend: ['展延金鑰', '確認展延'],
  rotate: ['換發金鑰', '確認換發'],
  disable: ['停用金鑰', '確認停用']
};
const customerKeyActions = customerDetail.querySelectorAll('[data-customer-key-action]');

function customerToday() {
  return customerDateFormatter.format(new Date());
}

function addCustomerDays(date, days) {
  const day = new Date(date + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

function formatCustomerDate(date) {
  return date.replaceAll('-', '/');
}

function customerPeriod(key) {
  return formatCustomerDate(key.start) + '～' + formatCustomerDate(key.end);
}

const customerSeedDate = customerToday();
const customers = [
  { id: 'CUS-0042', name: '示範客戶 A', contact: '陳小姐', email: 'contact-a@example.com', industryId: 1, note: '已完成客戶建檔。',
    key: { id: 'CUS-0042-001287', tail: 'K4pX', start: addCustomerDays(customerSeedDate, -7), end: addCustomerDays(customerSeedDate, 22) } },
  { id: 'CUS-0043', name: '示範客戶 B', contact: '吳先生', email: 'contact-b@example.com', industryId: 2, note: '已完成客戶建檔。' },
  { id: 'CUS-0044', name: '示範客戶 C', contact: '林小姐', email: 'contact-c@example.com', industryId: 3, note: '已完成客戶建檔。',
    key: { id: 'CUS-0044-001289', tail: 'Q7L6', start: addCustomerDays(customerSeedDate, -61), end: addCustomerDays(customerSeedDate, -32) } },
  { id: 'CUS-0045', name: '示範客戶 D', contact: '劉先生', email: 'contact-d@example.com', industryId: 2, note: '',
    key: { id: 'CUS-0045-001290', tail: 'W8NK', start: addCustomerDays(customerSeedDate, 1), end: addCustomerDays(customerSeedDate, 30) } },
  { id: 'CUS-0046', name: '示範客戶 E', contact: '李先生', email: 'contact-e@example.com', industryId: 1, note: '',
    key: { id: 'CUS-0046-001291', tail: 'TT8B', start: addCustomerDays(customerSeedDate, -16), end: addCustomerDays(customerSeedDate, 13), disabled: true } }
];
let nextCustomerId = 47;
let nextCustomerKeyId = 1292;
let activeCustomer;
let customerModalMode;
let customerModalTrigger;

function customerKeyState(key, today = customerToday()) {
  if (!key) return 'pending';
  if (key.disabled) return 'disabled';
  if (today < key.start) return 'scheduled';
  if (today > key.end) return 'expired';
  return 'active';
}

function canUseCustomerAction(customer, action) {
  if (!customer) return false;
  if (action === 'issue') return !customer.key;
  if (action === 'disable') return Boolean(customer.key && !customer.key.disabled);
  return Boolean(customer.key && (action === 'extend' || action === 'rotate'));
}

function setCustomerPill(id, label, style, iconName) {
  const pill = document.getElementById(id);
  pill.className = style ? 'pill ' + style : 'pill';
  pill.innerHTML = iconName ? icon(iconName) : '';
  pill.append(label);
}

function renderCustomers() {
  const query = customerQuery.value.trim().toLowerCase();
  const today = customerToday();
  const results = customers.map(customer => ({ customer, state: customerKeyState(customer.key, today) }))
    .filter(({ customer, state }) =>
      (!customerStatusFilter.value || state === customerStatusFilter.value)
      && [customer.name, customer.id, customer.contact, customer.email].some(value => value.toLowerCase().includes(query))
    );
  customerRows.innerHTML = customerPagination.visibleRows(results).map(({ customer, state }) => {
    const name = escapeHtml(customer.name);
    const { label, style, query: queryAccess, download } = customerKeyStates[state];
    return `<tr>
      <th scope="row">${name}<small>${customer.id}</small></th>
      <td>${escapeHtml(customer.contact)}<small>${escapeHtml(customer.email)}</small></td>
      <td>${customer.key ? customerPeriod(customer.key) : '—'}</td>
      <td><span class="pill ${style}">${label}</span></td>
      <td>${queryAccess}</td><td>${download}</td>
      <td><a class="btn" href="#customer/${customer.id}" aria-label="查看 ${name}">查看</a></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="7">查無符合條件的客戶</td></tr>';
}

function renderCustomer(customer) {
  const industry = industries.find(item => item.id === customer.industryId);
  const industryRule = industryRuleLabels[industry?.rule] ?? '—';
  const key = customer.key;
  const state = customerKeyState(key);
  const { label, style, query, download } = customerKeyStates[state];
  for (const [id, value] of Object.entries({
    'customer-heading': customer.name, 'customer-heading-id': customer.id, 'customer-crumb': customer.name,
    'customer-id': customer.id, 'customer-contact': customer.contact, 'customer-email': customer.email,
    'customer-project': customer.projectName || '—', 'customer-note': customer.note || '—', 'customer-key-copy-status': ''
  })) setText(id, value);
  document.getElementById('customer-email').href = 'mailto:' + encodeURIComponent(customer.email).replace('%40', '@');
  const restricted = industry?.rule === 'restricted';
  setCustomerPill('customer-industry', industry?.name ?? '—');
  setCustomerPill('customer-industry-rule', industryRule, restricted ? 'pending' : '', restricted ? 'shield' : undefined);
  setCustomerPill('customer-key-status', label, style, state === 'active' ? 'check' : undefined);
  customerKeyActions.forEach(button => { button.hidden = !canUseCustomerAction(customer, button.dataset.customerKeyAction); });
  document.getElementById('customer-key-empty').hidden = Boolean(key);
  document.getElementById('customer-key-data').hidden = !key;
  if (!key) return;

  setText('customer-key-id', key.id);
  setText('customer-key-mask', '•••• •••• •••• ' + key.tail);
  setText('customer-key-start', formatCustomerDate(key.start));
  setText('customer-key-end', formatCustomerDate(key.end));
  const canQuery = state === 'active' || state === 'expired';
  setCustomerPill('customer-query-access', query, canQuery ? 'state' : 'state-withdrawn', canQuery ? 'check' : undefined);
  setCustomerPill('customer-download-access', download, state === 'active' ? 'state' : 'state-withdrawn',
    state === 'active' ? 'check' : undefined);
  const accessDescription = {
    scheduled: '服務將於起始日開通，屆時可查詢與下載。',
    active: '查詢與下載仍依所屬產業及模型取用規則。',
    expired: '仍可查詢模型資訊、版本與硬體，查詢範圍依所屬產業規則。模型檔案與 Recipe 的下載資格已截止。',
    disabled: '金鑰已停止查詢與下載。可透過展延重新啟用。'
  };
  const accessText = document.getElementById('customer-access-description');
  accessText.hidden = !accessDescription[state];
  accessText.textContent = accessDescription[state] ?? '';
}

function showCustomerRoute(isList, customer) {
  activeCustomer = customer;
  customerList.hidden = !isList;
  customerDetail.hidden = !customer;
  const crumb = document.getElementById('customers-crumb');
  crumb.hidden = !isList && !customer;
  if (isList) crumb.setAttribute('aria-current', 'page');
  else crumb.removeAttribute('aria-current');
  document.getElementById('customer-chevron').toggleAttribute('hidden', !customer);
  document.getElementById('customer-crumb').hidden = !customer;
  if (isList) renderCustomers();
  if (customer) renderCustomer(customer);
}

function showCustomerModalPanel(mode) {
  customerModalMode = mode;
  const isEdit = mode === 'add' || mode === 'edit';
  const isDate = mode === 'issue' || mode === 'extend';
  const isResult = mode === 'result';
  customerEditFields.disabled = customerEditFields.hidden = !isEdit;
  customerDateFields.disabled = customerDateFields.hidden = !isDate;
  customerConfirmFields.hidden = isEdit || isDate || isResult;
  customerResult.hidden = !isResult;
  customerCancel.hidden = isResult;
  customerSubmit.classList.toggle('primary', mode !== 'disable');
  customerSubmit.classList.toggle('withdraw-confirm', mode === 'disable');
  const context = mode === 'add' ? '依業務交付資料填寫客戶資訊。'
    : activeCustomer.name + ' ／ ' + (isEdit || mode === 'issue' || isResult ? activeCustomer.id : activeCustomer.key.id);
  setText('customer-modal-context', context);
  if (!isResult) setText('customer-modal-title', customerModalLabels[mode][0]);
  customerSubmit.textContent = isResult ? '完成' : customerModalLabels[mode][1];
}

function updateCustomerDates() {
  const today = customerToday();
  const issue = customerModalMode === 'issue';
  if (issue) customerEndDate.value = customerStartDate.validity.valid && customerStartDate.value
    ? addCustomerDays(customerStartDate.value, 29) : '';
  let message;
  if (issue) {
    message = customerStartDate.value > today
      ? '尚未生效。可先交付金鑰，服務會在起始日開通。'
      : '試用期間共 30 天，起始日與到期日均包含在內（台灣時間）。';
  } else if (activeCustomer.key.disabled) {
    message = customerStartDate.value > today
      ? '確認後解除停用，服務會在原起始日開通。API KEY 與識別碼沿用。'
      : '確認後立即重新啟用，API KEY 與識別碼沿用。';
  } else {
    message = activeCustomer.key.end < today
      ? '確認後立即恢復下載，API KEY 與識別碼沿用。'
      : '只更新服務到期日，API KEY 與識別碼沿用。';
  }
  setText('customer-date-notice', message);
}

function openCustomerModal(trigger, mode) {
  customerModalTrigger = trigger;
  customerForm.reset();
  for (const field of [customerForm.elements.name, customerForm.elements.contact]) field.setCustomValidity('');
  showCustomerModalPanel(mode);
  let focus = customerCancel;
  if (mode === 'add' || mode === 'edit') {
    customerIndustrySelect.replaceChildren(new Option('選擇產業別', ''), ...industries.map(item => new Option(item.name, item.id)));
    if (mode === 'edit') {
      for (const name of ['name', 'contact', 'email', 'industryId', 'projectName', 'note']) {
        customerForm.elements[name].value = activeCustomer[name] ?? '';
      }
    }
    focus = customerForm.elements.name;
  } else if (mode === 'issue' || mode === 'extend') {
    const issue = mode === 'issue';
    const today = customerToday();
    setText('customer-date-start-label', issue ? '試用起始日' : '服務起始日');
    customerStartDate.readOnly = !issue;
    customerStartDate.min = issue ? today : '';
    customerStartDate.value = issue ? today : activeCustomer.key.start;
    customerEndDate.readOnly = issue;
    customerEndDate.min = '';
    if (!issue) {
      const later = activeCustomer.key.end >= today ? activeCustomer.key.end : addCustomerDays(today, -1);
      customerEndDate.min = addCustomerDays(later, 1);
      customerEndDate.value = addCustomerDays(later, 30);
    }
    setText('customer-date-intro', issue ? '30 天試用' : '原服務期間 ' + customerPeriod(activeCustomer.key));
    updateCustomerDates();
    focus = issue ? customerStartDate : customerEndDate;
  } else {
    const { id, end, disabled } = activeCustomer.key;
    const notice = document.getElementById('customer-confirm-notice');
    setText('customer-confirm-id', id);
    setText('customer-confirm-end', formatCustomerDate(end));
    notice.className = 'customer-field-wide withdraw-warning';
    if (mode === 'disable') {
      notice.textContent = '停用後會停止查詢與下載，客戶及金鑰紀錄會保留。';
    } else {
      notice.textContent = '舊金鑰立即失效，服務期間與識別碼沿用。'
        + (disabled ? ' 新金鑰維持停用，展延後才會恢復服務。' : ' 請重新交付新金鑰。');
    }
  }
  customerModal.hidden = false;
  workspaceShell.inert = true;
  focus.focus();
}

function closeCustomerModal(restoreFocus = true) {
  customerFullKey.value = '';
  customerModal.hidden = true;
  workspaceShell.inert = false;
  if (restoreFocus) {
    const trigger = customerModalTrigger;
    (trigger && !trigger.hidden ? trigger : document.getElementById('edit-customer')).focus();
  }
  customerModalMode = undefined;
  customerModalTrigger = undefined;
}

function showIssuedCustomerKey(fullKey, replaced) {
  const key = activeCustomer.key;
  const { label, style } = customerKeyStates[customerKeyState(key)];
  showCustomerModalPanel('result');
  setText('customer-modal-title', replaced ? '換發金鑰成功' : '核發金鑰成功');
  setCustomerPill('customer-result-status', label, style);
  customerFullKey.value = fullKey;
  document.getElementById('customer-result-id').value = key.id;
  setText('customer-result-period', customerPeriod(key));
  setText('customer-result-copy-status', '');
  customerFullKey.focus();
}

function saveCustomer() {
  const fields = Object.fromEntries([...new FormData(customerForm)].map(([name, value]) => [name, value.trim()]));
  for (const [name, label] of [['name', '客戶名稱'], ['contact', '聯絡人']]) {
    if (!fields[name]) {
      const input = customerForm.elements[name];
      input.setCustomValidity('請輸入' + label + '。');
      input.reportValidity();
      return;
    }
  }
  fields.industryId = Number(fields.industryId);
  if (!industries.some(industry => industry.id === fields.industryId)) return;
  if (customerModalMode === 'add') {
    const id = 'CUS-' + String(nextCustomerId++).padStart(4, '0');
    customers.push({ id, ...fields });
    closeCustomerModal(false);
    location.hash = '#customer/' + id;
  } else {
    Object.assign(activeCustomer, fields);
    renderCustomer(activeCustomer);
    document.title = activeCustomer.name + '｜Model Registry';
    closeCustomerModal();
  }
}

function applyCustomerKeyAction(action) {
  const key = activeCustomer.key;
  if (action === 'extend') {
    key.end = customerEndDate.value;
    key.disabled = false;
  } else if (action === 'disable') {
    key.disabled = true;
  } else {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const fullKey = 'demo_' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    if (action === 'issue') {
      const id = activeCustomer.id + '-' + String(nextCustomerKeyId++).padStart(6, '0');
      activeCustomer.key = { id, start: customerStartDate.value, end: customerEndDate.value };
    }
    activeCustomer.key.tail = fullKey.slice(-4);
    renderCustomer(activeCustomer);
    showIssuedCustomerKey(fullKey, action === 'rotate');
    return;
  }
  renderCustomer(activeCustomer);
  closeCustomerModal();
}

async function copyCustomerValue(button) {
  const field = document.getElementById(button.dataset.customerCopy);
  const inModal = customerModal.contains(button);
  const status = inModal ? 'customer-result-copy-status' : 'customer-key-copy-status';
  const value = field instanceof HTMLInputElement ? field.value : field.textContent;
  try {
    await navigator.clipboard.writeText(value);
    setText(status, '已複製。');
  } catch {
    if (field instanceof HTMLInputElement) {
      field.select();
    } else {
      const range = document.createRange();
      range.selectNodeContents(field);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    setText(status, '請手動複製選取的內容。');
  }
}

for (const [value, state] of Object.entries(customerKeyStates)) customerStatusFilter.add(new Option(state.label, value));
document.getElementById('customer-filters').addEventListener('submit', event => event.preventDefault());
customerQuery.addEventListener('input', customerPagination.reset);
customerStatusFilter.addEventListener('change', customerPagination.reset);

const addCustomerButton = document.getElementById('add-customer');
addCustomerButton.addEventListener('click', () => openCustomerModal(addCustomerButton, 'add'));
const editCustomerButton = document.getElementById('edit-customer');
editCustomerButton.addEventListener('click', () => openCustomerModal(editCustomerButton, 'edit'));
customerDetail.addEventListener('click', event => {
  const actionButton = event.target.closest('[data-customer-key-action]');
  const copyButton = event.target.closest('[data-customer-copy]');
  if (actionButton && canUseCustomerAction(activeCustomer, actionButton.dataset.customerKeyAction)) {
    openCustomerModal(actionButton, actionButton.dataset.customerKeyAction);
  }
  if (copyButton) copyCustomerValue(copyButton);
});

customerModal.addEventListener('click', event => {
  const copy = event.target.closest('[data-customer-copy]');
  if (copy) copyCustomerValue(copy);
  if (event.target.closest('[data-close-customer]') || !event.target.closest('.modal-content')) closeCustomerModal();
});
customerModal.addEventListener('keydown', event => handleAdminModalKeyboard(event, closeCustomerModal));

for (const field of [customerForm.elements.name, customerForm.elements.contact]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}
customerStartDate.addEventListener('input', updateCustomerDates);

customerForm.addEventListener('submit', event => {
  event.preventDefault();
  if (customerModal.hidden) return;
  const mode = customerModalMode;
  if (mode === 'result') closeCustomerModal();
  else if (mode === 'add' || mode === 'edit') saveCustomer();
  else if (canUseCustomerAction(activeCustomer, mode)) {
    if (mode === 'issue') {
      updateCustomerDates();
      if (!customerStartDate.value || !customerEndDate.value) return;
    }
    applyCustomerKeyAction(mode);
  }
});
