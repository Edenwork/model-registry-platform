const versionPicker = document.querySelector('#version');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const dialog = document.querySelector('#preview-dialog');
const query = document.querySelector('#model-query');
const typeFilter = document.querySelector('#filter-type');
const hardwareFilter = document.querySelector('#filter-hardware');
const countryFilter = document.querySelector('#filter-country');
const listView = document.querySelector('#model-list');
const modelPagination = createListPagination('model', '模型', renderList);
const workspaceShell = document.querySelector('.shell');
const detailView = document.querySelector('#model-detail');
const versionRows = document.querySelector('#version-rows');
const modelEditor = document.querySelector('#model-editor');
const modelIndustryOptions = document.getElementById('model-industry-options');
const modelIndustrySelections = new Map();
const recipeEditor = document.querySelector('#recipe-editor');
const recipeDialog = document.querySelector('#recipe-editor-dialog');
const recipeRows = document.querySelector('#recipe-table');
const withdrawButton = document.querySelector('#withdraw-version');
const withdrawDialog = document.querySelector('#withdraw-dialog');
const downloadButtons = document.querySelectorAll('[data-preview="下載完整模型套件"], #download-card');
let currentModel;
let editingRecipe;

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]
  );
}

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
}

function addOptions(select, values) {
  for (const value of new Set(values)) select.add(new Option(value, value));
}

function latestPublished(model) {
  return model.versions.find(version => version.status === '已上架') ?? model.versions[0];
}

function renderList() {
  const term = query.value.trim().toLocaleLowerCase();
  const results = modelCatalog.filter(model => {
    const latest = latestPublished(model);
    return (model.name + ' ' + model.publisher).toLocaleLowerCase().includes(term)
      && (!typeFilter.value || model.type === typeFilter.value)
      && (!hardwareFilter.value || latest.hardware.includes(hardwareFilter.value))
      && (!countryFilter.value || model.country === countryFilter.value);
  });
  // Editable catalog fields are escaped before rendering the table.
  document.querySelector('#model-rows').innerHTML = modelPagination.visibleRows(results).map(model => {
    const target = '#model/' + model.id;
    const latest = latestPublished(model);
    const hardware = latest.hardware.map(item => '<span class="pill">' + escapeHtml(item) + '</span>').join('');
    const modelIcon = model.type === '向量模型' ? 'layers' : 'cube';
    return `<tr>
      <th scope="row"><a class="model-name" href="${target}">
        <span class="tile">${icon(modelIcon)}</span>
        <span>${escapeHtml(model.name)}<small>${escapeHtml(model.description)}</small></span>
      </a></th>
      <td>${escapeHtml(model.publisher)}</td><td>${escapeHtml(model.type)}</td>
      <td><span class="version-label">${escapeHtml(latest.number)}</span><span class="version-count">${model.versions.length} 個版本</span></td>
      <td><div class="hardware-tags">${hardware}</div></td><td>${escapeHtml(model.country)}</td>
      <td><a class="btn" href="${target}" aria-label="查看 ${escapeHtml(model.name)}">查看</a></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="7">查無符合條件的模型</td></tr>';
}

function selectedVersion() {
  return currentModel.versions.find(version => version.number === versionPicker.value);
}

function modelVersionHash(model, version, action = 'version') {
  return '#model/' + model.id + '/' + action + '/' + encodeURIComponent(version.number);
}

function modelVersionData(model, version) {
  return version?.metadata ? { ...model, sampleFiles: false, ...version.metadata } : model;
}

function renderModelTags(id, labels, emptyText = '') {
  const tags = document.getElementById(id);
  tags.replaceChildren(...labels.map(label => {
    const tag = document.createElement('span');
    tag.className = 'pill';
    tag.textContent = label;
    return tag;
  }));
  if (!labels.length) tags.textContent = emptyText;
}

function updateVersion() {
  const version = selectedVersion();
  const metadata = modelVersionData(currentModel, version);
  renderVersionMetadata(metadata);
  document.getElementById('update-model-version').href = modelVersionHash(currentModel, version, 'update');
  const availableIndustries = industries.filter(industry => industryCanAccessModel(industry, currentModel));
  renderModelTags('detail-industry-tags', availableIndustries.map(industry => industry.name), '目前無可取用產業');
  setText('context', metadata.context || '—');
  setText('download-version', version.number);
  setText('size', metadata.size ?? '—');
  setText('specification-size', metadata.size ?? '—');
  setText('use-cases', metadata.use ?? '');
  setText('limitations', metadata.limitations ?? '');
  setText('model-status-label', version.status);
  document.getElementById('model-status-icon').toggleAttribute('hidden', version.status !== '已上架');
  const status = document.querySelector('#status');
  status.classList.toggle('state', version.status === '已上架');
  status.classList.toggle('state-draft', version.status === '編輯中');
  status.classList.toggle('state-withdrawn', version.status === '下架');
  withdrawButton.disabled = version.status !== '已上架';
  downloadButtons.forEach(button => {
    button.disabled = version.status === '下架';
  });
  recipeRows.innerHTML = version.recipes.map((recipe, index) => `<tr>
    <td>${escapeHtml(recipe.name)}</td><td>${escapeHtml(recipe.product)}</td>
    <td>${escapeHtml(recipe.hardware)}</td><td>${escapeHtml(recipe.engine)}</td>
    <td><button class="btn" type="button" data-edit-recipe="${index}" aria-label="編輯 Recipe ${escapeHtml(recipe.name)}">編輯</button></td>
  </tr>`).join('') || '<tr><td colspan="5">尚無配方資料</td></tr>';
  renderRecipeExample(version.recipes.find(recipe => recipe.json));
  versionRows.querySelectorAll('[data-version]').forEach(button => {
    const current = button.dataset.version === versionPicker.value;
    button.closest('tr').querySelector('[data-current-version]').hidden = !current;
    button.setAttribute('aria-current', String(current));
  });
}

function renderVersionChoices(model, keepVersion) {
  const published = latestPublished(model);
  versionPicker.replaceChildren(...model.versions.map(version =>
    new Option(version.number + (version === published && version.status === '已上架' ? '　最新上架' : ''), version.number)
  ));
  versionPicker.value = keepVersion ?? published.number;
  versionRows.innerHTML = model.versions.map(version => `<tr>
    <td>${escapeHtml(version.number)}${version === published && version.status === '已上架' ? ' <span class="pill">最新上架</span>' : ''}
      <span class="pill" data-current-version hidden>目前查看</span>
    </td>
    <td><span class="pill ${version.status === '編輯中' ? 'state-draft' : version.status === '已上架' ? 'state' : 'state-withdrawn'}">${version.status}</span></td>
    <td>${escapeHtml(version.date ?? '—')}</td><td>${escapeHtml(version.notes || '—')}</td>
    <td><button class="btn" type="button" data-version="${escapeHtml(version.number)}" aria-label="查看 ${escapeHtml(version.number)}">查看</button></td>
  </tr>`).join('');
}

function renderVersionMetadata(model) {
  setText('detail-language', model.language ?? (model.sampleFiles ? '多語言' : ''));
  setText('detail-card-content', model.cardContent ?? '');
  document.querySelector('#detail-card-content-block').hidden = !model.cardContent;
  renderModelTags('detail-meta', [model.precision, model.quantization, model.type].filter(Boolean));
  setText('detail-publisher', model.publisher);
  setText('detail-country', model.country);
  setText('detail-type', model.type);
  setText('detail-precision', model.precision ?? '');
  setText('detail-quantization', model.quantization ?? '');
  setText('detail-architecture', model.architecture || (model.sampleFiles ? 'Gemma 4' : ''));
  setText('detail-format', model.format || (model.sampleFiles ? 'Safetensors' : ''));
  setText('detail-intro', model.overview ?? model.description);
  document.querySelector('#detail-use').hidden = !model.use;
  document.querySelector('#detail-limitations').hidden = !model.limitations;
  const hasReadme = model.sampleFiles || model.readme != null;
  document.querySelector('#model-card-attachments').hidden = !hasReadme;
  document.querySelectorAll('[data-technical-spec]').forEach(field => {
    field.hidden = !model.sampleFiles;
  });
  if (model.files) {
    for (const [id, value] of Object.entries({
      'detail-precision': model.precision,
      'detail-quantization': model.quantization,
      'detail-architecture': model.architecture,
      'detail-format': model.format,
      context: model.context
    })) {
      document.getElementById(id).closest('[data-technical-spec]').hidden = !value;
    }
  }
  document.querySelector('#detail-specs').hidden = modelEditor.hidden && !model.sampleFiles && !model.language;
  const fileList = document.querySelector('#file-list');
  fileList.hidden = !model.sampleFiles && !model.files?.length;
  fileList.querySelector('tbody').hidden = !model.sampleFiles;
  const fileRows = document.querySelector('#created-file-rows');
  fileRows.hidden = !model.files?.length;
  fileRows.innerHTML = (model.files ?? []).map(file => {
    const path = escapeHtml(file.path);
    const fileControl = file.path === model.readmePath
      ? `<button class="btn" type="button" data-readme>${icon('file')}${path}</button>` : path;
    return `<tr><td>${fileControl}</td><td>${escapeHtml(file.use)}</td></tr>`;
  }).join('');
  document.querySelector('#files-empty').hidden = !fileList.hidden;
  document.querySelector('#download-card').hidden = !(hasReadme || (model.files && (model.cardContent || model.overview)));
}

function renderDetail(model, version) {
  currentModel = model;
  setModelEditing(false);
  setText('detail-name', model.name);
  setText('detail-crumb', model.name);
  renderVersionChoices(model, version?.number);
  updateVersion();
  activateTab('overview');
}

function showRoute(moveFocus = false) {
  if (dialog.open) dialog.close();
  if (recipeDialog.open) recipeDialog.close();
  if (withdrawDialog.open) withdrawDialog.close();
  setModelEditing(false);
  const [, modelId, action, versionNumber] = location.hash.match(/^#model\/([^/]+)(?:\/(version|update)\/([^/]+))?$/) ?? [];
  const selectedModel = modelCatalog.find(item => item.id === modelId);
  const routeVersion = selectedModel?.versions.find(version => encodeURIComponent(version.number) === versionNumber);
  const isUpdate = action === 'update' && Boolean(routeVersion);
  const model = isUpdate ? undefined : selectedModel;
  const isDetail = Boolean(model);
  const isCreate = location.hash === '#models/new' || isUpdate;
  const isAccounts = location.hash === '#accounts';
  const isIndustries = location.hash === '#industries';
  const customer = customers.find(item => location.hash === '#customer/' + item.id);
  const isCustomerList = location.hash === '#customers';
  const isCustomers = isCustomerList || Boolean(customer);
  const isAdmin = isAccounts || isIndustries || isCustomers;
  if (!isAccounts && !accountModal.hidden) closeAccountModal(false);
  if (!isIndustries && !industryModal.hidden) closeIndustryModal(false);
  if (!customerModal.hidden) closeCustomerModal(false);
  if (isCreate && (createView.hidden || createRoute !== location.hash)) {
    resetModelCreation(isUpdate ? selectedModel : undefined, isUpdate ? routeVersion : undefined);
  }
  createView.hidden = !isCreate;
  listView.hidden = isDetail || isCreate || isAdmin;
  detailView.hidden = !isDetail;
  document.getElementById('account-list').hidden = !isAccounts;
  document.getElementById('accounts-crumb').hidden = !isAccounts;
  document.getElementById('industry-list').hidden = !isIndustries;
  document.getElementById('system-crumb').hidden = !isIndustries;
  document.getElementById('industries-crumb').hidden = !isIndustries;
  document.getElementById('models-crumb').hidden = isAdmin;
  for (const [id, current] of [['accounts-nav', isAccounts], ['industries-nav', isIndustries], ['customers-nav', isCustomers], ['models-nav', !isAdmin]]) {
    const link = document.getElementById(id);
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (isAccounts) renderAccounts();
  if (isIndustries) renderIndustries();
  showCustomerRoute(isCustomerList, customer);
  const mobileLink = document.getElementById('mobile-workspace-link');
  mobileLink.hidden = isDetail || isCreate || Boolean(customer);
  mobileLink.href = isAccounts || isCustomerList ? '#models' : '#accounts';
  mobileLink.textContent = isAccounts || isCustomerList ? '模型管理' : '帳號管理';
  document.getElementById('mobile-industries-link').hidden = !isAccounts;
  document.getElementById('mobile-customers-link').hidden = isDetail || isCreate || isAdmin;
  document.querySelector('#detail-crumb').hidden = !isDetail && !isCreate;
  document.querySelector('#detail-chevron').toggleAttribute('hidden', !isDetail && !isCreate);
  document.querySelector('#models-crumb').setAttribute('aria-current', isDetail || isCreate ? 'false' : 'page');
  const createTitle = isUpdate ? '更新版本' : '新增模型';
  if (isCreate) setText('detail-crumb', createTitle);
  const pageName = customer?.name ?? (isCustomerList ? '用戶管理' : isIndustries ? '產業管理'
    : isAccounts ? '帳號管理' : isCreate ? createTitle : model?.name ?? '模型管理');
  document.title = pageName + '｜Model Registry';
  if (model) renderDetail(model, routeVersion);
  if (moveFocus) {
    const heading = customer ? 'customer-heading' : isCustomerList ? 'customers-heading'
      : isIndustries ? 'industries-heading' : isAccounts ? 'accounts-heading'
      : isCreate ? 'create-heading' : isDetail ? 'detail-name' : 'list-heading';
    document.getElementById(heading).focus();
  }
}

function handleAdminModalKeyboard(event, dismiss) {
  if (event.key === 'Escape') {
    event.preventDefault();
    dismiss();
  } else if (event.key === 'Tab') {
    const controls = [...event.currentTarget.querySelectorAll('button, input, select, textarea')]
      .filter(control => !control.disabled && !control.closest('[hidden]'));
    const first = controls[0];
    const last = controls.at(-1);
    const boundary = event.shiftKey ? first : last;
    if (document.activeElement === boundary) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
}

function activateTab(id, moveFocus = false) {
  if (id !== 'overview' && !modelEditor.hidden) setModelEditing(false);
  for (const tab of tabs) {
    const selected = tab.getAttribute('aria-controls') === id;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    if (selected && moveFocus) tab.focus();
  }
}

function showDialog(title, text) {
  setText('dialog-title', title);
  setText('dialog-copy', text);
  dialog.showModal();
}

function modelCardText() {
  const metadata = modelVersionData(currentModel, selectedVersion());
  return '# ' + metadata.name + ' 模型說明\n\n'
    + (metadata.cardContent ? metadata.cardContent + '\n\n' : '')
    + '## 模型簡介\n' + (metadata.overview ?? '') + '\n\n'
    + '## 適用情境\n' + (metadata.use ?? '') + '\n\n'
    + '## 限制與注意事項\n' + (metadata.limitations ?? '') + '\n';
}

function setModelEditing(editing) {
  modelEditor.hidden = !editing;
  versionPicker.disabled = editing;
  document.querySelector('#model-actions').hidden = editing;
  document.querySelector('#overview').classList.toggle('editing', editing);
  document.querySelectorAll('[data-edit-field]').forEach(field => { field.hidden = !editing; });
  document.querySelectorAll('[data-edit-read]').forEach(field => { field.classList.toggle('edit-hidden', editing); });
  const metadata = currentModel && modelVersionData(currentModel, selectedVersion());
  document.querySelector('#detail-specs').hidden = !editing && !metadata?.sampleFiles && !metadata?.language;
  if (editing) renderModelIndustryEditor();
  else modelIndustrySelections.clear();
}

function modelForIndustryEditor() {
  return selectedVersion().metadata ? currentModel : { ...currentModel, country: modelEditor.elements.country.value };
}

function isModelAssignedToIndustry(industry, model) {
  return industry.modelIds?.includes(model.id) ?? industryCanAccessModel(industry, model);
}

function renderModelIndustryEditor() {
  const model = modelForIndustryEditor();
  modelIndustryOptions.innerHTML = industries.map(industry => {
    const restriction = industryModelRestriction(model, industry.rule);
    const checked = modelIndustrySelections.get(industry.id) ?? isModelAssignedToIndustry(industry, model);
    const mode = industry.modelIds == null ? '依規則自動納入' : '自訂模型清單';
    return `<label class="industry-rule">
      <input class="form-check-input" type="checkbox" value="${industry.id}"
        ${checked ? 'checked' : ''} ${restriction && !checked ? 'disabled' : ''}>
      <span><strong>${escapeHtml(industry.name)}</strong><small>${restriction || mode}</small></span>
    </label>`;
  }).join('');
}

function renderRecipeExample(recipe) {
  document.querySelector('#recipe-example').hidden = !recipe;
  if (!recipe) return;
  setText('recipe-example-name', recipe.name);
  setText('recipe-json', JSON.stringify(recipe.json, null, 2));
}

const modelEditButton = document.querySelector('#edit-model');
modelEditButton.addEventListener('click', () => {
  activateTab('overview');
  const metadata = modelVersionData(currentModel, selectedVersion());
  for (const key of ['country', 'type']) {
    const select = modelEditor.elements.namedItem(key);
    select.replaceChildren();
    addOptions(select, [metadata[key], ...modelCatalog.map(model => model[key])].filter(Boolean));
  }
  for (const key of ['name', 'publisher', 'country', 'type', 'language', 'overview', 'cardContent', 'use', 'limitations']) {
    modelEditor.elements.namedItem(key).value = metadata[key] ?? ({
      language: metadata.sampleFiles ? '多語言' : '',
      overview: metadata.description,
      cardContent: metadata.sampleFiles ? metadata.name + ' 模型說明' : ''
    })[key] ?? '';
  }
  setModelEditing(true);
  modelEditor.elements.namedItem('name').focus();
});

document.querySelector('#cancel-model-edit').addEventListener('click', () => {
  setModelEditing(false);
  modelEditButton.focus();
});

modelEditor.elements.country.addEventListener('change', () => {
  if (!modelEditor.hidden) renderModelIndustryEditor();
});

modelIndustryOptions.addEventListener('change', event => {
  const checkbox = event.target;
  const industry = industries.find(item => item.id === Number(checkbox.value));
  if (!industry || modelEditor.hidden) return;

  const model = modelForIndustryEditor();
  if (checkbox.checked === isModelAssignedToIndustry(industry, model)) modelIndustrySelections.delete(industry.id);
  else modelIndustrySelections.set(industry.id, checkbox.checked);
  if (!checkbox.checked && industryModelRestriction(model, industry.rule)) checkbox.disabled = true;
});

modelEditor.addEventListener('submit', event => {
  event.preventDefault();
  if (modelEditor.hidden) return;
  const changes = Object.fromEntries([...new FormData(modelEditor)].map(([key, value]) => [key, value.trim()]));
  if (!changes.name || !changes.publisher) {
    modelEditor.elements.namedItem(changes.name ? 'publisher' : 'name').focus();
    return;
  }
  const version = selectedVersion();
  const { name, ...metadata } = changes;
  currentModel.name = name;
  Object.assign(version.metadata ?? currentModel, metadata);
  saveModelIndustrySelections(currentModel, modelIndustrySelections);
  renderDetail(currentModel, version);
  document.title = currentModel.name + '｜Model Registry';
  renderList();
  modelEditButton.focus();
});

recipeRows.addEventListener('click', event => {
  const button = event.target.closest('[data-edit-recipe]');
  if (!button) return;
  const version = selectedVersion();
  editingRecipe = version.recipes[Number(button.dataset.editRecipe)];
  setText('recipe-editor-context', currentModel.name + ' ／ ' + version.number);
  const fields = recipeEditor.elements;
  for (const [key, values] of Object.entries({
    product: ['AFS Box', 'AFS AI Hub'],
    hardware: version.hardware,
    engine: ['vLLM']
  })) {
    const select = fields.namedItem(key);
    select.replaceChildren();
    addOptions(select, [...values, editingRecipe[key]]);
    select.value = editingRecipe[key];
  }
  fields.namedItem('name').value = editingRecipe.name;
  recipeJsonInput.value = JSON.stringify(editingRecipe.json, null, 2);
  recipeJsonInput.setCustomValidity('');
  recipeDialog.showModal();
});

const recipeJsonInput = document.querySelector('#recipe-editor-json');
recipeJsonInput.addEventListener('input', () => recipeJsonInput.setCustomValidity(''));
document.querySelectorAll('[data-close-recipe]').forEach(button => {
  button.addEventListener('click', () => recipeDialog.close());
});

recipeEditor.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(recipeEditor);
  const name = fields.get('name').trim();
  if (!name) {
    recipeEditor.elements.namedItem('name').focus();
    return;
  }
  let json;
  try {
    json = JSON.parse(fields.get('json'));
    if (!json || typeof json !== 'object' || Array.isArray(json)) throw new TypeError();
  } catch {
    recipeJsonInput.setCustomValidity('請輸入有效的 JSON 物件。');
    recipeJsonInput.reportValidity();
    return;
  }
  const product = fields.get('product');
  const hardware = fields.get('hardware');
  const engine = fields.get('engine');
  if (product !== editingRecipe.product) json.target_products = [product, ...(Array.isArray(json.target_products) ? json.target_products.slice(1) : [])];
  if (hardware !== editingRecipe.hardware) json.hardware = { ...json.hardware, profile: hardware };
  if (engine !== editingRecipe.engine) json.engine = { ...json.engine, name: engine };
  const index = selectedVersion().recipes.indexOf(editingRecipe);
  Object.assign(editingRecipe, {
    name, json,
    product: Array.isArray(json.target_products) && typeof json.target_products[0] === 'string' ? json.target_products[0] : product,
    hardware: typeof json.hardware?.profile === 'string' ? json.hardware.profile : hardware,
    engine: typeof json.engine?.name === 'string' ? json.engine.name : engine
  });
  recipeDialog.close();
  updateVersion();
  renderRecipeExample(editingRecipe);
  recipeRows.querySelector(`[data-edit-recipe="${index}"]`).focus();
});

withdrawButton.addEventListener('click', () => {
  const version = selectedVersion();
  if (version.status !== '已上架') return;
  setText('withdraw-model-name', currentModel.name);
  setText('withdraw-version-number', version.number);
  withdrawDialog.showModal();
});

document.querySelector('#withdraw-form').addEventListener('submit', event => {
  if (event.submitter?.value !== 'confirm') return;
  event.preventDefault();
  const version = selectedVersion();
  if (version.status !== '已上架') return;
  version.status = '下架';
  renderVersionChoices(currentModel, version.number);
  updateVersion();
  renderList();
  withdrawDialog.close();
  versionPicker.focus();
});

function updateCatalogFilters() {
  const filterOptions = [
    [typeFilter, modelCatalog.map(model => model.type)],
    [hardwareFilter, modelCatalog.flatMap(model => latestPublished(model).hardware)],
    [countryFilter, modelCatalog.map(model => model.country)]
  ];
  for (const [select, values] of filterOptions) {
    const existing = new Set([...select.options].map(option => option.value));
    addOptions(select, values.filter(value => !existing.has(value)));
  }
}

updateCatalogFilters();
query.addEventListener('input', modelPagination.reset);
[typeFilter, hardwareFilter, countryFilter].forEach(select => select.addEventListener('change', modelPagination.reset));
document.querySelector('#model-filters').addEventListener('submit', event => event.preventDefault());
window.addEventListener('hashchange', () => showRoute(true));

versionPicker.addEventListener('change', updateVersion);
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab.getAttribute('aria-controls')));
  tab.addEventListener('keydown', event => {
    const targetIndex = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (targetIndex === undefined) return;
    event.preventDefault();
    activateTab(tabs[targetIndex].getAttribute('aria-controls'), true);
  });
});
versionRows.addEventListener('click', event => {
  const button = event.target.closest('[data-version]');
  if (!button) return;
  versionPicker.value = button.dataset.version;
  updateVersion();
  activateTab('overview', true);
});
document.querySelectorAll('[data-preview]').forEach(button => {
  button.addEventListener('click', () => {
    const title = button.dataset.preview;
    const copy = title === '下載完整模型套件'
      ? '此原型使用示意版本資料，未附模型權重或完整套件。'
      : '此操作為示意入口。';
    showDialog(title, copy);
  });
});
detailView.addEventListener('click', event => {
  if (event.target.closest('button[data-readme]')) {
    const metadata = modelVersionData(currentModel, selectedVersion());
    showDialog('README.md', (metadata.readme ?? modelCardText()).replace(/^#+ /gm, ''));
  }
});
document.querySelector('#download-card').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([modelCardText()], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = currentModel.name + '-' + versionPicker.value + '-Model-Card.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const profileMenu = document.getElementById('profile-menu');
document.addEventListener('click', event => {
  if (profileMenu.open && !profileMenu.contains(event.target)) profileMenu.open = false;
});
profileMenu.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !profileMenu.open) return;
  event.preventDefault();
  profileMenu.open = false;
  profileMenu.querySelector('summary').focus();
});

for (const drawer of [dialog, recipeDialog, withdrawDialog]) {
  drawer.addEventListener('click', event => {
    if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
}

renderList();
showRoute();
