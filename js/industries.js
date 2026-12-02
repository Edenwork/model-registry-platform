const industryRows = document.getElementById('industry-rows');
const industryPagination = createListPagination('industry', '產業', renderIndustries);
const industryModal = document.getElementById('industry-modal');
const industryEditor = document.getElementById('industry-editor');
const industryName = industryEditor.elements.name;
const industryRule = industryEditor.elements.rule;
const industryModelMode = industryEditor.elements.modelMode;
const industryModelPicker = document.getElementById('industry-model-picker');
const industryModelOptions = document.getElementById('industry-model-options');
const industryModelQuery = document.getElementById('industry-model-query');
const industrySave = industryEditor.querySelector('[type="submit"]');
const addIndustryButton = document.getElementById('add-industry');
const industries = [
  { id: 1, name: '金融業', rule: 'restricted' },
  { id: 2, name: '製造業', rule: 'standard' },
  { id: 3, name: '零售業', rule: 'standard' }
];
const industryRuleLabels = {
  standard: document.getElementById('industry-standard-label').textContent,
  restricted: document.getElementById('industry-restricted-label').textContent
};
const chinaPublisherCountries = new Set(['中國', '中国', '中華人民共和國', '中华人民共和国', 'china', 'cn', 'chn', 'prc']);
let editingIndustry;
let industryTrigger;
let selectedIndustryModels;

function industryModelRestriction(model, rule) {
  if (rule === 'restricted' && chinaPublisherCountries.has(model.country.trim().toLowerCase())) {
    return '不符合產業取用規則';
  }
  return model.versions.some(version => version.status === '已上架') ? '' : '目前沒有上架版本';
}

function industryCanAccessModel(industry, model) {
  return !industryModelRestriction(model, industry.rule)
    && (industry.modelIds == null || industry.modelIds.includes(model.id));
}

function saveModelIndustrySelections(model, selections) {
  for (const industry of industries) {
    if (!selections.has(industry.id)) continue;
    const selected = selections.get(industry.id);
    if (selected && industryModelRestriction(model, industry.rule)) continue;

    if (industry.modelIds == null) {
      if (selected) continue;
      industry.modelIds = modelCatalog.filter(item => industryCanAccessModel(industry, item)).map(item => item.id);
    }
    if (selected && !industry.modelIds.includes(model.id)) industry.modelIds.push(model.id);
    if (!selected) industry.modelIds = industry.modelIds.filter(id => id !== model.id);
  }
}

function renderIndustries(focusIndustry) {
  industryRows.innerHTML = industryPagination.visibleRows(industries, focusIndustry).map(industry => {
    const name = escapeHtml(industry.name);
    const restricted = industry.rule === 'restricted';
    const availableModels = modelCatalog.filter(model => industryCanAccessModel(industry, model));
    const modelLinks = availableModels.map(model =>
      `<li><a class="pill" href="#model/${escapeHtml(model.id)}">${escapeHtml(model.name)}</a></li>`
    ).join('');
    return `<tr data-industry-id="${industry.id}">
      <th scope="row">${name}</th>
      <td><span class="pill ${restricted ? 'pending' : ''}">${industryRuleLabels[industry.rule]}</span></td>
      <td>${modelLinks ? `<ul class="industry-models">${modelLinks}</ul>` : '<span class="industry-model-empty">目前無可取用模型</span>'}</td>
      <td><button class="btn" type="button" data-industry-edit aria-label="編輯 ${name}">編輯</button></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="4">目前無產業資料</td></tr>';
}

function updateIndustryEditor() {
  industrySave.disabled = !industryName.value.trim() || !Object.hasOwn(industryRuleLabels, industryRule.value);
}

function updateIndustryModelCount() {
  const available = modelCatalog.filter(model =>
    selectedIndustryModels.has(model.id) && !industryModelRestriction(model, industryRule.value)
  ).length;
  const selected = selectedIndustryModels.size;
  setText('industry-model-count', selected === available
    ? '已選 ' + selected + ' 個模型'
    : '已選 ' + selected + ' 個模型，目前可取用 ' + available + ' 個');
}

function renderIndustryModelPicker() {
  const custom = industryModelMode.value === 'custom';
  document.getElementById('industry-model-custom').disabled = !industryRule.value;
  industryModelPicker.hidden = !custom;
  if (!custom) return;

  const rule = industryRule.value;
  selectedIndustryModels ??= new Set(modelCatalog.filter(model => !industryModelRestriction(model, rule)).map(model => model.id));
  const query = industryModelQuery.value.trim().toLowerCase();
  const results = modelCatalog.filter(model =>
    model.name.toLowerCase().includes(query) || model.publisher.toLowerCase().includes(query)
  );
  industryModelOptions.innerHTML = results.map(model => {
    const reason = industryModelRestriction(model, rule);
    const selected = selectedIndustryModels.has(model.id);
    return `<li><label>
      <input class="form-check-input" type="checkbox" value="${escapeHtml(model.id)}"
        ${selected ? 'checked' : ''} ${reason && !selected ? 'disabled' : ''}>
      <span>${escapeHtml(model.name)}<small>${reason || escapeHtml(model.publisher)}</small></span>
    </label></li>`;
  }).join('');
  document.getElementById('industry-model-no-results').hidden = results.length > 0;
  updateIndustryModelCount();
}

function openIndustryModal(trigger, industry) {
  editingIndustry = industry;
  industryTrigger = trigger;
  industryEditor.reset();
  industryModelOptions.replaceChildren();
  selectedIndustryModels = industry?.modelIds == null ? undefined : new Set(industry.modelIds);
  industryName.setCustomValidity('');
  if (industry) {
    industryName.value = industry.name;
    industryRule.value = industry.rule;
  }
  industryModelMode.value = selectedIndustryModels ? 'custom' : 'auto';
  setText('industry-modal-title', industry ? '編輯產業' : '新增產業');
  updateIndustryEditor();
  renderIndustryModelPicker();
  industryModal.hidden = false;
  workspaceShell.inert = true;
  industryName.focus();
}

function closeIndustryModal(restoreFocus = true) {
  industryModal.hidden = true;
  workspaceShell.inert = false;
  if (restoreFocus) industryTrigger?.focus();
  editingIndustry = undefined;
  industryTrigger = undefined;
  selectedIndustryModels = undefined;
}

addIndustryButton.addEventListener('click', () => openIndustryModal(addIndustryButton));

industryRows.addEventListener('click', event => {
  const button = event.target.closest('[data-industry-edit]');
  if (!button) return;
  const id = Number(button.closest('[data-industry-id]').dataset.industryId);
  const industry = industries.find(item => item.id === id);
  if (industry) openIndustryModal(button, industry);
});

industryModal.addEventListener('click', event => {
  if (event.target.closest('[data-close-industry]') || !event.target.closest('.modal-content')) closeIndustryModal();
});

industryModal.addEventListener('keydown', event => handleAdminModalKeyboard(event, closeIndustryModal));

industryName.addEventListener('input', () => industryName.setCustomValidity(''));
industryEditor.addEventListener('input', updateIndustryEditor);
industryEditor.addEventListener('change', event => {
  if (event.target.matches('[name="rule"], [name="modelMode"]')) renderIndustryModelPicker();
});
industryModelQuery.addEventListener('input', renderIndustryModelPicker);
industryModelOptions.addEventListener('change', event => {
  const checkbox = event.target;
  const model = modelCatalog.find(item => item.id === checkbox.value);
  if (!model) return;
  const restricted = Boolean(industryModelRestriction(model, industryRule.value));
  if (checkbox.checked && !restricted) selectedIndustryModels.add(model.id);
  else selectedIndustryModels.delete(model.id);
  if (restricted) {
    checkbox.checked = false;
    checkbox.disabled = true;
    industryModelQuery.focus();
  }
  updateIndustryModelCount();
});

industryEditor.addEventListener('submit', event => {
  event.preventDefault();
  if (industryModal.hidden || industrySave.disabled) return;

  const name = industryName.value.trim();
  const rule = industryRule.value;
  if (industries.some(industry => industry !== editingIndustry && industry.name.toLowerCase() === name.toLowerCase())) {
    industryName.setCustomValidity('此產業名稱已存在。');
    industryName.reportValidity();
    return;
  }

  const industry = editingIndustry ?? { id: industries.length + 1 };
  const modelIds = industryModelMode.value === 'custom' ? [...selectedIndustryModels] : null;
  Object.assign(industry, { name, rule, modelIds });
  if (!editingIndustry) industries.push(industry);
  renderIndustries(industry);
  closeIndustryModal(false);
  industryRows.querySelector('[data-industry-id="' + industry.id + '"] [data-industry-edit]').focus();
});
