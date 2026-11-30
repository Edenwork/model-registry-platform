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
  // Values interpolated below are bundled mock catalog data. The search term is only used for matching.
  document.querySelector('#model-rows').innerHTML = results.map(model => {
    const target = '#model/' + model.id;
    const latest = latestPublished(model);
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
      <td><a class="btn model-action" href="${target}" aria-label="查看 ${model.name}">查看</a></td>
    </tr>`;
  }).join('') || '<tr><td class="list-empty" colspan="7">查無符合條件的模型</td></tr>';
  setText('model-count', '共 ' + results.length + ' 筆模型');
}

function selectedVersion() {
  return currentModel.versions.find(version => version.number === versionPicker.value);
}

function updateVersion() {
  const version = selectedVersion();
  setText('context', currentModel.context ?? '—');
  setText('download-version', '版本 ' + version.number);
  setText('size', currentModel.size ?? '—');
  setText('specification-size', currentModel.size ?? '—');
  setText('use-cases', currentModel.use ?? '');
  setText('limitations', currentModel.limitations ?? '');
  setText('status', version.status);
  document.querySelector('#status').classList.toggle('state-draft', version.status === '編輯中');
  document.querySelector('#recipe-table').innerHTML = version.recipes.map(recipe =>
    '<tr><td>' + recipe.name + '</td><td>' + recipe.product + '</td><td>' + recipe.hardware + '</td><td>' + recipe.engine + '</td></tr>'
  ).join('') || '<tr><td colspan="4">尚無配方資料</td></tr>';
  const example = version.recipes.find(recipe => recipe.json);
  document.querySelector('#recipe-example').hidden = !example;
  if (example) {
    setText('recipe-example-name', example.name);
    setText('recipe-json', JSON.stringify(example.json, null, 2));
  }
  versionRows.querySelectorAll('[data-version]').forEach(button => {
    const current = button.dataset.version === versionPicker.value;
    button.closest('tr').querySelector('[data-current-version]').hidden = !current;
    button.setAttribute('aria-current', String(current));
  });
}

function renderDetail(model) {
  currentModel = model;
  setText('detail-name', model.name);
  setText('detail-crumb', model.name);
  const labels = [model.precision, model.quantization, model.type].filter(Boolean);
  const tags = labels.map(label => {
    const tag = document.createElement('span');
    tag.className = 'pill';
    tag.textContent = label;
    return tag;
  });
  document.querySelector('#detail-meta').replaceChildren(...tags);
  setText('detail-publisher', model.publisher);
  setText('detail-country', model.country);
  setText('detail-type', model.type);
  setText('detail-precision', model.precision ?? '');
  setText('detail-quantization', model.quantization ?? '');
  setText('detail-intro', model.overview ?? model.description);
  const published = latestPublished(model);
  versionPicker.replaceChildren(...model.versions.map(version =>
    new Option(version.number + (version === published && version.status === '已上架' ? '　最新上架' : ''), version.number)
  ));
  versionPicker.value = published.number;
  document.querySelector('#detail-use').hidden = !model.use;
  document.querySelector('#detail-limitations').hidden = !model.limitations;
  document.querySelector('#model-card-source').hidden = !model.sampleFiles;
  document.querySelector('#model-card-attachments').hidden = !model.sampleFiles;
  document.querySelectorAll('[data-technical-spec]').forEach(field => {
    field.hidden = !model.sampleFiles;
  });
  document.querySelector('#detail-specs').hidden = !model.sampleFiles;
  document.querySelector('#file-list').hidden = !model.sampleFiles;
  document.querySelector('#files-empty').hidden = !!model.sampleFiles;
  document.querySelector('#download-card').hidden = !model.sampleFiles;
  versionRows.innerHTML = model.versions.map(version => `<tr>
    <td>${version.number}${version === published && version.status === '已上架' ? ' <span class="pill">最新上架</span>' : ''}
      <span class="pill" data-current-version hidden>目前查看</span>
    </td>
    <td><span class="pill ${version.status === '編輯中' ? 'state-draft' : version.status === '已上架' ? 'state' : ''}">${version.status}</span></td>
    <td>${version.date ?? '—'}</td><td>${version.notes ?? '—'}</td>
    <td><button class="recipe-link" type="button" data-version="${version.number}" aria-label="查看 ${version.number}">查看</button></td>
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
  return '# ' + currentModel.name + ' 模型說明\n\n'
    + '## 模型簡介\n' + currentModel.overview + '\n\n'
    + '## 適用情境\n' + currentModel.use + '\n\n'
    + '## 限制與注意事項\n' + currentModel.limitations + '\n';
}

addOptions(typeFilter, modelCatalog.map(model => model.type));
addOptions(hardwareFilter, modelCatalog.flatMap(model => latestPublished(model).hardware));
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
      : title === '編輯模型' && currentModel?.sampleFiles
        ? '模型名稱：' + currentModel.name + '\n'
          + '發行商：' + currentModel.publisher + '\n'
          + '發行國籍：' + currentModel.country + '\n'
          + '模型類型：' + currentModel.type + '\n'
          + '支援語言：多語言\n下列欄位依套件解析結果顯示。\n'
          + '精度：FP4　量化標示：NVFP4　模型參數量：30.7B\n'
          + '模型架構：Gemma 4　模型上下文長度：256K tokens　模型格式：Safetensors\n\n'
          + modelCardText().replace(/^#+ /gm, '')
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
