import "./style.css";
import JSZip from "jszip";

// ── 提示词数据库定义 ──
const PROMPT_DATABASE: Record<string, Record<string, string>> = {
  focus: {
    pixel: `Pixel art, 2D game asset sprite sheet, 4 columns sequence of keyframes, side profile, [SUBJECT] holding a laptop computer in their arms and working on it, typing on the keyboard, focused expression, sequence of 4 looping action frames, flat solid light blue background, clean pixel lines --ar 16:9`,
    chibi: `Cute chibi anime game sprite sheet, 4 frames animation sequence of keyframes, [SUBJECT] holding a laptop computer in their arms while working and typing on it, front-facing view, clean line art, simple flat vibrant coloring, solid green background`,
    toy: `3D claymation stylized toy asset, sprite sheet layout, 4 key frames sequence, [SUBJECT] holding a mini laptop in their arms and working intensely on it, colorful matte finish, soft studio lighting, solid pink background`
  },
  merit: {
    pixel: `Pixel art game asset sprite sheet, 4 looping frames, [SUBJECT] dressed as a tiny Buddhist monk, sitting in peaceful lotus position, holding a small wooden mallet and hitting a wooden fish (Muyu), golden rings expanding from head with each beat, flat solid purple background`,
    chibi: `Cute chibi cartoon character sprite sheet, 4 frames animation sequence, [SUBJECT], meditating, closed eyes, floating slightly above ground, glowing golden aura, prayer beads in hand, simple anime flat colors, solid green background`,
    toy: `3D miniature vinyl toy figurine, game sprite sheet 4 frames, [SUBJECT] hitting a glossy wooden fish, cute sparks popping, high-quality plastic material rendering, solid cyan background`
  },
  music: {
    pixel: `Pixel art game animation sheet, 8-frame loop sprite sheet, [SUBJECT] wearing large glowing neon green headphones, headbanging and dancing to heavy music beat, body swaying side to side, musical notes floating around, flat solid yellow background`,
    chibi: `Chibi game asset sprite sheet, 8 dance cycle frames, [SUBJECT], DJing behind a futuristic turntable, colorful neon stage lights flashing, cute hand gestures, rhythmic music motions, solid magenta background`,
    toy: `Cute 3D stylized toy character, sprite sheet 8 frames, [SUBJECT] wearing colorful modern headphones, dancing and bouncing up and down, music beat sync movements, colorful glossy paint finish, solid grey background`
  }
};

// ── DOM 节点获取 ──
const modeButtons = document.querySelectorAll<HTMLButtonElement>(".mode-btn");
const styleButtons = document.querySelectorAll<HTMLButtonElement>(".style-btn");
const copyPromptBtn = document.getElementById("copy-prompt-btn") as HTMLButtonElement;
const promptTextarea = document.getElementById("prompt-textarea") as HTMLTextAreaElement;

// AIGC 大模型动作发生器节点
const apiConfigToggle = document.getElementById("api-config-toggle") as HTMLElement;
const apiConfigFields = document.getElementById("api-config-fields") as HTMLElement;
const apiEndpointInput = document.getElementById("api-endpoint-input") as HTMLInputElement;
const apiKeyInput = document.getElementById("api-key-input") as HTMLInputElement;
const apiModelInput = document.getElementById("api-model-input") as HTMLInputElement;
const customDescInput = document.getElementById("custom-desc-input") as HTMLTextAreaElement;
const generateSpriteBtn = document.getElementById("generate-sprite-btn") as HTMLButtonElement;
const generationResultCard = document.getElementById("generation-result-card") as HTMLElement;
const generationLoader = document.getElementById("generation-loader") as HTMLElement;
const generationImg = document.getElementById("generation-img") as HTMLImageElement;
const generationErrorText = document.getElementById("generation-error-text") as HTMLElement;
const loadToCanvasBtn = document.getElementById("load-to-canvas-btn") as HTMLButtonElement;
const testConnectionBtn = document.getElementById("test-connection-btn") as HTMLButtonElement;

// 角色一致性参考图节点
const refImageZone = document.getElementById("ref-image-zone") as HTMLElement;
const refPlaceholder = document.getElementById("ref-placeholder") as HTMLElement;
const refPreviewWrapper = document.getElementById("ref-preview-wrapper") as HTMLElement;
const refImageImg = document.getElementById("ref-image-img") as HTMLImageElement;
const clearRefBtn = document.getElementById("clear-ref-btn") as HTMLButtonElement;
const refImageInput = document.getElementById("ref-image-input") as HTMLInputElement;

const dropZone = document.getElementById("drop-zone") as HTMLElement;
const fileInput = document.getElementById("file-input") as HTMLInputElement;
const workspace = document.getElementById("workspace") as HTMLElement;
const canvasWrapper = document.querySelector(".canvas-wrapper") as HTMLElement;
const mainCanvas = document.getElementById("main-canvas") as HTMLCanvasElement;
const gridCanvas = document.getElementById("grid-canvas") as HTMLCanvasElement;
const brushPreview = document.getElementById("brush-preview") as HTMLElement;

const resetBtn = document.getElementById("reset-btn") as HTMLButtonElement;
const undoBtn = document.getElementById("undo-btn") as HTMLButtonElement;
const redoBtn = document.getElementById("redo-btn") as HTMLButtonElement;

const colorPickerBtn = document.getElementById("color-picker-btn") as HTMLButtonElement;
const eraserToolBtn = document.getElementById("eraser-tool-btn") as HTMLButtonElement;
const colorPreviewContainer = document.getElementById("color-preview-container") as HTMLElement;
const colorPreviewBlock = document.getElementById("color-preview-block") as HTMLElement;
const colorRgbText = document.getElementById("color-rgb-text") as HTMLElement;

const chromaControlsGroup = document.getElementById("chroma-controls-group") as HTMLElement;
const toleranceSlider = document.getElementById("tolerance-slider") as HTMLInputElement;
const toleranceVal = document.getElementById("tolerance-val") as HTMLElement;
const featherSlider = document.getElementById("feather-slider") as HTMLInputElement;
const featherVal = document.getElementById("feather-val") as HTMLElement;

const eraserControlsGroup = document.getElementById("eraser-controls-group") as HTMLElement;
const eraserSizeSlider = document.getElementById("eraser-size-slider") as HTMLInputElement;
const eraserSizeVal = document.getElementById("eraser-size-val") as HTMLElement;
const eraserFeatherSlider = document.getElementById("eraser-feather-slider") as HTMLInputElement;
const eraserFeatherVal = document.getElementById("eraser-feather-val") as HTMLElement;

const previewCanvas = document.getElementById("preview-canvas") as HTMLCanvasElement;

const copySheetBtn = document.getElementById("copy-sheet-btn") as HTMLButtonElement;
const exportSheetBtn = document.getElementById("export-sheet-btn") as HTMLButtonElement;
const exportZipBtn = document.getElementById("export-zip-btn") as HTMLButtonElement;

// 📐 规格选择按钮获取
const spec4Btn = document.getElementById("spec-4-btn") as HTMLButtonElement;
const spec8Btn = document.getElementById("spec-8-btn") as HTMLButtonElement;

// ── 撤销/重做历史管理器 ──
class HistoryManager {
  private undoStack: ImageData[] = [];
  private redoStack: ImageData[] = [];
  private maxDepth = 30;

  pushState(imgData: ImageData) {
    const copy = new ImageData(
      new Uint8ClampedArray(imgData.data),
      imgData.width,
      imgData.height
    );
    this.undoStack.push(copy);
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift();
    }
    this.redoStack = []; 
    this.updateButtons();
  }

  undo(currentImgData: ImageData): ImageData | null {
    if (this.undoStack.length === 0) return null;

    const currentCopy = new ImageData(
      new Uint8ClampedArray(currentImgData.data),
      currentImgData.width,
      currentImgData.height
    );
    this.redoStack.push(currentCopy);

    const prevState = this.undoStack.pop()!;
    this.updateButtons();
    return prevState;
  }

  redo(currentImgData: ImageData): ImageData | null {
    if (this.redoStack.length === 0) return null;

    const currentCopy = new ImageData(
      new Uint8ClampedArray(currentImgData.data),
      currentImgData.width,
      currentImgData.height
    );
    this.undoStack.push(currentCopy);

    const nextState = this.redoStack.pop()!;
    this.updateButtons();
    return nextState;
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.updateButtons();
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  updateButtons() {
    undoBtn.disabled = this.undoStack.length === 0;
    redoBtn.disabled = this.redoStack.length === 0;
  }
}

const history = new HistoryManager();

// ── 核心状态变量 ──
let rawImage: HTMLImageElement | null = null;
let rawCanvas: HTMLCanvasElement = document.createElement("canvas"); 
let eraserMaskCanvases: HTMLCanvasElement[] = []; // 各格子专属的局部擦除蒙版 Canvases
let maskHistory: HistoryManager[] = []; // 各格子专属的撤销重做堆栈
let lastActiveFrameIdx = 0; // 最后被操作过的活动格子索引，用于撤销快捷键
let targetColor: [number, number, number] | null = null;

let isPickerActive = false;
let isEraserActive = false;
let isDrawingEraser = false;
let lastEraserX = 0;
let lastEraserY = 0;

let userGuideX = 60; // 默认偏左自定义对齐辅助线，所有格子内相对同步，支持拖拽
let userGuideY = 60; // 默认偏上自定义对齐辅助线，所有格子内相对同步，支持拖拽
let isDraggingGuideX = false;
let isDraggingGuideY = false;

let canvasZoomFactor = 1.0; // 全局手动画布缩放系数，Alt+滚轮控制
let canvasPanX = 0; // 画布平移 X
let canvasPanY = 0; // 画布平移 Y
let isSpacePressed = false; // 是否按住空格键
let isDraggingCanvas = false; // 是否正在拖拽整个画布
let canvasDragStartX = 0;
let canvasDragStartY = 0;
let startPanX = 0;
let startPanY = 0;

let currentMode = "focus";
let currentStyle = "pixel";

// 🎯 4帧 与 8帧 固定规格平移缩放状态数据结构
interface FrameTransform {
  x: number;
  y: number;
  scale: number;
}
let currentSpec: 4 | 8 = 4; 
let transforms: FrameTransform[] = [];

// 拖动图片交互临时状态
let isDraggingFrame = false;
let activeFrameIdx = -1;
let dragStartX = 0;
let dragStartY = 0;
let startTransformX = 0;
let startTransformY = 0;

const frameOffsets: Record<number, { x: number; y: number }> = {};

// ── AIGC API 配置与大模型生成交互 ──

const DEFAULT_ENDPOINT = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-image-2";

apiEndpointInput.value = localStorage.getItem("vibepet_api_endpoint") || DEFAULT_ENDPOINT;
apiKeyInput.value = localStorage.getItem("vibepet_api_key") || "";
apiModelInput.value = localStorage.getItem("vibepet_api_model") || DEFAULT_MODEL;

apiEndpointInput.addEventListener("input", () => {
  localStorage.setItem("vibepet_api_endpoint", apiEndpointInput.value.trim());
});
apiKeyInput.addEventListener("input", () => {
  localStorage.setItem("vibepet_api_key", apiKeyInput.value.trim());
});
apiModelInput.addEventListener("input", () => {
  localStorage.setItem("vibepet_api_model", apiModelInput.value.trim());
});

// 手风琴折叠
apiConfigToggle.addEventListener("click", () => {
  const isHidden = apiConfigFields.style.display === "none";
  apiConfigFields.style.display = isHidden ? "flex" : "none";
  apiConfigToggle.textContent = isHidden ? "🔧 API 接口配置 (展开/折叠) ▲" : "🔧 API 接口配置 (展开/折叠) ▾";
});

// 绑定测试 API 连通性按钮
testConnectionBtn.addEventListener("click", async () => {
  const endpoint = apiEndpointInput.value.trim();
  const key = apiKeyInput.value.trim();

  if (!endpoint || !key) {
    alert("请先填写 API Endpoint 和 API Key 密钥再进行测试！");
    return;
  }

  testConnectionBtn.disabled = true;
  testConnectionBtn.innerHTML = `<span>⏳ 正在测试连通性...</span>`;
  testConnectionBtn.style.background = "rgba(255,255,255,0.08)";

  // 12 秒超时限制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    let testUrl = endpoint.replace(/\/$/, "");
    if (!testUrl.includes("/v1")) {
      testUrl = `${testUrl}/v1/models`;
    } else {
      testUrl = `${testUrl}/models`;
    }

    const response = await fetch(testUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${key}`
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      testConnectionBtn.innerHTML = `<span>✓ 连通测试成功！</span>`;
      testConnectionBtn.style.background = "var(--success)";
      alert("🎉 恭喜！API 连通测试成功！此中转端点和 Key 完全正确并支持跨域连接。");
    } else {
      let errText = "";
      try {
        errText = await response.text();
      } catch (e) {}
      throw new Error(`HTTP ${response.status} - ${response.statusText || ""}. ${errText}`);
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    console.error("连通性测试失败:", err);
    
    testConnectionBtn.innerHTML = `<span>❌ 测试失败！</span>`;
    testConnectionBtn.style.background = "var(--error)";

    const errMsgStr = String(err?.message || err);
    let friendlyMsg = err?.message || String(err);
    
    if (err?.name === "AbortError") {
      friendlyMsg = "连接超时 (12秒无响应)，中转地址可能不可达或响应过慢！";
    } else if (errMsgStr.includes("Failed to fetch") || (err && err.name === "TypeError")) {
      friendlyMsg = "Failed to fetch (大概率是中转域名缺少 CORS 跨域配置头被浏览器拦截，或者地址不通)！建议联系中转站长允许 Origin 跨域，或者更换端点。";
    }

    alert(`❌ 连通性测试失败！\n\n原因：${friendlyMsg}`);
  } finally {
    setTimeout(() => {
      testConnectionBtn.disabled = false;
      testConnectionBtn.style.background = "";
      testConnectionBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-activity"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        <span>测试 API 连通性</span>
      `;
    }, 2500);
  }
});

// ── 1. Prompt 模块业务逻辑 ──
function updatePrompt() {
  let basePrompt = PROMPT_DATABASE[currentMode]?.[currentStyle] || "";
  
  const hasRef = !!refImageImg.src && refPreviewWrapper.style.display !== "none";

  if (hasRef) {
    // 采用机器语言指令，极强命令大模型 100% 依从参考图的角色外观、特征、衣服与画风
    const machineSubject = "the character from the reference image (strictly maintaining 100% exact character identity, visual features, hair, clothing, color palette, and face details as shown in the character reference image)";
    basePrompt = basePrompt.replace("[SUBJECT]", machineSubject);
  } else {
    // 降级使用普通动物占位符以支持正常文生图
    let fallbackSubject = "a cute chibi little animal character";
    if (currentMode === "merit") {
      fallbackSubject = "a cute cat dressed as a tiny Buddhist monk";
    } else if (currentMode === "music") {
      fallbackSubject = "a cute little puppy character";
    }
    basePrompt = basePrompt.replace("[SUBJECT]", fallbackSubject);
  }

  promptTextarea.value = basePrompt;
}

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode || "focus";
    updatePrompt();
  });
});

styleButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    styleButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentStyle = btn.dataset.style || "pixel";
    updatePrompt();
  });
});

customDescInput.addEventListener("input", updatePrompt);

copyPromptBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(promptTextarea.value)
    .then(() => {
      const span = copyPromptBtn.querySelector("span");
      if (span) {
        const origText = span.textContent;
        span.textContent = "已成功复制! ✓";
        copyPromptBtn.style.background = "var(--success)";
        copyPromptBtn.style.borderColor = "var(--success)";
        setTimeout(() => {
          span.textContent = origText;
          copyPromptBtn.style.background = "";
          copyPromptBtn.style.borderColor = "";
        }, 1800);
      }
    })
    .catch((err) => {
      console.error("复制失败:", err);
    });
});

// 绑定大模型魔法生成按钮事件
generateSpriteBtn.addEventListener("click", async () => {
  const endpoint = apiEndpointInput.value.trim();
  const key = apiKeyInput.value.trim();
  const model = apiModelInput.value.trim();
  const prompt = promptTextarea.value.trim();

  if (!key) {
    alert("请先展开并配置您的 API Key (密钥)！");
    apiConfigFields.style.display = "flex";
    apiConfigToggle.textContent = "🔧 API 接口配置 (展开/折叠) ▲";
    apiKeyInput.focus();
    return;
  }

  if (!prompt) {
    alert("提示词不能为空！");
    return;
  }

  generateSpriteBtn.disabled = true;
  generateSpriteBtn.innerHTML = `<span>⏳ 正在施展魔法...</span>`;
  
  generationResultCard.style.display = "block";
  generationLoader.style.display = "flex";
  generationImg.style.display = "none";
  generationErrorText.style.display = "none";
  loadToCanvasBtn.style.display = "none";

  try {
    let cleanEndpoint = endpoint.replace(/\/$/, "");
    if (!cleanEndpoint.endsWith("/images/generations")) {
      if (cleanEndpoint.endsWith("/v1")) {
        cleanEndpoint = `${cleanEndpoint}/images/generations`;
      } else {
        cleanEndpoint = `${cleanEndpoint}/v1/images/generations`;
      }
    }

    const requestBody: Record<string, any> = {
      model: model,
      prompt: prompt,
      size: "1024x768",
      n: 1,
      response_format: "url"
    };

    if (refImageImg.src) {
      // 1. 标准 cref / images 参数注入
      requestBody.image = refImageImg.src;
      requestBody.image_url = refImageImg.src;
      requestBody.images = [refImageImg.src];
      
      // 2. 注入针对 Midjourney / DALL-E 中转站和 gpt-image-2 生图的 cref && sref 一致性控制参数
      requestBody.cref = refImageImg.src;
      requestBody.sref = refImageImg.src;
      requestBody.cw = 100; // 设定角色权重最大值 (cw: 100) 以极限制约脸部、发型、衣服完全相同
      requestBody.sw = 50;  // 设定样式权重中值保持画风一致
      
      // 3. 兼容某些特殊中转格式的高级参数
      requestBody.prompt_references = [refImageImg.src];
      requestBody.strength = 0.85; // 提高 img2img 强度，极力依从原参考图结构
      requestBody.style_strength = "strong";
    }

    const response = await fetch(cleanEndpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`HTTP ${response.status} - ${errText}`);
    }

    const resJson = await response.json();
    const imgUrl = resJson.data?.[0]?.url;

    if (!imgUrl) {
      throw new Error("API 响应中未返回有效的图片 URL");
    }

    generationImg.src = imgUrl;

    // ── 核心重构：使用 Promise 堵塞加载，确保全自动直接载入成功 ──
    await new Promise<void>((resolve, reject) => {
      const autoImg = new Image();
      autoImg.crossOrigin = "anonymous";
      autoImg.onload = () => {
        // 1. 隐藏 loader (保持兼容性 DOM 操作)
        generationLoader.style.display = "none";
        
        // 2. 自动载入 Canvas 并更新状态
        rawImage = autoImg;
        initWorkspace();
        
        // 3. 炫彩绿色成功反馈
        generateSpriteBtn.innerHTML = "<span>✓ 生成并已全自动填入工作台！</span>";
        generateSpriteBtn.style.background = "var(--success)";
        
        // 延迟 2 秒让用户看完绿色提示，然后完成 Promise
        setTimeout(() => {
          resolve();
        }, 2000);
      };
      autoImg.onerror = () => {
        reject(new Error("安全载入动作图失败，可能是由于跨域 (CORS) 限制或网络中断"));
      };
      autoImg.src = imgUrl;
    });
  } catch (err: any) {
    console.error("生成动作图失败:", err);

    const errMsgStr = String(err?.message || err);
    let friendlyMsg = err?.message || String(err);
    if (errMsgStr.includes("Failed to fetch") || (err && err.name === "TypeError")) {
      friendlyMsg = "无法连接至大模型接口 (Failed to fetch)！大概率是由于浏览器跨域 (CORS) 限制导致连接被拦截，或者是中转服务器宕机、地址填写错误。建议尝试点击上方“测试 API 连通性”按钮，获取更详细的检测提示！";
    }

    generationLoader.style.display = "none";
    generationErrorText.textContent = friendlyMsg;
    generationErrorText.style.display = "block";

    alert(`❌ 生成动作图失败！\n\n原因：${friendlyMsg}`);
  } finally {
    generateSpriteBtn.disabled = false;
    generateSpriteBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkles"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5.5z"/><path d="m19 17 1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></svg>
      <span>✨ AI 魔法生成动作图</span>
    `;
  }
});

// 一键载入工作台
loadToCanvasBtn.addEventListener("click", () => {
  if (!generationImg.src) return;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    rawImage = img;
    initWorkspace();
    
    loadToCanvasBtn.innerHTML = "<span>✓ 载入成功！已自动重心对齐</span>";
    loadToCanvasBtn.style.background = "var(--success)";
    setTimeout(() => {
      loadToCanvasBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <span>📥 载入当前工作台</span>
      `;
      loadToCanvasBtn.style.background = "";
    }, 1800);
  };
  img.src = generationImg.src;
});

updatePrompt();

// ── 👥 角色一致性参考图业务逻辑 ──
let isHoveringRefZone = false;

refImageZone.addEventListener("mouseenter", () => {
  isHoveringRefZone = true;
});
refImageZone.addEventListener("mouseleave", () => {
  isHoveringRefZone = false;
});

refImageZone.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).id === "clear-ref-btn") return;
  refImageInput.click();
});

refImageInput.addEventListener("change", (e) => {
  const files = (e.target as HTMLInputElement).files;
  if (files && files.length > 0) {
    handleRefFile(files[0]);
  }
});

// 拖拽至参考图区域
refImageZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  refImageZone.style.borderColor = "var(--accent)";
  refImageZone.style.background = "rgba(6, 182, 212, 0.04)";
});
refImageZone.addEventListener("dragleave", () => {
  refImageZone.style.borderColor = "";
  refImageZone.style.background = "";
});
refImageZone.addEventListener("drop", (e) => {
  e.preventDefault();
  refImageZone.style.borderColor = "";
  refImageZone.style.background = "";
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    handleRefFile(files[0]);
  }
});

// 清除参考图
clearRefBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  refImageImg.src = "";
  refImageInput.value = "";
  refPreviewWrapper.style.display = "none";
  refPlaceholder.style.display = "flex";
  updatePrompt();
});

function handleRefFile(file: File) {
  if (!file.type.startsWith("image/")) {
    alert("请上传或粘贴有效的图片文件作为角色参考图！");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    refImageImg.src = e.target?.result as string;
    refPlaceholder.style.display = "none";
    refPreviewWrapper.style.display = "flex";
    updatePrompt();
  };
  reader.readAsDataURL(file);
}

// ── 2. 文件上传/拖拽/粘贴与重新上传 ──
dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  const files = (e.target as HTMLInputElement).files;
  if (files && files.length > 0) {
    handleFile(files[0]);
  }
});

// 拖拽上传
window.addEventListener("dragover", (e) => e.preventDefault());
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    handleFile(files[0]);
  }
});

// 监听剪贴板粘贴与智能拦截
window.addEventListener("paste", (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf("image") !== -1) {
      const file = items[i].getAsFile();
      if (file) {
        if (isHoveringRefZone) {
          handleRefFile(file);
          e.preventDefault();
        } else {
          handleFile(file);
        }
        break;
      }
    }
  }
});

// 重新选择图片
resetBtn.addEventListener("click", () => {
  rawImage = null;
  history.clear();
  // 清空微调偏移
  Object.keys(frameOffsets).forEach((key) => delete frameOffsets[Number(key)]);

  dropZone.style.display = "flex";
  workspace.style.display = "none";
  fileInput.value = "";
  if (animationTimer) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
  exportSheetBtn.setAttribute("disabled", "true");
  copySheetBtn.setAttribute("disabled", "true");
  exportZipBtn.setAttribute("disabled", "true");
});

function handleFile(file: File) {
  if (!file.type.startsWith("image/")) {
    alert("请上传或粘贴有效的图片文件！");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      rawImage = img;
      initWorkspace();
    };
    img.src = e.target?.result as string;
  };
  reader.readAsDataURL(file);
}

// ── 3. 投影分割法网格自动识别算法 (已弃用) ──


// ── 4. 工作台初始化 ──
function initWorkspace() {
  if (!rawImage) return;

  // 重置画布缩放平移参数
  canvasZoomFactor = 1.0;
  canvasPanX = 0;
  canvasPanY = 0;

  const w = rawImage.naturalWidth;
  const h = rawImage.naturalHeight;
  const aspect = w / h;

  // 1. 初始化原图离屏 Canvas
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rCtx = rawCanvas.getContext("2d")!;
  rCtx.drawImage(rawImage, 0, 0);

  // 2. 根据规格固定画布尺寸与相对定位外容器盒尺寸
  mainCanvas.width = 768;
  mainCanvas.height = currentSpec === 8 ? 416 : 208;

  const container = document.getElementById("canvas-container");
  if (container) {
    container.style.width = `${mainCanvas.width}px`;
    container.style.height = `${mainCanvas.height}px`;
  }

  // 计算单帧切片物理大小，以建立高精度独立的局部擦除蒙版
  let sourceCols = (currentSpec === 4) ? 4 : (aspect >= 3.0 ? 8 : 4);
  let sourceRows = (currentSpec === 4) ? 1 : (aspect >= 3.0 ? 1 : 2);
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  // 初始化各格子专属的局部擦除蒙版 Canvases 和独立的撤销重做 History 实例
  eraserMaskCanvases = [];
  maskHistory = [];
  lastActiveFrameIdx = 0;

  for (let i = 0; i < currentSpec; i++) {
    const mask = document.createElement("canvas");
    mask.width = singleW;
    mask.height = singleH;
    const mCtx = mask.getContext("2d")!;
    mCtx.fillStyle = "white";
    mCtx.fillRect(0, 0, singleW, singleH);
    eraserMaskCanvases.push(mask);

    const hMgr = new HistoryManager();
    maskHistory.push(hMgr);
    // 把初态白色 ImageData 推入该格子的历史堆栈中
    hMgr.pushState(mCtx.getImageData(0, 0, singleW, singleH));
  }

  targetColor = null;
  colorPreviewBlock.style.backgroundColor = "transparent";
  colorRgbText.textContent = "未选择";

  dropZone.style.display = "none";
  workspace.style.display = "flex";

  switchTool("chroma");

  exportSheetBtn.removeAttribute("disabled");
  copySheetBtn.removeAttribute("disabled");
  exportZipBtn.removeAttribute("disabled");

  // 3. 自适应居中初始化各格子变型数据
  initTransforms();

  // 4. 重绘
  drawWorkspace();

  // 动态创建每一帧的缩放输入微控制浮层
  createFrameControlBadges();

  currentFrameIndex = 0;
  startAnimationLoop();
  resizeWorkspace();
}

function getInitialTxTy(_j: number, _scale: number): { x: number; y: number } {
  return { x: 0, y: 0 };
}

function initTransforms() {
  if (!rawImage) return;
  transforms = [];
  const w = rawImage.naturalWidth;
  const h = rawImage.naturalHeight;
  const aspect = w / h;

  let sourceCols = (currentSpec === 4) ? 4 : (aspect >= 3.0 ? 8 : 4);
  let sourceRows = (currentSpec === 4) ? 1 : (aspect >= 3.0 ? 1 : 2);
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  const scaleX = 192 / singleW;
  const scaleY = 208 / singleH;
  const initialScale = Math.min(scaleX, scaleY, 1.0);

  for (let i = 0; i < currentSpec; i++) {
    const initT = getInitialTxTy(i, initialScale);
    transforms.push({
      x: initT.x,
      y: initT.y,
      scale: initialScale
    });
  }
}

function getSourceFrameGeometry(idx: number): { sx: number; sy: number; singleW: number; singleH: number } | null {
  if (!rawImage || idx < 0 || idx >= currentSpec) return null;

  const w = rawImage.naturalWidth;
  const h = rawImage.naturalHeight;
  const aspect = w / h;
  const sourceCols = currentSpec === 4 ? 4 : (aspect >= 3.0 ? 8 : 4);
  const sourceRows = currentSpec === 4 ? 1 : (aspect >= 3.0 ? 1 : 2);
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  let srcCol: number;
  let srcRow: number;
  if (currentSpec === 4) {
    srcCol = idx;
    srcRow = 0;
  } else if (sourceCols === 8) {
    srcCol = idx;
    srcRow = 0;
  } else {
    srcCol = idx % 4;
    srcRow = Math.floor(idx / 4);
  }

  return {
    sx: srcCol * singleW,
    sy: srcRow * singleH,
    singleW,
    singleH,
  };
}

function switchTool(tool: "chroma" | "eraser") {
  if (tool === "chroma") {
    isPickerActive = false;
    isEraserActive = false;
    colorPickerBtn.classList.remove("active");
    eraserToolBtn.classList.remove("active");
    mainCanvas.style.cursor = "default";
    gridCanvas.style.opacity = "1";
    brushPreview.style.display = "none";
    canvasWrapper.classList.remove("picker-active", "eraser-active");

    chromaControlsGroup.style.display = "flex";
    eraserControlsGroup.style.display = "none";
    colorPreviewContainer.style.display = "flex";
  } else {
    isPickerActive = false;
    isEraserActive = true;
    colorPickerBtn.classList.remove("active");
    eraserToolBtn.classList.add("active");
    canvasWrapper.classList.add("eraser-active");
    canvasWrapper.classList.remove("picker-active");

    chromaControlsGroup.style.display = "none";
    eraserControlsGroup.style.display = "flex";
    colorPreviewContainer.style.display = "none";
  }
}

colorPickerBtn.addEventListener("click", () => {
  if (!rawImage) return;
  isEraserActive = false;
  isPickerActive = !isPickerActive;
  
  colorPickerBtn.classList.toggle("active", isPickerActive);
  eraserToolBtn.classList.remove("active");
  
  canvasWrapper.classList.toggle("picker-active", isPickerActive);
  canvasWrapper.classList.remove("eraser-active");

  if (isPickerActive) {
    gridCanvas.style.opacity = "0.2"; 
    brushPreview.style.display = "none";
  } else {
    gridCanvas.style.opacity = "1";
  }

  chromaControlsGroup.style.display = "flex";
  eraserControlsGroup.style.display = "none";
  colorPreviewContainer.style.display = "flex";
});

eraserToolBtn.addEventListener("click", () => {
  if (!rawImage) return;
  switchTool("eraser");
});

// ── 5. 抠图去色 ──
// ── 5. 抠图去色与蒙版复合渲染 ──
function processChromaKey(pushToHistory = false) {
  if (!rawImage) return;

  if (pushToHistory && lastActiveFrameIdx >= 0 && lastActiveFrameIdx < eraserMaskCanvases.length) {
    const mask = eraserMaskCanvases[lastActiveFrameIdx];
    if (mask) {
      const emCtx = mask.getContext("2d")!;
      const maskData = emCtx.getImageData(0, 0, mask.width, mask.height);
      maskHistory[lastActiveFrameIdx].pushState(maskData);
      updateHistoryButtonStates();
    }
  }

  // 触发多格子独立渲染与复合网格重画
  drawWorkspace();
}

// ── 📐 规格按钮切换绑定 ──
spec4Btn.addEventListener("click", () => {
  if (currentSpec === 4) return;
  currentSpec = 4;
  spec4Btn.classList.add("active");
  spec4Btn.style.background = "rgba(6, 182, 212, 0.2)";
  spec4Btn.style.borderColor = "var(--accent)";
  spec4Btn.style.color = "white";
  
  spec8Btn.classList.remove("active");
  spec8Btn.style.background = "rgba(255,255,255,0.05)";
  spec8Btn.style.borderColor = "rgba(255,255,255,0.1)";
  spec8Btn.style.color = "var(--text-muted)";
  
  if (rawImage) {
    initWorkspace();
  }
});

spec8Btn.addEventListener("click", () => {
  if (currentSpec === 8) return;
  currentSpec = 8;
  spec8Btn.classList.add("active");
  spec8Btn.style.background = "rgba(6, 182, 212, 0.2)";
  spec8Btn.style.borderColor = "var(--accent)";
  spec8Btn.style.color = "white";
  
  spec4Btn.classList.remove("active");
  spec4Btn.style.background = "rgba(255,255,255,0.05)";
  spec4Btn.style.borderColor = "rgba(255,255,255,0.1)";
  spec4Btn.style.color = "var(--text-muted)";
  
  if (rawImage) {
    initWorkspace();
  }
});

// ── 6. 吸色点选 (逆向投影公式) ──
mainCanvas.addEventListener("click", (e) => {
  if (!isPickerActive || !rawImage) return;

  const rect = mainCanvas.getBoundingClientRect();
  const scaleX = mainCanvas.width / rect.width;
  const scaleY = mainCanvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const col = Math.floor(mx / 192);
  const row = Math.floor(my / 208);
  if (col < 0 || col >= 4) return;
  const idx = currentSpec === 8 ? (row * 4 + col) : col;
  if (idx < 0 || idx >= currentSpec) return;

  const gx = (idx % 4) * 192;
  const gy = Math.floor(idx / 4) * 208;
  const centerX = gx + 96;
  const centerY = gy + 104;
  const t = transforms[idx];
  const sourceFrame = getSourceFrameGeometry(idx);
  if (!sourceFrame) return;

  // Map the cursor point back into the current source frame slice.
  const localX = (mx - centerX - t.x) / t.scale + sourceFrame.singleW / 2;
  const localY = (my - centerY - t.y) / t.scale + sourceFrame.singleH / 2;
  if (localX < 0 || localX >= sourceFrame.singleW || localY < 0 || localY >= sourceFrame.singleH) return;
  const rx = Math.floor(sourceFrame.sx + localX);
  const ry = Math.floor(sourceFrame.sy + localY);

  if (rx >= 0 && rx < rawCanvas.width && ry >= 0 && ry < rawCanvas.height) {
    // 每次重新在临时的全彩 Canvas 上抓取，防止吸到已透明去色点
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = rawCanvas.width;
    tempCanvas.height = rawCanvas.height;
    const tempCtx = tempCanvas.getContext("2d")!;
    tempCtx.drawImage(rawImage, 0, 0);

    const pixel = tempCtx.getImageData(rx, ry, 1, 1).data;
    targetColor = [pixel[0], pixel[1], pixel[2]];

    colorPreviewBlock.style.backgroundColor = `rgb(${targetColor[0]}, ${targetColor[1]}, ${targetColor[2]})`;
    colorRgbText.textContent = `rgb(${targetColor[0]}, ${targetColor[1]}, ${targetColor[2]})`;
  }

  isPickerActive = false;
  colorPickerBtn.classList.remove("active");
  gridCanvas.style.opacity = "1";
  canvasWrapper.classList.remove("picker-active");
});

toleranceSlider.addEventListener("change", () => processChromaKey(true)); 
toleranceSlider.addEventListener("input", () => {
  toleranceVal.textContent = toleranceSlider.value;
  processChromaKey(false); 
});

featherSlider.addEventListener("change", () => processChromaKey(true));
featherSlider.addEventListener("input", () => {
  featherVal.textContent = featherSlider.value;
  processChromaKey(false);
});

// ── 7. 撤销/重做 (针对各格子专属局部蒙版独立控制) ──
function updateHistoryButtonStates() {
  if (lastActiveFrameIdx >= 0 && lastActiveFrameIdx < maskHistory.length) {
    const hMgr = maskHistory[lastActiveFrameIdx];
    undoBtn.disabled = !hMgr.canUndo();
    redoBtn.disabled = !hMgr.canRedo();
  } else {
    undoBtn.disabled = true;
    redoBtn.disabled = true;
  }
}

undoBtn.addEventListener("click", () => {
  if (!rawImage || lastActiveFrameIdx < 0 || lastActiveFrameIdx >= eraserMaskCanvases.length) return;
  const maskCanvas = eraserMaskCanvases[lastActiveFrameIdx];
  const emCtx = maskCanvas.getContext("2d")!;
  const hMgr = maskHistory[lastActiveFrameIdx];
  const current = emCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
  const prev = hMgr.undo(current);
  if (prev) {
    emCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    emCtx.putImageData(prev, 0, 0);
    drawWorkspace();
    updateHistoryButtonStates();
  }
});

redoBtn.addEventListener("click", () => {
  if (!rawImage || lastActiveFrameIdx < 0 || lastActiveFrameIdx >= eraserMaskCanvases.length) return;
  const maskCanvas = eraserMaskCanvases[lastActiveFrameIdx];
  const emCtx = maskCanvas.getContext("2d")!;
  const hMgr = maskHistory[lastActiveFrameIdx];
  const current = emCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
  const next = hMgr.redo(current);
  if (next) {
    emCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    emCtx.putImageData(next, 0, 0);
    drawWorkspace();
    updateHistoryButtonStates();
  }
});

window.addEventListener("keydown", (e) => {
  if (!rawImage) return;
  if (e.ctrlKey && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undoBtn.click();
  } else if (e.ctrlKey && e.key.toLowerCase() === "y") {
    e.preventDefault();
    redoBtn.click();
  }
});

// ── 8. 羽化橡皮擦预览圈与滚轮缩放 ──
window.addEventListener("mousemove", (e) => {
  if (!rawImage || !isEraserActive) {
    brushPreview.style.display = "none";
    return;
  }

  const cur = mainCanvas.style.cursor;
  if (cur === "col-resize" || cur === "row-resize" || cur === "move" || isDraggingGuideX || isDraggingGuideY) {
    brushPreview.style.display = "none";
    return;
  }

  const rect = mainCanvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
    brushPreview.style.display = "none";
    return;
  }

  const size = Number(eraserSizeSlider.value);
  const displaySize = size * (rect.width / mainCanvas.width);

  brushPreview.style.display = "block";
  brushPreview.style.width = `${displaySize}px`;
  brushPreview.style.height = `${displaySize}px`;
  brushPreview.style.left = `${e.clientX - rect.left + mainCanvas.offsetLeft}px`;
  brushPreview.style.top = `${e.clientY - rect.top + mainCanvas.offsetTop}px`;
});

eraserSizeSlider.addEventListener("input", () => {
  eraserSizeVal.textContent = `${eraserSizeSlider.value} px`;
});
eraserFeatherSlider.addEventListener("input", () => {
  eraserFeatherVal.textContent = `${eraserFeatherSlider.value} %`;
});

// ── 9. 新版多视口裁剪独立缩放渲染与虚线网格绘制 ──
// 用于缓存临时单帧切片 Canvas，避免频繁创建销毁
let tempSliceCanvas: HTMLCanvasElement = document.createElement("canvas");

// ── 9. 新版多视口裁剪独立缩放渲染与虚线网格绘制 ──
function drawWorkspace() {
  const ctx = mainCanvas.getContext("2d");
  if (!ctx || !rawImage) return;

  ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
  ctx.imageSmoothingEnabled = false;

  const w = rawImage.naturalWidth;
  const h = rawImage.naturalHeight;
  const aspect = w / h;

  // 1. 获取原图行列结构，计算单帧切片物理尺寸
  let sourceCols = (currentSpec === 4) ? 4 : (aspect >= 3.0 ? 8 : 4);
  let sourceRows = (currentSpec === 4) ? 1 : (aspect >= 3.0 ? 1 : 2);
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  tempSliceCanvas.width = singleW;
  tempSliceCanvas.height = singleH;
  const tempCtx = tempSliceCanvas.getContext("2d")!;

  for (let i = 0; i < currentSpec; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const gx = col * 192;
    const gy = row * 208;
    const t = transforms[i];
    if (!t) continue;

    // A. 从 rawImage 中抽取第 i 帧对应的切片大图范围，渲染到 tempSliceCanvas 上
    let srcCol = 0;
    let srcRow = 0;
    if (currentSpec === 4) {
      srcCol = i;
      srcRow = 0;
    } else {
      if (sourceCols === 8) {
        srcCol = i;
        srcRow = 0;
      } else {
        srcCol = col;
        srcRow = row;
      }
    }

    tempCtx.save();
    tempCtx.globalCompositeOperation = "source-over";
    tempCtx.clearRect(0, 0, singleW, singleH);
    tempCtx.drawImage(
      rawImage,
      srcCol * singleW, srcRow * singleH, singleW, singleH,
      0, 0, singleW, singleH
    );
    tempCtx.restore();

    // B. 进行像素去色处理
    if (targetColor) {
      const imgData = tempCtx.getImageData(0, 0, singleW, singleH);
      const data = imgData.data;
      const [tr, tg, tb] = targetColor;
      const tolerance = Number(toleranceSlider.value);
      const feather = Number(featherSlider.value);

      for (let k = 0; k < data.length; k += 4) {
        const r = data[k];
        const g = data[k + 1];
        const b = data[k + 2];
        const a = data[k + 3];

        const diff = Math.sqrt(
          Math.pow(r - tr, 2) + Math.pow(g - tg, 2) + Math.pow(b - tb, 2)
        );

        if (diff < tolerance) {
          data[k + 3] = 0;
        } else if (diff < tolerance + feather) {
          const ratio = (diff - tolerance) / feather;
          data[k + 3] = Math.min(a, a * ratio);
        }
      }
      tempCtx.putImageData(imgData, 0, 0);
    }

    // C. 以 destination-in 合成盖上第 i 帧专属的局部擦除蒙版
    if (eraserMaskCanvases[i]) {
      tempCtx.save();
      tempCtx.globalCompositeOperation = "destination-in";
      tempCtx.drawImage(eraserMaskCanvases[i], 0, 0);
      tempCtx.restore();
    }

    // D. 独立变换渲染该帧画面至 mainCanvas 的格子里
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, 192, 208);
    ctx.clip();

    const centerX = gx + 96;
    const centerY = gy + 104;
    ctx.translate(centerX + t.x, centerY + t.y);
    ctx.scale(t.scale, t.scale);

    // 以中心对齐渲染 tempSliceCanvas
    ctx.drawImage(tempSliceCanvas, -singleW / 2, -singleH / 2);
    ctx.restore();
  }

  // 同步重画网格与十字参考线
  drawWorkspaceGrid();

  // 智能双向刷新缩放输入框
  refreshScaleBadgeInputs();
}

function drawWorkspaceGrid() {
  gridCanvas.width = mainCanvas.width;
  gridCanvas.height = mainCanvas.height;
  const ctx = gridCanvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, gridCanvas.width, gridCanvas.height);
  
  // 1. 绘制内部网格半透明虚线
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]); // 虚线效果
  
  // 画垂直分割线（每 192px 一条）
  for (let x = 192; x < gridCanvas.width; x += 192) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, gridCanvas.height);
    ctx.stroke();
  }
  
  // 如果是 8 帧规格，有一条水平分割线（在 208px 处）
  if (currentSpec === 8) {
    ctx.beginPath();
    ctx.moveTo(0, 208);
    ctx.lineTo(gridCanvas.width, 208);
    ctx.stroke();
  }

  // 2. 绘制每一帧的 4 个物理外边框（浅青色科技实线）
  ctx.setLineDash([]); // 恢复实线
  ctx.lineWidth = 2;
  
  for (let i = 0; i < currentSpec; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const gx = col * 192;
    const gy = row * 208;
    
    ctx.strokeStyle = "rgba(6, 182, 212, 0.45)"; // 青色半透明实线
    ctx.beginPath();
    ctx.rect(gx + 1, gy + 1, 190, 206); // 内缩 1px，避免边界重叠过粗
    ctx.stroke();
  }



  // 4. 🎨 绘制用户可拖拽的自定义参考线（亮黄色虚线，并带有手柄）
  ctx.setLineDash([5, 3]);
  ctx.strokeStyle = "rgba(234, 179, 8, 0.85)"; // 亮黄色
  ctx.lineWidth = 1.5;

  for (let i = 0; i < currentSpec; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const gx = col * 192;
    const gy = row * 208;

    // 绘制每个格子里的自定义 Y 轴垂直参考线
    ctx.beginPath();
    ctx.moveTo(gx + userGuideX, gy);
    ctx.lineTo(gx + userGuideX, gy + 208);
    ctx.stroke();

    // 绘制每个格子里的自定义 X 轴水平参考线
    ctx.beginPath();
    ctx.moveTo(gx, gy + userGuideY);
    ctx.lineTo(gx + 192, gy + userGuideY);
    ctx.stroke();

    // 绘制手柄
    ctx.fillStyle = "rgba(234, 179, 8, 0.9)";
    
    // 顶边缘垂直参考线手柄（倒三角）
    ctx.beginPath();
    ctx.moveTo(gx + userGuideX - 6, gy);
    ctx.lineTo(gx + userGuideX + 6, gy);
    ctx.lineTo(gx + userGuideX, gy + 8);
    ctx.closePath();
    ctx.fill();

    // 左边缘水平参考线手柄（右三角）
    ctx.beginPath();
    ctx.moveTo(gx, gy + userGuideY - 6);
    ctx.lineTo(gx, gy + userGuideY + 6);
    ctx.lineTo(gx + 8, gy + userGuideY);
    ctx.closePath();
    ctx.fill();
  }
}

// ── 9.2 每一帧缩放微控制浮层及一键同步逻辑 ──
function createFrameControlBadges() {
  const wrapper = document.getElementById("frame-controls-wrapper");
  if (!wrapper) return;
  wrapper.innerHTML = "";
  
  if (!rawImage) return;

  for (let i = 0; i < currentSpec; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const gx = col * 192;
    const gy = row * 208;
    const t = transforms[i];
    if (!t) continue;

    const badge = document.createElement("div");
    badge.className = "frame-control-badge";
    badge.style.left = `${gx + 12}px`;
    
    // 第一排放上面外面 (-36px)，第二排放下面外面 (+216px)
    if (row === 0) {
      badge.style.top = `${gy - 36}px`;
    } else {
      badge.style.top = `${gy + 208 + 8}px`;
    }
    badge.style.width = "168px";

    badge.innerHTML = `
      <span class="scale-label">缩放:</span>
      <input type="number" class="frame-scale-input" id="scale-input-${i}" data-idx="${i}" min="5" max="2000" step="1" value="${Math.round(t.scale * 100)}" />
      <span class="percent-sym">%</span>
      <button class="sync-all-btn" id="sync-btn-${i}" data-idx="${i}" title="一键同步当前缩放与对齐参数到其他所有帧">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
      </button>
    `;

    wrapper.appendChild(badge);

    const input = badge.querySelector(".frame-scale-input") as HTMLInputElement;
    input.addEventListener("input", () => {
      let val = parseInt(input.value);
      if (isNaN(val)) return;
      val = Math.min(Math.max(val, 5), 2000);
      t.scale = val / 100;
      processChromaKey(false);
    });

    const syncBtn = badge.querySelector(".sync-all-btn") as HTMLButtonElement;
    syncBtn.addEventListener("click", () => {
      const currentScale = t.scale;

      // 1. 获取当前第 i 帧在 currentScale 下的纯初始切片中心投影值
      const initT_i = getInitialTxTy(i, currentScale);

      // 2. 提取出当前第 i 帧被用户拖拽微调的纯位移偏差
      const deltaX = t.x - initT_i.x;
      const deltaY = t.y - initT_i.y;

      for (let j = 0; j < currentSpec; j++) {
        if (j === i) continue;
        const tj = transforms[j];
        if (tj) {
          tj.scale = currentScale;

          // 3. 获取第 j 帧在 currentScale 下应有的切片投影位置，并叠加同样的微调偏差
          const initT_j = getInitialTxTy(j, currentScale);
          tj.x = initT_j.x + deltaX;
          tj.y = initT_j.y + deltaY;
        }
      }
      
      processChromaKey(false);
      refreshScaleBadgeInputs();
      
      // 反馈动效
      syncBtn.style.background = "var(--success)";
      syncBtn.style.color = "white";
      const origHtml = syncBtn.innerHTML;
      syncBtn.innerHTML = "✓";
      setTimeout(() => {
        syncBtn.style.background = "";
        syncBtn.style.color = "";
        syncBtn.innerHTML = origHtml;
      }, 1000);
    });
  }
}

function refreshScaleBadgeInputs() {
  for (let i = 0; i < currentSpec; i++) {
    const input = document.getElementById(`scale-input-${i}`) as HTMLInputElement;
    const t = transforms[i];
    if (input && t && document.activeElement !== input) {
      input.value = String(Math.round(t.scale * 100));
    }
  }
}

// ── 10. 高精度原图坐标系下的橡皮擦擦除算法 ──
function erasePoint(idx: number, rx: number, ry: number) {
  if (!rawImage || idx < 0 || idx >= transforms.length) return;
  const t = transforms[idx];
  const maskCanvas = eraserMaskCanvases[idx];
  if (!maskCanvas) return;
  const emCtx = maskCanvas.getContext("2d");
  if (!emCtx) return;

  const size = Number(eraserSizeSlider.value);
  const rawR = (size / 2) / t.scale;
  const featherPercent = Number(eraserFeatherSlider.value) / 100;
  const innerRadius = rawR * (1 - featherPercent);

  emCtx.save();
  if (featherPercent > 0 && innerRadius > 0) {
    const grad = emCtx.createRadialGradient(rx, ry, innerRadius, rx, ry, rawR);
    grad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");

    emCtx.globalCompositeOperation = "destination-out";
    emCtx.fillStyle = grad;
    emCtx.beginPath();
    emCtx.arc(rx, ry, rawR, 0, Math.PI * 2);
    emCtx.fill();
  } else {
    emCtx.globalCompositeOperation = "destination-out";
    emCtx.fillStyle = "rgba(255, 255, 255, 1.0)";
    emCtx.beginPath();
    emCtx.arc(rx, ry, rawR, 0, Math.PI * 2);
    emCtx.fill();
  }
  emCtx.restore();
}

function eraseTrack(idx: number, rx1: number, ry1: number, rx2: number, ry2: number) {
  const dx = rx2 - rx1;
  const dy = ry2 - ry1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  const size = Number(eraserSizeSlider.value);
  const t = transforms[idx];
  const rawR = (size / 2) / t.scale;
  const step = Math.max(1, rawR / 3);
  const steps = Math.floor(dist / step);

  for (let i = 0; i <= steps; i++) {
    const ratio = steps === 0 ? 1 : i / steps;
    const cx = rx1 + dx * ratio;
    const cy = ry1 + dy * ratio;
    erasePoint(idx, cx, cy);
  }
}

// ── 11. 多格子鼠标平移拖动、滚轮缩放、蒙版擦除交互监听 ──
mainCanvas.addEventListener("mousedown", (e) => {
  if (!rawImage) return;
  
  // 0. 空格键左键拖拽，或者直接按鼠标中键（滚轮）拖拽平移整个画布
  if (isSpacePressed || e.button === 1) {
    e.preventDefault();
    e.stopPropagation();
    isDraggingCanvas = true;
    canvasDragStartX = e.clientX;
    canvasDragStartY = e.clientY;
    startPanX = canvasPanX;
    startPanY = canvasPanY;
    mainCanvas.style.cursor = "grabbing";
    return;
  }

  const rect = mainCanvas.getBoundingClientRect();
  const scaleX = mainCanvas.width / rect.width;
  const scaleY = mainCanvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const col = Math.floor(mx / 192);
  const row = Math.floor(my / 208);
  if (col < 0 || col >= 4) return;
  const idx = currentSpec === 8 ? (row * 4 + col) : col;
  if (idx < 0 || idx >= currentSpec) return;

  if (isPickerActive) {
    // 吸色模式单独处理 click，此处直接返回
    return;
  }

  // 1. 优先判定是否拖拽自定义辅助线 (捕获手柄和线条)
  const rx = mx % 192;
  const ry = my % 208;
  const isNearGuideX = Math.abs(rx - userGuideX) < 8;
  const isNearGuideY = Math.abs(ry - userGuideY) < 8;

  if (isNearGuideX && !isNearGuideY) {
    isDraggingGuideX = true;
    return;
  } else if (isNearGuideY && !isNearGuideX) {
    isDraggingGuideY = true;
    return;
  } else if (isNearGuideX && isNearGuideY) {
    if (Math.abs(rx - userGuideX) <= Math.abs(ry - userGuideY)) {
      isDraggingGuideX = true;
    } else {
      isDraggingGuideY = true;
    }
    return;
  }

  // 2. 否则，正常走原有的点击判定逻辑
  if (isEraserActive) {
    // 橡皮擦模式
    isDrawingEraser = true;
    activeFrameIdx = idx;
    
    // 逆向计算切片局部相对坐标 rx, ry
    const gx = (idx % 4) * 192;
    const gy = Math.floor(idx / 4) * 208;
    const centerX = gx + 96;
    const centerY = gy + 104;
    const t = transforms[idx];

    const w = rawImage.naturalWidth;
    const h = rawImage.naturalHeight;
    const aspect = w / h;
    let sourceCols = (currentSpec === 4) ? 4 : (aspect >= 3.0 ? 8 : 4);
    let sourceRows = (currentSpec === 4) ? 1 : (aspect >= 3.0 ? 1 : 2);
    const singleW = w / sourceCols;
    const singleH = h / sourceRows;

    const rx_local = (mx - centerX - t.x) / t.scale + singleW / 2;
    const ry_local = (my - centerY - t.y) / t.scale + singleH / 2;

    lastEraserX = rx_local;
    lastEraserY = ry_local;
    
    erasePoint(idx, rx_local, ry_local);
    processChromaKey(false);
  } else {
    // 默认拖拽模式
    isDraggingFrame = true;
    activeFrameIdx = idx;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    startTransformX = transforms[idx].x;
    startTransformY = transforms[idx].y;
  }
});

mainCanvas.addEventListener("mousemove", (e) => {
  if (!rawImage) return;

  const rect = mainCanvas.getBoundingClientRect();
  const scaleX = mainCanvas.width / rect.width;
  const scaleY = mainCanvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  // 1. 优先处理正在拖拽自定义辅助线状态，极速响应
  if (isDraggingGuideX) {
    const rx = Math.min(Math.max(Math.round(mx % 192), 0), 192);
    userGuideX = rx;
    drawWorkspaceGrid();
    return;
  }

  if (isDraggingGuideY) {
    const ry = Math.min(Math.max(Math.round(my % 208), 0), 208);
    userGuideY = ry;
    drawWorkspaceGrid();
    return;
  }

  // 2. 如果鼠标在滑动，并且没有处于按压拖拽中，则根据悬停位置更新 cursor 样式
  if (!isDrawingEraser && !isDraggingFrame) {
    const rx = mx % 192;
    const ry = my % 208;
    const isNearX = Math.abs(rx - userGuideX) < 8;
    const isNearY = Math.abs(ry - userGuideY) < 8;

    if (isNearX && !isNearY) {
      mainCanvas.style.cursor = "col-resize";
    } else if (isNearY && !isNearX) {
      mainCanvas.style.cursor = "row-resize";
    } else if (isNearX && isNearY) {
      mainCanvas.style.cursor = "move";
    } else {
      // 还原原有模式的指针
      if (isPickerActive) {
        mainCanvas.style.cursor = "crosshair";
      } else if (isEraserActive) {
        mainCanvas.style.cursor = "none";
      } else {
        mainCanvas.style.cursor = "default";
      }
    }
  }

  // 3. 正常执行已选定帧的拖拽或擦除
  if (activeFrameIdx < 0) return;

  if (isEraserActive && isDrawingEraser) {
    // 橡皮擦擦除
    const idx = activeFrameIdx;
    const gx = (idx % 4) * 192;
    const gy = Math.floor(idx / 4) * 208;
    const centerX = gx + 96;
    const centerY = gy + 104;
    const t = transforms[idx];

    const w = rawImage.naturalWidth;
    const h = rawImage.naturalHeight;
    const aspect = w / h;
    let sourceCols = (currentSpec === 4) ? 4 : (aspect >= 3.0 ? 8 : 4);
    let sourceRows = (currentSpec === 4) ? 1 : (aspect >= 3.0 ? 1 : 2);
    const singleW = w / sourceCols;
    const singleH = h / sourceRows;

    const rx = (mx - centerX - t.x) / t.scale + singleW / 2;
    const ry = (my - centerY - t.y) / t.scale + singleH / 2;

    eraseTrack(idx, lastEraserX, lastEraserY, rx, ry);
    lastEraserX = rx;
    lastEraserY = ry;
    processChromaKey(false);
  } else if (isDraggingFrame) {
    // 默认平移图片
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    
    // 折算物理像素与缩放比
    const scaleCanvasX = mainCanvas.width / rect.width;
    const scaleCanvasY = mainCanvas.height / rect.height;
    
    const t = transforms[activeFrameIdx];
    t.x = startTransformX + dx * scaleCanvasX;
    t.y = startTransformY + dy * scaleCanvasY;
    
    processChromaKey(false);
  }
});

window.addEventListener("mouseup", () => {
  if (isDraggingCanvas) {
    isDraggingCanvas = false;
    mainCanvas.style.cursor = isSpacePressed ? "grab" : (isEraserActive ? "none" : "default");
    return;
  }

  if (isDraggingGuideX || isDraggingGuideY) {
    isDraggingGuideX = false;
    isDraggingGuideY = false;
    return;
  }

  if (isDrawingEraser) {
    isDrawingEraser = false;
    const idx = activeFrameIdx;
    activeFrameIdx = -1;
    if (idx >= 0 && idx < eraserMaskCanvases.length) {
      const maskCanvas = eraserMaskCanvases[idx];
      const emCtx = maskCanvas.getContext("2d")!;
      const maskData = emCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
      maskHistory[idx].pushState(maskData);
      
      lastActiveFrameIdx = idx;
      updateHistoryButtonStates();
    }
  }
  if (isDraggingFrame) {
    isDraggingFrame = false;
    activeFrameIdx = -1;
  }
});

// 滚轮缩放图片监听器
mainCanvas.addEventListener("wheel", (e) => {
  if (!rawImage) return;

  if (e.altKey) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.05 : 0.95;
    canvasZoomFactor = Math.min(Math.max(canvasZoomFactor * zoomFactor, 0.15), 6.0);
    resizeWorkspace();
    return;
  }

  e.preventDefault();

  const rect = mainCanvas.getBoundingClientRect();
  const scaleX = mainCanvas.width / rect.width;
  const scaleY = mainCanvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const col = Math.floor(mx / 192);
  const row = Math.floor(my / 208);
  if (col < 0 || col >= 4) return;
  const idx = currentSpec === 8 ? (row * 4 + col) : col;
  if (idx < 0 || idx >= currentSpec) return;

  const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
  const t = transforms[idx];
  const newScale = Math.min(Math.max(t.scale * zoomFactor, 0.05), 20.0);
  
  t.scale = newScale;
  
  // 重新渲染合成
  processChromaKey(false);
}, { passive: false });


// ── 11. 实时预览播放逻辑 ──
let animationTimer: number | null = null;
let currentFrameIndex = 0;

function startAnimationLoop() {
  if (animationTimer !== null) {
    window.clearInterval(animationTimer);
    animationTimer = null;
  }

  // 默认固定 8 FPS 顺畅回放
  const interval = 1000 / 8;

  animationTimer = window.setInterval(() => {
    playNextFrame();
  }, interval);
}

function playNextFrame() {
  if (!rawImage) return;

  previewCanvas.width = 192;
  previewCanvas.height = 208;

  const pCtx = previewCanvas.getContext("2d");
  if (!pCtx) return;
  pCtx.clearRect(0, 0, 192, 208);

  // 轮播物理帧索引
  currentFrameIndex = (currentFrameIndex + 1) % currentSpec;

  const gx = (currentFrameIndex % 4) * 192;
  const gy = Math.floor(currentFrameIndex / 4) * 208;

  pCtx.imageSmoothingEnabled = false;
  // 直接从已经平移缩放对齐后的 mainCanvas 格子视口中，抓取该帧图像渲染播放！
  pCtx.drawImage(
    mainCanvas,
    gx, gy, 192, 208,
    0, 0, 192, 208
  );
}

// ── 12. 极简精灵图平铺重组拼合与一键复制/导出 ──
function buildRearrangedCanvas(): HTMLCanvasElement | null {
  if (!rawImage) return null;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = 192 * currentSpec;
  outCanvas.height = 208;

  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return null;
  outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
  outCtx.imageSmoothingEnabled = false;

  for (let i = 0; i < currentSpec; i++) {
    const gx = (i % 4) * 192;
    const gy = Math.floor(i / 4) * 208;

    outCtx.drawImage(
      mainCanvas,
      gx, gy, 192, 208,
      i * 192, 0, 192, 208
    );
  }

  return outCanvas;
}

function buildFrameCanvases(): HTMLCanvasElement[] | null {
  if (!rawImage) return null;

  const frames: HTMLCanvasElement[] = [];
  for (let i = 0; i < currentSpec; i++) {
    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = 192;
    frameCanvas.height = 208;

    const frameCtx = frameCanvas.getContext("2d");
    if (!frameCtx) return null;
    frameCtx.clearRect(0, 0, 192, 208);
    frameCtx.imageSmoothingEnabled = false;

    const gx = (i % 4) * 192;
    const gy = Math.floor(i / 4) * 208;
    frameCtx.drawImage(
      mainCanvas,
      gx, gy, 192, 208,
      0, 0, 192, 208
    );

    frames.push(frameCanvas);
  }

  return frames;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG 导出失败。"));
    }, "image/png");
  });
}

copySheetBtn.addEventListener("click", () => {
  const outCanvas = buildRearrangedCanvas();
  if (!outCanvas) return;

  outCanvas.toBlob(async (blob) => {
    if (!blob) {
      alert("复制拼合图像失败！");
      return;
    }
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob })
      ]);

      const span = copySheetBtn.querySelector("span");
      if (span) {
        span.textContent = "✓ 已成功复制 1*n 精灵图到剪贴板！";
        copySheetBtn.style.background = "var(--success)";
        setTimeout(() => {
          span.textContent = "一键复制拼合动作图";
          copySheetBtn.style.background = "";
        }, 2000);
      }
    } catch (err) {
      console.error("剪贴板写入失败:", err);
      alert("复制失败，请检查浏览器剪贴板权限或在安全上下文(HTTPS/Localhost)下使用。");
    }
  }, "image/png");
});

exportSheetBtn.addEventListener("click", () => {
  const outCanvas = buildRearrangedCanvas();
  if (!outCanvas) return;

  outCanvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vibepet_1x${currentSpec}_sheet.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
});

exportZipBtn.addEventListener("click", async () => {
  const frameCanvases = buildFrameCanvases();
  if (!frameCanvases) return;

  const originalHtml = exportZipBtn.innerHTML;
  exportZipBtn.disabled = true;
  exportZipBtn.innerHTML = `
    <div class="export-btn-text">
      <strong>正在打包 ZIP...</strong>
      <span>逐帧 PNG 生成中</span>
    </div>
  `;

  try {
    const zip = new JSZip();
    for (let i = 0; i < frameCanvases.length; i++) {
      const blob = await canvasToPngBlob(frameCanvases[i]);
      zip.file(`frame-${String(i + 1).padStart(2, "0")}.png`, blob);
    }

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vibepet_${currentSpec}_frames.zip`;
    a.click();
    URL.revokeObjectURL(url);

    exportZipBtn.innerHTML = `
      <div class="export-btn-text">
        <strong>ZIP 已导出</strong>
        <span>包含 ${frameCanvases.length} 张单帧 PNG</span>
      </div>
    `;
    setTimeout(() => {
      exportZipBtn.innerHTML = originalHtml;
      exportZipBtn.disabled = false;
    }, 1600);
  } catch (err) {
    console.error("逐帧 ZIP 导出失败", err);
    alert(`逐帧 ZIP 导出失败：${err instanceof Error ? err.message : String(err)}`);
    exportZipBtn.innerHTML = originalHtml;
    exportZipBtn.disabled = false;
  }
});

// ── 13. 画布自适应等比例缩放与手动画布平移缩放机制 ──
function resizeWorkspace() {
  const container = document.getElementById("canvas-container");
  const wrapper = document.querySelector(".canvas-wrapper");
  if (!container || !wrapper) return;

  const w = 768;
  const h = currentSpec === 8 ? 416 : 208;

  const rect = wrapper.getBoundingClientRect();
  
  // 留出合适 margin 和安全高度（Badge top: -36px, bottom: 208+8px 悬浮在外面占用的高）
  const padX = 32;
  const padY = currentSpec === 8 ? 96 : 72; 

  const scaleX = (rect.width - padX) / w;
  const scaleY = (rect.height - padY) / h;
  
  // 取水平和垂直方向的极小值，最大不超过 1.0 作为基础自适应比例
  const k = Math.min(scaleX, scaleY, 1.0);

  // 最终的真实渲染缩放比 = 自适应比例 * 手动画布缩放系数
  const finalScale = k * canvasZoomFactor;

  // 始终以中心为原点，无缝应用位移平移与最终缩放
  container.style.transform = `translate(${canvasPanX}px, ${canvasPanY}px) scale(${finalScale})`;
  container.style.transformOrigin = "center center";
}

window.addEventListener("resize", resizeWorkspace);

// ── 14. 鼠标按住中键/Space键平移画布 & Alt+滚轮无感缩放画布交互监听 ──
const canvasWrapperEl = document.querySelector(".canvas-wrapper") as HTMLElement;

// Alt + 滚轮缩放整个画布
canvasWrapperEl.addEventListener("wheel", (e) => {
  if (e.altKey) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.05 : 0.95;
    canvasZoomFactor = Math.min(Math.max(canvasZoomFactor * zoomFactor, 0.15), 6.0);
    resizeWorkspace();
  }
}, { passive: false });

// 双击空白处快速重置整个画布的平移与缩放
canvasWrapperEl.addEventListener("dblclick", (e) => {
  if (e.target === canvasWrapperEl) {
    canvasZoomFactor = 1.0;
    canvasPanX = 0;
    canvasPanY = 0;
    resizeWorkspace();
  }
});

// 在 canvasWrapperEl 上按下鼠标中键，或者空格+左键启动画布平移
canvasWrapperEl.addEventListener("mousedown", (e) => {
  if (!rawImage) return;

  if (isSpacePressed || e.button === 1) {
    e.preventDefault();
    isDraggingCanvas = true;
    canvasDragStartX = e.clientX;
    canvasDragStartY = e.clientY;
    startPanX = canvasPanX;
    startPanY = canvasPanY;
    canvasWrapperEl.style.cursor = "grabbing";
    mainCanvas.style.cursor = "grabbing";
  }
});

// 全局监听鼠标移动更新画布平移位移 (彻底解除 canvas 边界限制)
window.addEventListener("mousemove", (e) => {
  if (!rawImage || !isDraggingCanvas) return;

  e.preventDefault();
  const dx = e.clientX - canvasDragStartX;
  const dy = e.clientY - canvasDragStartY;
  canvasPanX = startPanX + dx;
  canvasPanY = startPanY + dy;
  resizeWorkspace();
});

// 全局键盘监听，空格键按下时切换为手掌平移状态
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    // 仅在非输入状态下拦截空格键
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) {
      return;
    }
    isSpacePressed = true;
    canvasWrapperEl.style.cursor = "grab";
    mainCanvas.style.cursor = "grab";
    e.preventDefault();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    isSpacePressed = false;
    canvasWrapperEl.style.cursor = "default";
    mainCanvas.style.cursor = isEraserActive ? "none" : "default";
  }
});
