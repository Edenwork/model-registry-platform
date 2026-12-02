const createView = document.getElementById('model-create');
const createBasic = document.getElementById('create-basic');
const createReview = document.getElementById('create-review');
const createFolder = document.getElementById('create-folder');
const createPickFolder = document.getElementById('create-pick-folder');
const createParse = document.getElementById('create-parse');
const createConfirm = document.getElementById('create-confirm');
const createPackageError = document.getElementById('create-package-error');
const createStages = [...createView.querySelectorAll('[data-create-stage]')];
const createSteps = [...createView.querySelectorAll('.create-steps li')];
const parseStatuses = [...createView.querySelectorAll('[data-parse-status]')];
const requiredModelInfo = { publisher: '發行商', country: '發行國籍', type: '模型類型' };
let modelPackage;
let parsedPackage;
let createRoute;
let updatingModel;
let updatingFrom;

function showCreateStage(stage, focus = true) {
  const step = stage === 'basic' ? 0 : stage === 'package' ? 1 : 2;
  createSteps.forEach((item, index) => {
    if (index === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  createStages.forEach(panel => { panel.hidden = panel.dataset.createStage !== stage; });
  const context = document.getElementById('create-context');
  context.hidden = !updatingModel && step === 0;
  if (focus) createStages.find(panel => !panel.hidden).querySelector('h2').focus();
}

function suggestVersion(model, version) {
  const suffix = version.number.match(/\d+$/);
  if (!suffix) return '';
  const prefix = version.number.slice(0, suffix.index);
  let number = BigInt(suffix[0]);
  const existing = new Set(model.versions.map(item => item.number.toLowerCase()));
  let suggestion;
  do {
    number += 1n;
    suggestion = prefix + String(number).padStart(suffix[0].length, '0');
  } while (existing.has(suggestion.toLowerCase()));
  return suggestion;
}

function resetModelCreation(model, version) {
  createRoute = location.hash;
  updatingModel = model;
  updatingFrom = version;
  createBasic.reset();
  createReview.reset();
  createFolder.value = '';
  createBasic.querySelectorAll('input').forEach(field => field.setCustomValidity(''));
  createBasic.querySelectorAll('[data-update-version]').forEach(field => { field.hidden = !model; });
  const name = createBasic.elements.modelName;
  const number = createBasic.elements.version;
  name.readOnly = Boolean(model);
  if (model) {
    name.value = model.name;
    number.value = suggestVersion(model, version);
    number.setAttribute('aria-describedby', 'create-version-help');
  } else {
    number.removeAttribute('aria-describedby');
  }
  const back = model ? modelVersionHash(model, version) : '#models';
  document.getElementById('create-return').href = back;
  document.getElementById('create-cancel').href = back;
  document.getElementById('create-current-version').value = version?.number ?? '';
  document.getElementById('create-basic-help').hidden = Boolean(model);
  setText('create-return-label', model ? '返回模型' : '返回列表');
  setText('create-heading', model ? '更新版本' : '新增模型');
  setText('create-basic-title', model ? '版本資料' : '模型與初始版本');
  setText('create-version-label', model ? '新版本號' : '初始版本號');
  setText('create-context', model ? model.name + ' ／ 目前查看 ' + version.number : '');
  setText('create-success-title', model ? '模型版本已建立' : '模型與初始版本已建立');
  setText('create-success-help', model ? '可前往模型詳情查看新版本。' : '可前往模型詳情查看資料與初始版本。');
  createReview.querySelector('details').open = false;
  selectModelPackage();
  showCreateStage('basic', false);
}

function selectModelPackage(selection) {
  modelPackage = selection;
  parsedPackage = undefined;
  createPackageError.hidden = true;
  createParse.disabled = !selection;
  document.getElementById('create-package-details').hidden = !selection;
  createPickFolder.textContent = selection ? '重新選擇模型資料夾' : '選擇模型資料夾';
  if (!selection) return;
  setText('create-folder-name', selection.name);
  setText('create-file-count', selection.entries.length);
  setText('create-total-size', selection.size);
}

function formatPackageSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const unit = bytes ? Math.min(Math.floor(Math.log10(bytes) / 3), units.length - 1) : 0;
  return new Intl.NumberFormat('zh-Hant-TW', { maximumFractionDigits: unit ? 2 : 0 })
    .format(bytes / 1000 ** unit) + ' ' + units[unit];
}

function validateNewVersion() {
  const input = createBasic.elements.version;
  const number = input.value.trim();
  const duplicate = updatingModel?.versions.some(version => version.number.toLowerCase() === number.toLowerCase());
  input.setCustomValidity(!number ? (updatingModel ? '請輸入新版本號。' : '請輸入初始版本號。')
    : duplicate ? '這個版本號已存在，請輸入其他版本號。' : '');
  return input.reportValidity();
}

createBasic.addEventListener('input', event => event.target.setCustomValidity(''));
createBasic.addEventListener('submit', event => {
  event.preventDefault();
  const name = createBasic.elements.modelName;
  const version = createBasic.elements.version;
  if (!name.value.trim()) {
    name.setCustomValidity('請輸入模型名稱。');
    name.reportValidity();
    return;
  }
  if (!validateNewVersion()) return;
  name.value = name.value.trim();
  version.value = version.value.trim();
  const versionContext = name.value + ' ／ ' + (updatingModel ? '新版本 ' : '初始版本 ') + version.value;
  if (!updatingModel) setText('create-context', versionContext);
  const shortContext = updatingModel ? name.value + ' ／ ' + version.value : versionContext;
  setText('create-progress-context', shortContext);
  setText('create-review-context', versionContext);
  setText('create-success-context', shortContext);
  showCreateStage('package');
});

createView.querySelectorAll('[data-create-back]').forEach(button => {
  button.addEventListener('click', () => showCreateStage(button.dataset.createBack));
});

createPickFolder.addEventListener('click', () => {
  createFolder.value = '';
  createFolder.click();
});

createFolder.addEventListener('change', () => {
  const files = [...createFolder.files];
  if (!files.length) return;
  const entries = files.map(file => ({
    path: (file.webkitRelativePath || file.name).split('/').slice(file.webkitRelativePath ? 1 : 0).join('/'),
    file
  }));
  selectModelPackage({
    name: files[0].webkitRelativePath.split('/')[0] || files[0].name,
    entries,
    size: formatPackageSize(files.reduce((total, file) => total + file.size, 0))
  });
});

document.getElementById('create-example').addEventListener('click', () => {
  const recipe = gemmaRecipe('GB300', 'AFS Box', createBasic.elements.version.value).json;
  const files = {
    'config.json': JSON.stringify({
      publisher: updatingModel ? undefined : 'TWAI', registry_model_type: updatingModel?.type ?? '多模態模型', torch_dtype: 'float4',
      quantization_config: { quant_type: 'NVFP4' }, architectures: ['Gemma4ForConditionalGeneration'],
      description: '支援文字與圖片理解。', use_cases: '文字生成、摘要、影像理解', limitations: '重要結果需人工核對'
    }),
    'model.safetensors.index.json': JSON.stringify({
      weight_map: { embedding: 'model-00001-of-00002.safetensors', output: 'model-00002-of-00002.safetensors' }
    }),
    'README.md': (updatingModel?.name ?? 'FFM-Gemma 4 31B NVFP4') + ' 模型說明。支援文字與圖片理解。',
    'gb300-recipe.json': JSON.stringify(recipe),
    'model-00001-of-00002.safetensors': '',
    'model-00002-of-00002.safetensors': '',
    'tokenizer.json': '',
    'tokenizer_config.json': '',
    'generation_config.json': ''
  };
  selectModelPackage({
    name: updatingModel?.id ?? 'ffm-gemma-4-31b-nvfp4',
    entries: Object.entries(files).map(([path, content]) => ({ path, file: new File([content], path) })),
    size: '32.67 GB',
    example: true
  });
});

async function readPackageJson(entry) {
  try {
    const value = JSON.parse(await entry.file.text());
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError();
    return value;
  } catch {
    throw new Error('無法讀取 ' + entry.path + '，請確認檔案是有效的 JSON 物件。');
  }
}

const weightFormats = {
  safetensors: 'Safetensors', gguf: 'GGUF', bin: 'PyTorch', pt: 'PyTorch',
  pth: 'PyTorch', onnx: 'ONNX', h5: 'HDF5', msgpack: 'Flax'
};

function weightFormat(path) {
  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
  return path.includes('.') && Object.hasOwn(weightFormats, extension) ? weightFormats[extension] : '';
}

async function checkPackageWeights(entries) {
  const formats = [...new Set(entries.map(entry => weightFormat(entry.path)).filter(Boolean))];
  const indexes = entries.filter(entry => /\.(?:safetensors|bin)\.index\.json$/i.test(entry.path));
  if (!formats.length && !indexes.length) throw new Error('套件內找不到支援的模型權重檔。請重新選擇模型資料夾。');
  const paths = new Set(entries.map(entry => entry.path));
  for (const index of indexes) {
    const { weight_map: weightMap } = await readPackageJson(index);
    const shards = Object.values(weightMap ?? {});
    if (!weightMap || typeof weightMap !== 'object' || Array.isArray(weightMap) || !shards.length) {
      throw new Error(index.path + ' 缺少有效的權重分片索引。');
    }
    const folder = index.path.slice(0, index.path.lastIndexOf('/') + 1);
    const missing = shards.find(shard => typeof shard !== 'string' || !paths.has(folder + shard.replace(/^\.\//, '')));
    if (missing !== undefined) throw new Error(index.path + ' 指向缺少的權重分片：' + missing);
  }
  return { format: formats.join('、'), checkResult: indexes.length ? '權重索引核對完成' : '已找到模型權重檔' };
}

function textValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

async function parseModelPackage(entries, weights) {
  const configEntry = entries.find(entry => entry.path.toLowerCase() === 'config.json');
  const readme = entries.find(entry => entry.path.toLowerCase() === 'readme.md');
  const config = configEntry ? await readPackageJson(configEntry) : {};
  const cardContent = readme ? await readme.file.text() : '';
  const recipeEntries = entries.filter(entry => /(?:^|[\/_-])recipe(?:\.json|s\/[^/]+\.json)$/i.test(entry.path));
  const recipes = [];
  for (const entry of recipeEntries) {
    const json = await readPackageJson(entry);
    const hardware = textValue(json.hardware?.profile);
    const recipe = {
      name: textValue(json.name) || (hardware ? hardware + ' 部署配方' : entry.file.name.replace(/\.json$/i, '')),
      product: textValue(Array.isArray(json.target_products) ? json.target_products[0] : ''),
      hardware,
      engine: textValue(json.engine?.name),
      json
    };
    recipes.push({ ...recipe, source: entry.path });
  }

  const dtype = textValue(config.dtype) || textValue(config.torch_dtype);
  const precisions = { float4: 'FP4', float8: 'FP8', float16: 'FP16', bfloat16: 'BF16', float32: 'FP32' };
  return {
    ...weights, readme, recipes,
    fields: {
      publisher: textValue(config.publisher),
      country: textValue(config.publisher_country),
      type: textValue(config.registry_model_type) || (config.vision_config ? '多模態模型' : ''),
      precision: Object.hasOwn(precisions, dtype) ? precisions[dtype] : dtype,
      quantization: textValue(config.quantization_config?.quant_type) || textValue(config.quantization_config?.quant_method),
      format: weights.format,
      architecture: textValue(config.architectures?.[0]) || textValue(config.model_type),
      context: Number.isFinite(config.max_position_embeddings) ? config.max_position_embeddings + ' tokens' : '',
      overview: textValue(config.description), cardContent, use: textValue(config.use_cases),
      limitations: textValue(config.limitations)
    }
  };
}

function updateParseProgress(completed) {
  document.getElementById('create-progress').value = completed;
  parseStatuses.forEach((item, index) => {
    item.textContent = index < completed ? '已完成' : index === completed ? '處理中' : '等待中';
    item.classList.toggle('state', index < completed);
    item.classList.toggle('pending', index === completed);
  });
}

function showParsedPackage(selection, result) {
  const previous = updatingModel ? modelVersionData(updatingModel, updatingFrom) : {};
  const options = {
    country: ['台灣', '美國', '日本', '南韓', '中國', '法國', '英國', '德國', '加拿大', '其他'],
    type: ['多模態模型', '語言模型', '推理模型', '向量模型', '其他']
  };
  for (const [key, choices] of Object.entries(options)) {
    const select = createReview.elements[key];
    select.replaceChildren(select.options[0]);
    addOptions(select, [...choices, ...modelCatalog.map(model => model[key]), previous[key], result.fields[key]].filter(Boolean));
  }
  for (const [key, value] of Object.entries(result.fields)) {
    createReview.elements[key].value = value || (key === 'country' ? '' : previous[key] ?? '');
  }
  document.getElementById('create-card-source').hidden = !result.readme;
  setText('create-review-size', selection.size);
  setText('create-review-count', selection.entries.length);
  setText('create-check-result', result.checkResult);
  document.getElementById('create-recipe-empty').hidden = Boolean(result.recipes.length);
  document.getElementById('create-recipes').replaceChildren(...result.recipes.map(recipe => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = recipe.name;
    const source = document.createElement('p');
    source.textContent = '來源 ' + recipe.source;
    const details = document.createElement('p');
    details.textContent = [recipe.product, recipe.hardware, recipe.engine].filter(Boolean).join(' ／ ');
    item.append(name, source, details);
    return item;
  }));
  updateCreateReview();
  showCreateStage('review');
}

createParse.addEventListener('click', async () => {
  const selection = modelPackage;
  if (!selection) return;
  if (parsedPackage) {
    showCreateStage('review');
    return;
  }
  const isActive = () => !createView.hidden && modelPackage === selection && location.hash === createRoute;
  createPackageError.hidden = true;
  updateParseProgress(0);
  showCreateStage('progress');
  // Leave time for the progress state to paint, even when metadata is ready immediately.
  const afterPaint = () => new Promise(resolve => {
    if (document.hidden) resolve();
    else if (selection.example) setTimeout(resolve, 250);
    else requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
  try {
    await afterPaint();
    if (!isActive()) return;
    updateParseProgress(1);
    const weights = await checkPackageWeights(selection.entries);
    if (!isActive()) return;
    updateParseProgress(2);
    const result = await parseModelPackage(selection.entries, weights);
    await afterPaint();
    if (!isActive()) return;
    updateParseProgress(3);
    parsedPackage = result;
    showParsedPackage(selection, result);
  } catch (error) {
    if (!isActive()) return;
    showCreateStage('package');
    createPackageError.hidden = false;
    createPackageError.textContent = error.message || '無法讀取模型套件，請重新選擇資料夾。';
  }
});

function updateCreateReview() {
  const missing = Object.entries(requiredModelInfo).filter(([key]) => !createReview.elements[key].value.trim());
  const ready = missing.length === 0;
  const status = document.getElementById('create-review-status');
  status.classList.toggle('state', ready);
  status.classList.toggle('pending', !ready);
  status.textContent = ready ? '必要資料已確認' : '待補填或確認';
  setText('create-missing', ready ? '' : '待補填 ' + missing.map(([, label]) => label).join('、'));
  createConfirm.disabled = !ready;
  return ready;
}

createReview.addEventListener('input', updateCreateReview);
createReview.addEventListener('change', updateCreateReview);

createReview.addEventListener('submit', event => {
  event.preventDefault();
  if (createReview.hidden || !parsedPackage || !updateCreateReview()) return;
  if (updatingModel?.versions.some(version => version.number.toLowerCase() === createBasic.elements.version.value.toLowerCase())) {
    showCreateStage('basic');
    validateNewVersion();
    return;
  }

  const fields = Object.fromEntries([...new FormData(createReview)].map(([key, value]) => [key, value.trim()]));
  const name = createBasic.elements.modelName.value;
  const number = createBasic.elements.version.value;
  const { readme, recipes } = parsedPackage;
  const metadata = {
    ...fields, size: modelPackage.size,
    readme: readme ? parsedPackage.fields.cardContent : null,
    readmePath: readme?.path,
    files: modelPackage.entries.map(({ path }) => ({
      path,
      use: path === readme?.path ? 'Model Card 原始資料'
        : /\.(safetensors|bin)\.index\.json$/i.test(path) ? '權重分片索引'
        : weightFormat(path) ? '模型權重'
        : recipes.some(recipe => recipe.source === path) ? '部署配方'
        : path === 'config.json' ? '模型設定' : '—'
    }))
  };
  const version = {
    number, status: '編輯中', notes: updatingModel ? createBasic.elements.notes.value.trim() : '建立初始版本。',
    hardware: [...new Set(recipes.map(recipe => recipe.hardware).filter(Boolean))],
    recipes: modelPackage.example ? recipes.map(recipe => ({ ...recipe, json: { ...recipe.json, model_version: number } })) : recipes
  };
  const model = updatingModel ?? {
    ...metadata, id: 'created-' + (modelCatalog.length + 1), name, description: fields.overview, versions: [version]
  };
  if (updatingModel) {
    version.metadata = metadata;
    model.versions.unshift(version);
  } else {
    modelCatalog.unshift(model);
    document.querySelector('#model-filters').reset();
  }
  parsedPackage = undefined;
  updateCatalogFilters();
  if (updatingModel) renderList();
  else modelPagination.reset();
  document.getElementById('create-open-version').href = modelVersionHash(model, version);
  showCreateStage('success');
});
