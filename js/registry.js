const versionPicker = document.querySelector('#version');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const dialog = document.querySelector('#preview-dialog');
const query = document.querySelector('#model-query');
const typeFilter = document.querySelector('#filter-type');
const hardwareFilter = document.querySelector('#filter-hardware');
const countryFilter = document.querySelector('#filter-country');
const listView = document.querySelector('#model-list');
const detailView = document.querySelector('#model-detail');
const versionRows = document.querySelector('#version-rows');
let currentModel;

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
}

function addOptions(select, values) {
  for (const value of new Set(values)) select.add(new Option(value, value));
}

function renderList() {
  const term = query.value.trim().toLocaleLowerCase();
  const results = modelCatalog.filter(model => {
    const latest = model.versions[0];
    return (model.name + ' ' + model.publisher).toLocaleLowerCase().includes(term)
      && (!typeFilter.value || model.type === typeFilter.value)
      && (!hardwareFilter.value || latest.hardware.includes(hardwareFilter.value))
      && (!countryFilter.value || model.country === countryFilter.value);
  });
  // Values interpolated below are bundled mock catalog data. The search term is only used for matching.
  document.querySelector('#model-rows').innerHTML = results.map(model => {
    const target = '#model/' + model.id;
    const latest = model.versions[0];
    const hardware = latest.hardware.map(item => '<span class="pill">' + item + '</span>').join('');
    const modelIcon = model.type === '向量模型' ? 'layers' : 'cube';
    return `<tr>
      <th scope="row"><a class="model-name" href="${target}">
        <span class="tile">${icon(modelIcon)}</span>
        <span>${model.name}<small>${model.description}</small></span>
      </a></th>
      <td>${model.publisher}</td><td>${model.type}</td>
      <td><span class="version-label">${latest.number}</span><span class="version-count">${model.versions.length} 個版本</span></td>
      <td><div class="hardware-tags">${hardware}</div></td><td>${model.country}</td>
      <td><a class="btn model-action" href="${target}" aria-label="查看 ${model.name}">${icon('right')}</a></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="7">查無符合條件的模型</td></tr>';
  setText('model-count', '共 ' + results.length + ' 筆模型');
}

function selectedVersion() {
  return currentModel.versions.find(version => version.number === versionPicker.value);
}

function updateVersion() {
  const version = selectedVersion();
  setText('context', version.context ?? '—');
  setText('size', version.size ?? '—');
  setText('use-cases', version.use ?? '');
  setText('recipe-count', version.recipes.length + ' 份配方');
  document.querySelector('#hardware-note').innerHTML = '目標硬體 ' + version.hardware.join('、')
    + ' <span class="pill pending">適用性待驗證</span>';
  document.querySelector('#recipe-summary').innerHTML = version.recipes.map(recipe =>
    '<tr><th scope="row">' + recipe.hardwareLabel + '</th><td>' + recipe.product + '</td><td>' + recipe.engine + '</td></tr>'
  ).join('') || '<tr><td colspan="3">尚無配方資料</td></tr>';
  document.querySelector('#recipe-table').innerHTML = version.recipes.map(recipe =>
    '<tr><td>' + recipe.name + '</td><td>' + recipe.product + '</td><td>' + recipe.hardware + '</td><td>' + recipe.engine + '</td></tr>'
  ).join('') || '<tr><td colspan="4">尚無配方資料</td></tr>';
  versionRows.querySelectorAll('[data-version]').forEach(button => {
    const current = button.dataset.version === versionPicker.value;
    button.textContent = current ? '目前查看' : '查看此版本';
    button.setAttribute('aria-current', String(current));
  });
}

function renderDetail(model) {
  currentModel = model;
  setText('detail-name', model.name);
  setText('detail-meta', [model.publisher === 'TWAI' ? '台智雲' : model.publisher, model.country, model.type].join(' · '));
  setText('detail-intro', model.overview ?? model.description);
  versionPicker.replaceChildren(...model.versions.map(version => new Option(version.number, version.number)));
  document.querySelector('#detail-usage').hidden = !model.sampleFiles;
  document.querySelector('#detail-specs').hidden = !model.sampleFiles;
  document.querySelector('#file-list').hidden = !model.sampleFiles;
  document.querySelector('#files-empty').hidden = !!model.sampleFiles;
  document.querySelector('#download-card').hidden = !model.sampleFiles;
  document.querySelector('#detail-specs details').open = false;
  versionRows.innerHTML = model.versions.map((version, index) => `<tr>
    <td>${version.number}</td><td><span class="pill state">已上架</span>${index === 0 ? ' <span class="pill">最新上架</span>' : ''}</td>
    <td>${version.date ?? '—'}</td><td>${version.notes ?? '—'}</td>
    <td><button class="recipe-link" type="button" data-version="${version.number}">查看此版本</button></td>
  </tr>`).join('');
  updateVersion();
  activateTab('overview');
}

function showRoute(moveFocus = false) {
  const model = modelCatalog.find(item => location.hash === '#model/' + item.id);
  const isDetail = Boolean(model);
  listView.hidden = isDetail;
  detailView.hidden = !isDetail;
  document.querySelector('#detail-crumb').hidden = !isDetail;
  document.querySelector('#detail-chevron').toggleAttribute('hidden', !isDetail);
  document.querySelector('#models-crumb').setAttribute('aria-current', isDetail ? 'false' : 'page');
  document.title = (model ? model.name : '模型管理') + '｜Model Registry';
  if (model) renderDetail(model);
  if (moveFocus) document.getElementById(isDetail ? 'detail-name' : 'list-heading').focus();
}

function activateTab(id, moveFocus = false) {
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
  const version = selectedVersion();
  return '# ' + currentModel.name + ' ' + version.number + '\n\n'
    + '## 適用情境\n' + version.use + '\n\n'
    + '## 使用限制\n輸出內容應經人工核對。部署前請確認硬體適用性及啟動配方。\n'
    + '授權條款待確認。\n\n'
    + '## 常用規格\n繁體中文、英文 · 8B · ' + version.context + ' · FP16\n';
}

addOptions(typeFilter, modelCatalog.map(model => model.type));
addOptions(hardwareFilter, modelCatalog.flatMap(model => model.versions[0].hardware));
addOptions(countryFilter, modelCatalog.map(model => model.country));
query.addEventListener('input', renderList);
[typeFilter, hardwareFilter, countryFilter].forEach(select => select.addEventListener('change', renderList));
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
document.querySelectorAll('[data-tab]').forEach(button => {
  button.addEventListener('click', () => activateTab(button.dataset.tab, true));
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
document.querySelectorAll('[data-readme]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    showDialog('README.md', modelCardText().replace(/^#+ /gm, ''));
  });
});
document.querySelector('#download-card').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([modelCardText()], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = currentModel.name + '-' + versionPicker.value + '-Model-Card.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

renderList();
showRoute();
