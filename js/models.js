const modelCatalog = [
  {
    id: 'llama31-ffm-8b', name: 'Llama3.1-FFM-8B', publisher: 'TWAI', country: '台灣',
    type: '語言模型', description: '繁體中文強化語言模型',
    overview: '針對繁體中文強化的 Llama 3.1 8B 語言模型。',
    versions: [
      {
        number: 'v1.1.0', date: '2026/11/19', notes: '擴充上下文長度，新增 GX10 啟動配方。',
        context: '32K tokens', size: '14.97 GB', use: '繁體中文問答、內容摘要與企業知識檢索。'
      },
      {
        number: 'v1.0.0', date: '2026/11/10', notes: '初始版本。',
        context: '16K tokens', size: '14.96 GB', use: '繁體中文問答與內容摘要。'
      }
    ],
    sampleFiles: true
  },
  { id: 'ffm-muse-glimmer-30b', name: 'FFM-Muse-Glimmer-30B', publisher: 'TWAI', country: '台灣', type: '多模態模型', description: '繁體中文強化多模態模型', hardware: ['H100', 'H200'], releases: ['v1.1.0', 'v1.0.0'] },
  { id: 'gpt-oss-20b', name: 'gpt-oss-20B', publisher: 'OpenAI', country: '美國', type: '推理模型', description: '開放權重推理模型', hardware: ['H100', 'L40S'], releases: ['v1.1.0', 'v1.0.0'] },
  { id: 'ffm-embedding-v21', name: 'FFM-Embedding-v2.1', publisher: 'TWAI', country: '台灣', type: '向量模型', description: '繁體中文強化向量模型', hardware: ['L40S', 'H100'], releases: ['v1.0.0'] },
  { id: 'gemma-4-31b-it', name: 'gemma-4-31B-it', publisher: 'Google', country: '美國', type: '多模態模型', description: '多模態理解與文字生成', hardware: ['H200', 'GB300'], releases: ['v1.0.0'] },
  { id: 'llama33-ffm-70b', name: 'Llama3.3-FFM-70B', publisher: 'TWAI', country: '台灣', type: '語言模型', description: '繁體中文強化大型語言模型', hardware: ['H100', 'H200'], releases: ['v1.0.0'] },
  { id: 'llama-nemotron-rerank', name: 'llama-nemotron-rerank-vl-1b-v2', publisher: 'NVIDIA', country: '美國', type: '再排序模型', description: '文字檢索結果再排序', hardware: ['L40S'], releases: ['v1.0.0'] },
  { id: 'gpt-oss-120b', name: 'gpt-oss-120B', publisher: 'OpenAI', country: '美國', type: '推理模型', description: '大型開放權重推理模型', hardware: ['H200', 'GB300'], releases: ['v1.0.0'] }
];

const h100Recipe = { name: 'H100 預設配方', product: 'AFS AI Hub', hardware: 'NVIDIA H100', hardwareLabel: 'H100', engine: 'vLLM' };
const gx10Recipe = { name: 'GX10 預設配方', product: 'AFS Box', hardware: 'ASUS Ascent GX10', hardwareLabel: 'GX10', engine: 'vLLM' };
const llamaVersions = modelCatalog[0].versions;
Object.assign(llamaVersions[0], { hardware: ['H100', 'GX10'], recipes: [h100Recipe, gx10Recipe] });
Object.assign(llamaVersions[1], { hardware: ['H100'], recipes: [h100Recipe] });
for (const model of modelCatalog.slice(1)) {
  model.versions = model.releases.map(number => ({ number, hardware: model.hardware, recipes: [] }));
}
