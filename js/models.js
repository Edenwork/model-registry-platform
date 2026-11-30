function gemmaRecipe(hardware, product, version) {
  return {
    name: hardware + ' 部署配方',
    product,
    hardware,
    hardwareLabel: hardware,
    engine: 'vLLM',
    json: {
      model_version: version,
      target_products: [product],
      hardware: { profile: hardware, accelerator_count: 1 },
      engine: { name: 'vLLM' },
      launch: { args: ['--quantization', 'modelopt'] }
    }
  };
}

const modelCatalog = [
  {
    id: 'gemma-4-31b-it-nvfp4',
    name: 'Gemma 4 31B IT NVFP4',
    publisher: 'NVIDIA',
    country: '美國',
    type: '多模態模型',
    description: '圖像理解與文字生成',
    overview: '支援文字與圖片理解、影片影格分析及文字生成。',
    use: '文字生成、摘要、影像理解與程式碼協助。',
    limitations: '產出內容可能有誤，重要結果需人工核對。',
    context: '256K tokens',
    size: '32.67 GB',
    precision: 'FP4',
    quantization: 'NVFP4',
    sampleFiles: true,
    versions: [
      {
        number: 'v1.1', status: '編輯中', notes: '配方與模型資訊更新。',
        hardware: ['GB300', 'GX10'],
        recipes: []
      },
      {
        number: 'v1.0', status: '已上架', date: '2026/11/24', notes: '首次上架。',
        hardware: ['GB300', 'GX10'],
        recipes: [gemmaRecipe('GB300', 'AFS Box', 'v1.0'), gemmaRecipe('GX10', 'AFS AI Hub', 'v1.0')]
      },
      {
        number: 'v0.9', status: '下架', date: '2026/11/21', notes: '先行試用版本。',
        hardware: ['GB300', 'GX10'], recipes: []
      }
    ]
  },
  { id: 'gemma-4-31b-it', name: 'Gemma 4 31B IT BF16', publisher: 'Google', country: '美國', type: '多模態模型', description: '圖像理解與文字生成', release: 'v1.0', hardware: ['H100'] },
  { id: 'ffm-muse-glimmer-30b', name: 'FFM-Muse-Glimmer-30B', publisher: 'TWAI', country: '台灣', type: '多模態模型', description: '繁體中文強化多模態模型', release: 'v1.1', hardware: ['GB300', 'H100'] },
  { id: 'llama31-ffm-8b', name: 'Llama 3.1 FFM 8B', publisher: 'TWAI', country: '台灣', type: '語言模型', description: '繁體中文強化語言模型', release: 'v1.1', hardware: ['H100', 'GX10'] },
  { id: 'gpt-oss-20b', name: 'gpt-oss-20B', publisher: 'OpenAI', country: '美國', type: '推理模型', description: '開放權重推理模型', release: 'v1.0', hardware: ['GB300'] },
  { id: 'ffm-embedding-v21', name: 'FFM-Embedding v2.1', publisher: 'TWAI', country: '台灣', type: '向量模型', description: '文字向量模型', release: 'v2.1', hardware: ['H100'] }
];

for (const model of modelCatalog) {
  model.versions ??= [{ number: model.release, status: '已上架', hardware: model.hardware, recipes: [] }];
}
