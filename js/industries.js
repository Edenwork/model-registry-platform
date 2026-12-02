const industryRows = document.getElementById('industry-rows');
const industryModal = document.getElementById('industry-modal');
const industryEditor = document.getElementById('industry-editor');
const industryName = industryEditor.elements.name;
const industryRule = industryEditor.elements.rule;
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

function renderIndustries() {
  const publishedModels = modelCatalog.filter(model => model.versions.some(version => version.status === '已上架'));
  industryRows.innerHTML = industries.map(industry => {
    const name = escapeHtml(industry.name);
    const restricted = industry.rule === 'restricted';
    const availableModels = restricted
      ? publishedModels.filter(model => !chinaPublisherCountries.has(model.country.trim().toLowerCase()))
      : publishedModels;
    const modelLinks = availableModels.map(model =>
      `<li><a class="pill" href="#model/${escapeHtml(model.id)}">${escapeHtml(model.name)}</a></li>`
    ).join('');
    return `<tr data-industry-id="${industry.id}">
      <th scope="row">${name}</th>
      <td><span class="pill ${restricted ? 'pending' : ''}">${industryRuleLabels[industry.rule]}</span></td>
      <td>${modelLinks ? `<ul class="industry-models">${modelLinks}</ul>` : '<span class="industry-model-empty">目前無可取用模型</span>'}</td>
      <td><button class="btn" type="button" data-industry-edit aria-label="編輯 ${name}">編輯</button></td>
    </tr>`;
  }).join('');
}

function updateIndustryEditor() {
  industrySave.disabled = !industryName.value.trim() || !Object.hasOwn(industryRuleLabels, industryRule.value);
}

function openIndustryModal(trigger, industry) {
  editingIndustry = industry;
  industryTrigger = trigger;
  industryEditor.reset();
  industryName.setCustomValidity('');
  if (industry) {
    industryName.value = industry.name;
    industryRule.value = industry.rule;
  }
  setText('industry-modal-title', industry ? '編輯產業' : '新增產業');
  updateIndustryEditor();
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
  Object.assign(industry, { name, rule });
  if (!editingIndustry) industries.push(industry);
  renderIndustries();
  closeIndustryModal(false);
  industryRows.querySelector('[data-industry-id="' + industry.id + '"] [data-industry-edit]').focus();
});
