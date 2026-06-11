import "./style.css";
import JSZip from "jszip";

const isSimpleStudio = document.body.classList.contains("simple-studio");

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
const workspaceTopBar = document.querySelector(".workspace-top-bar") as HTMLElement;
const workspaceControls = document.querySelector(".workspace-controls") as HTMLElement;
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
const fpsSlider = document.getElementById("fps-slider") as HTMLInputElement | null;
const fpsVal = document.getElementById("fps-val") as HTMLElement | null;

const copySheetBtn = document.getElementById("copy-sheet-btn") as HTMLButtonElement;
const exportSheetBtn = document.getElementById("export-sheet-btn") as HTMLButtonElement;
const exportZipBtn = document.getElementById("export-zip-btn") as HTMLButtonElement;
const publishPetIdInput = document.getElementById("publish-pet-id-input") as HTMLInputElement;
const publishActionTypeSelect = document.getElementById("publish-action-type-select") as HTMLSelectElement;
const publishAuthorInput = document.getElementById("publish-author-input") as HTMLInputElement;
const publishTitleInput = document.getElementById("publish-title-input") as HTMLInputElement;
const publishDescriptionInput = document.getElementById("publish-description-input") as HTMLTextAreaElement;
const addCurrentActionBtn = document.getElementById("add-current-action-btn") as HTMLButtonElement;
const batchImportActionsBtn = document.getElementById("batch-import-actions-btn") as HTMLButtonElement;
const batchActionFilesInput = document.getElementById("batch-action-files-input") as HTMLInputElement;
const publishItemsList = document.getElementById("publish-items-list") as HTMLDivElement;
const publishStatusText = document.getElementById("publish-status-text") as HTMLParagraphElement;
const publishActionsBtn = document.getElementById("publish-actions-btn") as HTMLButtonElement;
const publishCountBadge = document.getElementById("publish-count-badge") as HTMLSpanElement;
const inlineExportActionsSlot = document.getElementById("inline-export-actions-slot") as HTMLDivElement | null;

const exportActions = document.querySelector(".export-actions");
if (inlineExportActionsSlot && exportActions) {
  inlineExportActionsSlot.append(exportActions);
  document.querySelector(".export-card")?.classList.add("export-card-empty");
}
if (isSimpleStudio) {
  document.querySelector(".publish-card")?.remove();
}
if (isSimpleStudio) {
  const rightPanelBody = document.querySelector(".right-panel .panel-body");
  const exportCard = document.querySelector(".export-card");
  if (rightPanelBody) {
    workspaceControls.classList.add("simple-sidebar-tools");
    rightPanelBody.append(workspaceControls);
    if (exportCard) rightPanelBody.append(exportCard);
  }
}
if (!isSimpleStudio) {
  document.querySelector(".publish-card-header h3")!.textContent = "动作发布";
  document.querySelector(".publish-card-header p")!.textContent = "上方队列用于批量动作；下方信息用于当前工作台单张动作。";
}
copySheetBtn.querySelector("strong")!.textContent = "一键复制";
exportSheetBtn.querySelector("strong")!.textContent = "导出动作";
exportZipBtn.querySelector("strong")!.textContent = "逐帧导出";
colorPickerBtn.title = "吸管去背景";
colorPickerBtn.setAttribute("aria-label", "吸管去背景");
eraserToolBtn.title = "橡皮擦";
eraserToolBtn.setAttribute("aria-label", "橡皮擦");
copySheetBtn.title = "一键复制动作图";
copySheetBtn.setAttribute("aria-label", "一键复制动作图");
exportSheetBtn.title = "导出动作图";
exportSheetBtn.setAttribute("aria-label", "导出动作图");
exportZipBtn.title = "逐帧导出 ZIP";
exportZipBtn.setAttribute("aria-label", "逐帧导出 ZIP");
if (!isSimpleStudio) {
  addCurrentActionBtn.querySelector("span")!.textContent = "添加到发布列表";
  batchImportActionsBtn.querySelector("span")!.textContent = "批量导入";
  publishActionsBtn.querySelector("span")!.textContent = "导入到 LingoPet";
}
const publishActionsRow = document.querySelector(".publish-actions");
const publishFields = document.querySelector(".publish-fields");
if (!isSimpleStudio && publishActionsRow && publishFields) {
  publishActionsRow.replaceChildren(batchImportActionsBtn, publishActionsBtn, addCurrentActionBtn);
  const queueLabel = document.createElement("div");
  queueLabel.className = "publish-section-label publish-queue-label";
  queueLabel.textContent = "批量动作队列";
  publishItemsList.before(queueLabel);
  const fieldsLabel = document.createElement("div");
  fieldsLabel.className = "publish-section-label publish-current-label";
  fieldsLabel.textContent = "当前工作台动作信息";
  publishFields.before(fieldsLabel);
}

// 📐 规格选择按钮获取
if (!isSimpleStudio) {
  addCurrentActionBtn.querySelector("span")!.textContent = "添加到发布列表";
}
const emptyActionOption = document.createElement("option");
emptyActionOption.value = "";
emptyActionOption.textContent = "请选择";
if (!isSimpleStudio) {
  publishActionTypeSelect.prepend(emptyActionOption);
  publishActionTypeSelect.value = "";
}
const syncToLingoPetBtn = document.createElement("button");
syncToLingoPetBtn.id = "sync-to-lingopet-btn";
syncToLingoPetBtn.className = "publish-submit-btn secondary-sync";
syncToLingoPetBtn.type = "button";
syncToLingoPetBtn.innerHTML = `<span>导入并发布</span>`;
if (!isSimpleStudio) {
  publishActionsRow?.append(syncToLingoPetBtn);
}

const toggleToolsBtn = document.createElement("button");
toggleToolsBtn.id = "toggle-tools-btn";
toggleToolsBtn.className = "action-btn";
toggleToolsBtn.type = "button";
toggleToolsBtn.title = "显示或隐藏工具面板";
toggleToolsBtn.setAttribute("aria-label", "隐藏工具面板");
toggleToolsBtn.setAttribute("aria-pressed", "false");
toggleToolsBtn.innerHTML = `<span>隐藏工具面板</span>`;
workspaceTopBar.insertBefore(toggleToolsBtn, workspaceTopBar.querySelector(".history-controls"));
toggleToolsBtn.addEventListener("click", () => {
  const collapsed = workspace.classList.toggle("tools-collapsed");
  toggleToolsBtn.setAttribute("aria-pressed", String(collapsed));
  toggleToolsBtn.setAttribute("aria-label", collapsed ? "显示工具面板" : "隐藏工具面板");
  toggleToolsBtn.querySelector("span")!.textContent = collapsed ? "显示工具面板" : "隐藏工具面板";
  requestAnimationFrame(resizeWorkspace);
});

const spec4Btn = document.getElementById("spec-4-btn") as HTMLButtonElement;
const spec42x2Btn = document.getElementById("spec-4-2x2-btn") as HTMLButtonElement;
const spec8Btn = document.getElementById("spec-8-btn") as HTMLButtonElement;
const spec81x8Btn = document.getElementById("spec-8-1x8-btn") as HTMLButtonElement;
spec4Btn.title = "1x4";
spec4Btn.setAttribute("aria-label", "选择 1x4 规格");
spec42x2Btn.title = "2x2";
spec42x2Btn.setAttribute("aria-label", "选择 2x2 规格");
spec81x8Btn.title = "1x8";
spec81x8Btn.setAttribute("aria-label", "选择 1x8 规格");
spec8Btn.title = "2x4";
spec8Btn.setAttribute("aria-label", "选择 2x4 规格");
document.documentElement.dataset.theme = "day";

const topWorkflow = document.createElement("div");
topWorkflow.className = "top-workflow";
const specSwitcher = document.createElement("div");
specSwitcher.className = "top-spec-switcher";
specSwitcher.title = "切图动作网格规格";
specSwitcher.setAttribute("aria-label", "切图动作网格规格");
specSwitcher.append(spec4Btn, spec42x2Btn, spec81x8Btn, spec8Btn);
topWorkflow.append(specSwitcher);
workspaceTopBar.insertBefore(topWorkflow, workspaceTopBar.querySelector(".history-controls"));

if (!isSimpleStudio && publishActionsRow && publishFields) {
  publishActionsRow.replaceChildren(batchImportActionsBtn, publishActionsBtn);
  publishActionsRow.append(syncToLingoPetBtn);
  const currentActionPanel = document.createElement("div");
  currentActionPanel.className = "control-card current-action-tool-card";
  currentActionPanel.innerHTML = `<h3><span class="card-icon">+</span>当前工作台动作信息</h3>`;
  currentActionPanel.append(publishFields, publishDescriptionInput.closest("label")!, addCurrentActionBtn);
  workspaceControls.append(currentActionPanel);
}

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
let hasLastEraserPoint = false;

let userGuideX = 60; // 默认偏左自定义对齐辅助线，所有格子内相对同步，支持拖拽
let userGuideY = 60; // 默认偏上自定义对齐辅助线，所有格子内相对同步，支持拖拽
const GUIDE_HIT_TOLERANCE = 6;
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
let selectedFrameIdx = 0;

let currentMode = "focus";
let currentStyle = "pixel";

type ActionType = "focus" | "music" | "merit";
const ACTION_TYPES = ["focus", "music", "merit"] as const;
type PublishStatus = "ready" | "processing" | "published" | "error";

interface PublishItem {
  id: string;
  file?: File;
  fileName: string;
  petId: string;
  actionType: ActionType;
  title: string;
  author: string;
  promptUsed: string;
  framesCount: 4 | 8;
  frameDuration: number;
  imageBufferBase64: string;
  previewUrl: string;
  sheetDataUrl: string;
  workspaceDataUrl: string;
  workspaceSpecKey: GridSpecKey;
  chromaColor: [number, number, number] | null;
  chromaTolerance: number;
  chromaFeather: number;
  status: PublishStatus;
  error: string;
  specKey: GridSpecKey;
}

interface ProcessedActionImage {
  canvas: HTMLCanvasElement;
  framesCount: 4 | 8;
  specKey: GridSpecKey;
  chromaColor: [number, number, number] | null;
  chromaTolerance: number;
  chromaFeather: number;
  warning: string;
}

interface FrameExtraction {
  canvas: HTMLCanvasElement;
  bbox: Bounds | null;
  lowerCenterX: number;
}

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface ShareResponse {
  success: boolean;
  items?: unknown[];
  importManifestUrl?: string;
  openAppUrl?: string;
  error?: string;
}

const WORKSHOP_SHARE_API = import.meta.env.VITE_WORKSHOP_SHARE_API || "https://api.lingopet.xyz/api/share";
const ACTION_FRAME_DURATIONS: Record<ActionType, number> = {
  focus: 300,
  music: 140,
  merit: 150,
};
const ACTION_LABELS: Record<ActionType, string> = {
  focus: "专注模式",
  music: "音乐律动",
  merit: "功德模式",
};
const publishItems: PublishItem[] = [];
let publishSeq = 0;
let activePublishItemId = "";
let suppressPublishSync = false;

// 🎯 4帧 与 8帧 固定规格平移缩放状态数据结构
interface FrameTransform {
  x: number;
  y: number;
  scale: number;
}
type GridSpecKey = "4-1x4" | "4-2x2" | "8-2x4" | "8-1x8";

interface GridSpec {
  frameCount: 4 | 8;
  cols: number;
  rows: number;
}

interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CropCell {
  x: number;
  y: number;
  w: number;
  h: number;
}

const GRID_SPECS: Record<GridSpecKey, GridSpec> = {
  "4-1x4": { frameCount: 4, cols: 4, rows: 1 },
  "4-2x2": { frameCount: 4, cols: 2, rows: 2 },
  "8-2x4": { frameCount: 8, cols: 4, rows: 2 },
  "8-1x8": { frameCount: 8, cols: 8, rows: 1 },
};

let currentSpec: GridSpecKey = "4-1x4";
let transforms: FrameTransform[] = [];

// 拖动图片交互临时状态
let isDraggingFrame = false;
let activeFrameIdx = -1;
let dragStartX = 0;
let dragStartY = 0;
let startTransformX = 0;
let startTransformY = 0;

const frameOffsets: Record<number, { x: number; y: number }> = {};

function getCurrentGridSpec(): GridSpec {
  return GRID_SPECS[currentSpec];
}

function getFrameCount(): number {
  return getCurrentGridSpec().frameCount;
}

function getFramePosition(idx: number): { col: number; row: number; gx: number; gy: number } {
  const cols = getCurrentGridSpec().cols;
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  return {
    col,
    row,
    gx: col * 192,
    gy: row * 208,
  };
}

function getFrameIndexAt(mx: number, my: number): number | null {
  const spec = getCurrentGridSpec();
  const col = Math.floor(mx / 192);
  const row = Math.floor(my / 208);
  if (col < 0 || col >= spec.cols || row < 0 || row >= spec.rows) return null;
  const idx = row * spec.cols + col;
  return idx >= 0 && idx < spec.frameCount ? idx : null;
}

function getCanvasPointer(e: MouseEvent | WheelEvent): { mx: number; my: number; scaleX: number; scaleY: number } | null {
  const container = document.getElementById("canvas-container");
  if (!container) return null;
  const rect = container.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const scaleX = mainCanvas.width / rect.width;
  const scaleY = mainCanvas.height / rect.height;
  return {
    mx: (e.clientX - rect.left) * scaleX,
    my: (e.clientY - rect.top) * scaleY,
    scaleX,
    scaleY,
  };
}

function getSourceGridSpec(): GridSpec {
  return getCurrentGridSpec();
}

function standardizerOutputSpecForFrameCount(frameCount: number): GridSpecKey {
  return frameCount === 8 ? "8-2x4" : "4-1x4";
}

function isStandardSpriteSheet(image: HTMLImageElement, specKey = detectGridSpecFromImage(image)): boolean {
  const spec = GRID_SPECS[specKey];
  return image.naturalWidth === spec.cols * 192 && image.naturalHeight === spec.rows * 208;
}

function loadImageToWorkspace(image: HTMLImageElement, specKey: GridSpecKey, clearFields = true): void {
  setGridSpecSilently(specKey);
  rawImage = image;
  if (clearFields) clearCurrentActionFields();
  initWorkspace();
}

function imageFromCanvas(canvas: HTMLCanvasElement): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("标准化后的图片载入失败。"));
    img.src = canvas.toDataURL("image/png");
  });
}

function createSpriteStandardizer() {
  const overlay = document.createElement("div");
  overlay.className = "standardizer-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <section class="standardizer-shell" role="dialog" aria-modal="true" aria-label="标准化裁剪">
      <header class="standardizer-header">
        <div>
          <p class="standardizer-kicker">标准化裁剪</p>
          <h2>把非标准精灵图整理成 192×208 横版帧</h2>
        </div>
        <button class="standardizer-close" type="button" aria-label="关闭">×</button>
      </header>
      <div class="standardizer-steps" aria-label="处理步骤">
        <span class="active">1 选规格</span>
        <span class="active">2 调框</span>
        <span>3 应用到工作台</span>
      </div>
      <div class="standardizer-body">
        <aside class="standardizer-panel">
          <div class="standardizer-section">
            <h3>源图布局</h3>
            <div class="standardizer-specs">
              <button type="button" data-spec="4-1x4">4帧 1×4</button>
              <button type="button" data-spec="4-2x2">4帧 2×2</button>
              <button type="button" data-spec="8-1x8">8帧 1×8</button>
              <button type="button" data-spec="8-2x4">8帧 2×4</button>
            </div>
          </div>
          <div class="standardizer-section">
            <h3>当前帧</h3>
            <div class="standardizer-frame-tabs"></div>
            <label class="standardizer-range">
              <span>裁剪框倍率 <strong data-role="scale-text">1.00</strong></span>
              <input type="range" min="0.45" max="1.8" step="0.01" value="1" data-role="scale">
            </label>
          </div>
          <div class="standardizer-actions">
            <button type="button" data-action="smart-all" class="primary-soft">自动框选</button>
            <button type="button" data-action="sync-size">框大小同步</button>
            <button type="button" data-action="sync-y">框高度同步</button>
            <button type="button" data-action="smart-current">重置当前帧</button>
            <button type="button" data-action="reset">重置裁剪框</button>
          </div>
        </aside>
        <main class="standardizer-work">
          <div class="standardizer-toolbar">
            <span data-role="status">拖动裁剪框，右下角可等比例缩放。</span>
            <button type="button" data-action="fit">适配视图</button>
          </div>
          <div class="standardizer-canvas-wrap">
            <canvas class="standardizer-source"></canvas>
          </div>
          <div class="standardizer-preview-card">
            <div class="standardizer-preview-head">
              <span>输出预览</span>
              <strong data-role="output-size">768×208</strong>
            </div>
            <div class="standardizer-preview-wrap">
              <canvas class="standardizer-output"></canvas>
            </div>
          </div>
        </main>
      </div>
      <footer class="standardizer-footer">
        <button type="button" data-action="cancel">取消</button>
        <button type="button" data-action="apply" class="standardizer-apply">应用到工作台</button>
      </footer>
    </section>
  `;
  document.body.append(overlay);

  const sourceCanvas = overlay.querySelector(".standardizer-source") as HTMLCanvasElement;
  const outputCanvas = overlay.querySelector(".standardizer-output") as HTMLCanvasElement;
  const sourceCtx = sourceCanvas.getContext("2d")!;
  const outputCtx = outputCanvas.getContext("2d")!;
  const sourceWrap = overlay.querySelector(".standardizer-canvas-wrap") as HTMLElement;
  const statusEl = overlay.querySelector('[data-role="status"]') as HTMLElement;
  const outputSizeEl = overlay.querySelector('[data-role="output-size"]') as HTMLElement;
  const frameTabs = overlay.querySelector(".standardizer-frame-tabs") as HTMLElement;
  const scaleInput = overlay.querySelector('[data-role="scale"]') as HTMLInputElement;
  const scaleText = overlay.querySelector('[data-role="scale-text"]') as HTMLElement;
  const specButtons = [...overlay.querySelectorAll<HTMLButtonElement>(".standardizer-specs button")];

  let sourceImage: HTMLImageElement | null = null;
  let sourceSpec: GridSpecKey = "4-1x4";
  let cells: CropCell[] = [];
  let boxes: CropBox[] = [];
  let selected = 0;
  let zoom = 1;
  let pointerMode: "none" | "move" | "resize" = "none";
  let dragOffset = { x: 0, y: 0 };
  let resizeAnchor = { x: 0, y: 0 };

  const aspect = () => 192 / 208;
  const frameCount = () => GRID_SPECS[sourceSpec].frameCount;
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  function makeCells(): void {
    if (!sourceImage) return;
    const spec = GRID_SPECS[sourceSpec];
    cells = [];
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const x1 = Math.round((c * sourceImage.naturalWidth) / spec.cols);
        const x2 = Math.round(((c + 1) * sourceImage.naturalWidth) / spec.cols);
        const y1 = Math.round((r * sourceImage.naturalHeight) / spec.rows);
        const y2 = Math.round(((r + 1) * sourceImage.naturalHeight) / spec.rows);
        cells.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
      }
    }
  }

  function clampBox(box: CropBox): CropBox {
    if (!sourceImage) return box;
    let w = Math.max(12, Math.round(box.w));
    let h = Math.round(w / aspect());
    if (h > sourceImage.naturalHeight) {
      h = sourceImage.naturalHeight;
      w = Math.round(h * aspect());
    }
    if (w > sourceImage.naturalWidth) {
      w = sourceImage.naturalWidth;
      h = Math.round(w / aspect());
    }
    return {
      x: clamp(Math.round(box.x), 0, Math.max(0, sourceImage.naturalWidth - w)),
      y: clamp(Math.round(box.y), 0, Math.max(0, sourceImage.naturalHeight - h)),
      w,
      h,
    };
  }

  function makeBoxInCell(cell: CropCell, scale = 1): CropBox {
    let w = cell.w;
    let h = Math.round(w / aspect());
    if (h > cell.h) {
      h = cell.h;
      w = Math.round(h * aspect());
    }
    w = Math.max(12, Math.round(w * scale));
    h = Math.max(12, Math.round(h * scale));
    return clampBox({
      x: Math.round(cell.x + (cell.w - w) / 2),
      y: Math.round(cell.y + (cell.h - h) / 2),
      w,
      h,
    });
  }

  function resetBoxes(): void {
    makeCells();
    boxes = cells.slice(0, frameCount()).map((cell) => makeBoxInCell(cell));
    selected = 0;
    syncScale();
    renderFrameTabs();
    draw();
  }

  function renderFrameTabs(): void {
    frameTabs.innerHTML = "";
    boxes.forEach((_, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(index + 1);
      btn.className = index === selected ? "active" : "";
      btn.addEventListener("click", () => {
        selected = index;
        syncScale();
        renderFrameTabs();
        draw();
      });
      frameTabs.append(btn);
    });
  }

  function syncScale(): void {
    const box = boxes[selected];
    const cell = cells[selected];
    if (!box || !cell) return;
    const base = makeBoxInCell(cell);
    const scale = box.w / base.w;
    scaleInput.value = String(clamp(scale, Number(scaleInput.min), Number(scaleInput.max)));
    scaleText.textContent = scale.toFixed(2);
  }

  function setSelectedScale(scale: number): void {
    const box = boxes[selected];
    const cell = cells[selected];
    if (!box || !cell) return;
    const base = makeBoxInCell(cell);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    boxes[selected] = clampBox({
      x: Math.round(cx - (base.w * scale) / 2),
      y: Math.round(cy - (base.h * scale) / 2),
      w: Math.round(base.w * scale),
      h: Math.round(base.h * scale),
    });
    syncScale();
    draw();
  }

  function canvasPos(evt: PointerEvent): { x: number; y: number } {
    const rect = sourceCanvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / Math.max(1, rect.width)) * sourceCanvas.width / zoom,
      y: ((evt.clientY - rect.top) / Math.max(1, rect.height)) * sourceCanvas.height / zoom,
    };
  }

  function hitBox(point: { x: number; y: number }): number {
    for (let i = boxes.length - 1; i >= 0; i--) {
      const box = boxes[i];
      if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return i;
    }
    return -1;
  }

  function hitHandle(point: { x: number; y: number }, box: CropBox): boolean {
    const size = Math.max(10, 18 / zoom);
    return point.x >= box.x + box.w - size && point.y >= box.y + box.h - size;
  }

  function fitView(): void {
    if (!sourceImage) return;
    const maxW = Math.max(240, sourceWrap.clientWidth - 28);
    const maxH = Math.max(240, sourceWrap.clientHeight - 28);
    zoom = Math.min(1, maxW / sourceImage.naturalWidth, maxH / sourceImage.naturalHeight);
    draw();
  }

  function isForegroundPixel(data: Uint8ClampedArray, offset: number, bgColors: [number, number, number][]): boolean {
    if (data[offset + 3] < 24) return false;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    if (g > 145 && r < 145 && b < 145 && g - r > 28 && g - b > 28) return false;
    return !bgColors.some(([br, bg, bb]) => Math.hypot(r - br, g - bg, b - bb) <= 54);
  }

  function smartFit(index: number): void {
    if (!sourceImage || !cells[index]) return;
    const cell = cells[index];
    const scan = document.createElement("canvas");
    scan.width = sourceImage.naturalWidth;
    scan.height = sourceImage.naturalHeight;
    const scanCtx = scan.getContext("2d", { willReadFrequently: true });
    if (!scanCtx) return;
    scanCtx.drawImage(sourceImage, 0, 0);
    const imageData = scanCtx.getImageData(0, 0, scan.width, scan.height);
    const bgColors = estimateBorderColors(imageData);
    const data = imageData.data;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let y = cell.y; y < cell.y + cell.h; y++) {
      for (let x = cell.x; x < cell.x + cell.w; x++) {
        const offset = (y * scan.width + x) * 4;
        if (!isForegroundPixel(data, offset, bgColors)) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    if (!Number.isFinite(minX)) return;
    const pad = Math.max(12, Math.round(Math.min(cell.w, cell.h) * 0.045));
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    const contentW = maxX - minX + 1;
    const contentH = maxY - minY + 1;
    let w = Math.max(contentW, Math.round(contentH * aspect()));
    let h = Math.round(w / aspect());
    if (h < contentH) {
      h = contentH;
      w = Math.round(h * aspect());
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    boxes[index] = clampBox({
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      w,
      h,
    });
  }

  function smartFitAll(): void {
    boxes.forEach((_, index) => smartFit(index));
    syncScale();
    draw();
  }

  function syncCurrentSizeToAll(): void {
    const ref = boxes[selected];
    if (!ref) return;
    boxes = boxes.map((box) => {
      const cx = box.x + box.w / 2;
      const cy = box.y + box.h / 2;
      return clampBox({ x: Math.round(cx - ref.w / 2), y: Math.round(cy - ref.h / 2), w: ref.w, h: ref.h });
    });
    syncScale();
    draw();
  }

  function syncCurrentYToAll(): void {
    const ref = boxes[selected];
    if (!ref) return;
    const cy = ref.y + ref.h / 2;
    boxes = boxes.map((box) => clampBox({ ...box, y: Math.round(cy - box.h / 2) }));
    draw();
  }

  function buildOutput(): HTMLCanvasElement {
    if (!sourceImage) return outputCanvas;
    const outputSpec = GRID_SPECS[standardizerOutputSpecForFrameCount(frameCount())];
    outputCanvas.width = outputSpec.cols * 192;
    outputCanvas.height = outputSpec.rows * 208;
    outputCtx.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
    outputCtx.imageSmoothingEnabled = false;
    boxes.slice(0, frameCount()).forEach((box, index) => {
      const col = index % outputSpec.cols;
      const row = Math.floor(index / outputSpec.cols);
      outputCtx.drawImage(sourceImage!, box.x, box.y, box.w, box.h, col * 192, row * 208, 192, 208);
    });
    outputSizeEl.textContent = outputCanvas.width + "×" + outputCanvas.height;
    return outputCanvas;
  }

  function draw(): void {
    if (!sourceImage) return;
    sourceCanvas.width = Math.max(1, Math.round(sourceImage.naturalWidth * zoom));
    sourceCanvas.height = Math.max(1, Math.round(sourceImage.naturalHeight * zoom));
    sourceCtx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
    sourceCtx.imageSmoothingEnabled = false;
    sourceCtx.drawImage(sourceImage, 0, 0, sourceCanvas.width, sourceCanvas.height);
    sourceCtx.save();
    sourceCtx.scale(zoom, zoom);
    cells.slice(0, frameCount()).forEach((cell, index) => {
      sourceCtx.lineWidth = 1 / zoom;
      sourceCtx.strokeStyle = "rgba(255,255,255,0.28)";
      sourceCtx.strokeRect(cell.x, cell.y, cell.w, cell.h);
      sourceCtx.fillStyle = "rgba(16,185,129,0.9)";
      sourceCtx.fillRect(cell.x, cell.y, 26 / zoom, 20 / zoom);
      sourceCtx.setTransform(1, 0, 0, 1, 0, 0);
      sourceCtx.fillStyle = "#fff";
      sourceCtx.font = "700 12px system-ui";
      sourceCtx.fillText(String(index + 1), cell.x * zoom + 8, cell.y * zoom + 14);
      sourceCtx.setTransform(zoom, 0, 0, zoom, 0, 0);
    });
    boxes.slice(0, frameCount()).forEach((box, index) => {
      const active = index === selected;
      sourceCtx.fillStyle = active ? "rgba(56,189,248,.12)" : "rgba(34,197,94,.08)";
      sourceCtx.strokeStyle = active ? "#38bdf8" : "#22c55e";
      sourceCtx.lineWidth = (active ? 3 : 2) / zoom;
      sourceCtx.fillRect(box.x, box.y, box.w, box.h);
      sourceCtx.strokeRect(box.x, box.y, box.w, box.h);
      const handle = Math.max(10, 15 / zoom);
      sourceCtx.fillStyle = active ? "#38bdf8" : "#22c55e";
      sourceCtx.fillRect(box.x + box.w - handle, box.y + box.h - handle, handle, handle);
    });
    sourceCtx.restore();
    const box = boxes[selected];
    if (box) {
      statusEl.textContent = "第 " + (selected + 1) + " 帧：源裁剪 " + Math.round(box.w) + "×" + Math.round(box.h) + "，输出 192×208";
    }
    renderFrameTabs();
    buildOutput();
  }

  function setSpec(specKey: GridSpecKey): void {
    sourceSpec = specKey;
    specButtons.forEach((button) => button.classList.toggle("active", button.dataset.spec === specKey));
    resetBoxes();
    smartFitAll();
  }

  sourceCanvas.addEventListener("pointerdown", (evt) => {
    if (!sourceImage) return;
    const point = canvasPos(evt);
    const hit = hitBox(point);
    if (hit < 0) return;
    selected = hit;
    const box = boxes[selected];
    pointerMode = hitHandle(point, box) ? "resize" : "move";
    dragOffset = { x: point.x - box.x, y: point.y - box.y };
    resizeAnchor = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    sourceCanvas.setPointerCapture(evt.pointerId);
    syncScale();
    draw();
  });

  sourceCanvas.addEventListener("pointermove", (evt) => {
    if (pointerMode === "none" || !sourceImage) return;
    const point = canvasPos(evt);
    const box = boxes[selected];
    if (!box) return;
    if (pointerMode === "move") {
      boxes[selected] = clampBox({ ...box, x: Math.round(point.x - dragOffset.x), y: Math.round(point.y - dragOffset.y) });
    } else {
      const dx = Math.abs(point.x - resizeAnchor.x) * 2;
      const dy = Math.abs(point.y - resizeAnchor.y) * 2;
      const w = Math.max(dx, dy * aspect());
      const h = w / aspect();
      boxes[selected] = clampBox({
        x: Math.round(resizeAnchor.x - w / 2),
        y: Math.round(resizeAnchor.y - h / 2),
        w: Math.round(w),
        h: Math.round(h),
      });
      syncScale();
    }
    draw();
  });

  sourceCanvas.addEventListener("pointerup", (evt) => {
    pointerMode = "none";
    try {
      sourceCanvas.releasePointerCapture(evt.pointerId);
    } catch {}
  });

  sourceCanvas.addEventListener("wheel", (evt) => {
    if (!sourceImage) return;
    evt.preventDefault();
    const factor = evt.deltaY < 0 ? 0.96 : 1.04;
    const box = boxes[selected];
    if (!box) return;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    boxes[selected] = clampBox({
      x: Math.round(cx - (box.w * factor) / 2),
      y: Math.round(cy - (box.h * factor) / 2),
      w: Math.round(box.w * factor),
      h: Math.round(box.h * factor),
    });
    syncScale();
    draw();
  }, { passive: false });

  scaleInput.addEventListener("input", () => setSelectedScale(Number(scaleInput.value)));
  specButtons.forEach((button) => {
    button.addEventListener("click", () => setSpec(button.dataset.spec as GridSpecKey));
  });
  overlay.querySelector(".standardizer-close")?.addEventListener("click", close);
  overlay.querySelector('[data-action="cancel"]')?.addEventListener("click", close);
  overlay.querySelector('[data-action="fit"]')?.addEventListener("click", fitView);
  overlay.querySelector('[data-action="smart-all"]')?.addEventListener("click", smartFitAll);
  overlay.querySelector('[data-action="smart-current"]')?.addEventListener("click", () => {
    smartFit(selected);
    syncScale();
    draw();
  });
  overlay.querySelector('[data-action="sync-size"]')?.addEventListener("click", syncCurrentSizeToAll);
  overlay.querySelector('[data-action="sync-y"]')?.addEventListener("click", syncCurrentYToAll);
  overlay.querySelector('[data-action="reset"]')?.addEventListener("click", resetBoxes);
  overlay.querySelector('[data-action="apply"]')?.addEventListener("click", async () => {
    const out = buildOutput();
    const image = await imageFromCanvas(out);
    loadImageToWorkspace(image, standardizerOutputSpecForFrameCount(frameCount()), true);
    close();
  });

  function open(image: HTMLImageElement, initialSpec: GridSpecKey): void {
    sourceImage = image;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    setSpec(initialSpec);
    requestAnimationFrame(fitView);
  }

  function close(): void {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    pointerMode = "none";
  }

  return { open, close };
}

const spriteStandardizer = createSpriteStandardizer();

function openStandardizerForImage(image: HTMLImageElement, initialSpec = detectGridSpecFromImage(image)): void {
  spriteStandardizer.open(image, initialSpec);
}

const standardizeBtn = document.createElement("button");
standardizeBtn.id = "standardize-crop-btn";
standardizeBtn.className = "action-btn standardize-crop-btn";
standardizeBtn.type = "button";
standardizeBtn.title = "标准化裁剪";
standardizeBtn.setAttribute("aria-label", "标准化裁剪");
standardizeBtn.innerHTML = "<span>标准化裁剪</span>";
standardizeBtn.addEventListener("click", () => {
  if (rawImage) openStandardizerForImage(rawImage, currentSpec);
});
workspaceTopBar.insertBefore(standardizeBtn, workspaceTopBar.querySelector(".history-controls"));
if (isSimpleStudio) {
  const previewHeader = document.querySelector(".right-panel .panel-header");
  const canvasHeader = document.querySelector(".center-panel .panel-header");
  const historyControls = document.querySelector(".history-controls");
  if (previewHeader) {
    previewHeader.append(resetBtn);
  }
  if (canvasHeader && historyControls) {
    const canvasHeaderTools = document.createElement("div");
    canvasHeaderTools.className = "simple-canvas-header-tools";
    const canvasHeaderActions = document.createElement("div");
    canvasHeaderActions.className = "simple-canvas-header-actions";
    canvasHeaderActions.append(standardizeBtn, historyControls);
    canvasHeaderTools.append(topWorkflow, canvasHeaderActions);
    canvasHeader.append(canvasHeaderTools);
  }
}

// ── AIGC API 配置与大模型生成交互 ──

const DEFAULT_ENDPOINT = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-image-2";

if (!isSimpleStudio && apiEndpointInput && apiKeyInput && apiModelInput) {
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
}

// 手风琴折叠
apiConfigToggle?.addEventListener("click", () => {
  const isHidden = apiConfigFields.style.display === "none";
  apiConfigFields.style.display = isHidden ? "flex" : "none";
  apiConfigToggle.textContent = isHidden ? "API 接口配置 (展开/折叠) ▲" : "API 接口配置 (展开/折叠) ▼";
});

// 缁戝畾娴嬭瘯 API 杩為€氭€ф寜閽?
testConnectionBtn?.addEventListener("click", async () => {
  const endpoint = apiEndpointInput.value.trim();
  const key = apiKeyInput.value.trim();

  if (!endpoint || !key) {
    alert("请先填写 API Endpoint 和 API Key 密钥再进行测试！");
    return;
  }

  testConnectionBtn.disabled = true;
  testConnectionBtn.innerHTML = `<span>⏳ 正在测试连通性...</span>`;
  testConnectionBtn.style.background = "rgba(255,255,255,0.08)";

  // 12 绉掕秴鏃堕檺鍒?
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
      alert("API 连通测试成功。");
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
      friendlyMsg = "连接超时，中转地址可能不可达或响应过慢。";
    } else if (errMsgStr.includes("Failed to fetch") || (err && err.name === "TypeError")) {
      friendlyMsg = "Failed to fetch：可能是 CORS 限制、地址不可用，或中转服务未放行当前 Origin。";
    }

    alert("API connection test failed:\n\n" + friendlyMsg);
  } finally {
    setTimeout(() => {
      testConnectionBtn.disabled = false;
      testConnectionBtn.style.background = "";
      testConnectionBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-activity"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        <span>娴嬭瘯 API 杩為€氭€?/span>
      `;
    }, 2500);
  }
});

// ── 1. Prompt 模块业务逻辑 ──
function updatePrompt() {
  if (!promptTextarea) return;

  let basePrompt = PROMPT_DATABASE[currentMode]?.[currentStyle] || "";
  
  const hasRef = !!refImageImg?.src && refPreviewWrapper?.style.display !== "none";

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
    if (publishActionTypeSelect) publishActionTypeSelect.value = currentMode;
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

customDescInput?.addEventListener("input", updatePrompt);

copyPromptBtn?.addEventListener("click", () => {
  navigator.clipboard.writeText(promptTextarea.value)
    .then(() => {
      const span = copyPromptBtn.querySelector("span");
      if (span) {
        const origText = span.textContent;
        span.textContent = "已复制";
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
generateSpriteBtn?.addEventListener("click", async () => {
  const endpoint = apiEndpointInput.value.trim();
  const key = apiKeyInput.value.trim();
  const model = apiModelInput.value.trim();
  const prompt = promptTextarea.value.trim();

  if (!key) {
    alert("请先配置 API Key。");
    apiConfigFields.style.display = "flex";
    apiConfigToggle.textContent = "API 接口配置 (展开/折叠) ▲";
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
        
        // Route non-standard generated sheets through the crop standardizer first.
        const detectedSpec = detectGridSpecFromImage(autoImg);
        if (isStandardSpriteSheet(autoImg, detectedSpec)) {
          loadImageToWorkspace(autoImg, detectedSpec, true);
        } else {
          clearCurrentActionFields();
          openStandardizerForImage(autoImg, currentSpec);
        }
        
        // 3. 炫彩绿色成功反馈
        generateSpriteBtn.innerHTML = "<span>✓ 生成并已全自动填入工作台！</span>";
        generateSpriteBtn.style.background = "var(--success)";
        
        // 延迟 2 秒让用户看完绿色提示，然后完成 Promise
        setTimeout(() => {
          resolve();
        }, 2000);
      };
      autoImg.onerror = () => {
        reject(new Error("载入动作图失败，可能是 CORS 限制或网络中断。"));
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
loadToCanvasBtn?.addEventListener("click", () => {
  if (!generationImg.src) return;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const detectedSpec = detectGridSpecFromImage(img);
    if (isStandardSpriteSheet(img, detectedSpec)) {
      loadImageToWorkspace(img, detectedSpec, true);
    } else {
      clearCurrentActionFields();
      openStandardizerForImage(img, currentSpec);
    }
    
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

if (!isSimpleStudio) updatePrompt();

// ── 👥 角色一致性参考图业务逻辑 ──
let isHoveringRefZone = false;

refImageZone?.addEventListener("mouseenter", () => {
  isHoveringRefZone = true;
});
refImageZone?.addEventListener("mouseleave", () => {
  isHoveringRefZone = false;
});

refImageZone?.addEventListener("click", (e) => {
  if ((e.target as HTMLElement).id === "clear-ref-btn") return;
  refImageInput.click();
});

refImageInput?.addEventListener("change", (e) => {
  const files = (e.target as HTMLInputElement).files;
  if (files && files.length > 0) {
    handleRefFile(files[0]);
  }
});

// 拖拽至参考图区域
refImageZone?.addEventListener("dragover", (e) => {
  e.preventDefault();
  refImageZone.style.borderColor = "var(--accent)";
  refImageZone.style.background = "rgba(6, 182, 212, 0.04)";
});
refImageZone?.addEventListener("dragleave", () => {
  refImageZone.style.borderColor = "";
  refImageZone.style.background = "";
});
refImageZone?.addEventListener("drop", (e) => {
  e.preventDefault();
  refImageZone.style.borderColor = "";
  refImageZone.style.background = "";
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    handleRefFile(files[0]);
  }
});

// 清除参考图
clearRefBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  refImageImg.src = "";
  refImageInput.value = "";
  refPreviewWrapper.style.display = "none";
  refPlaceholder.style.display = "flex";
  updatePrompt();
});

function handleRefFile(file: File) {
  if (!file.type.startsWith("image/")) {
    alert("请上传或粘贴有效的图片文件作为角色参考图。");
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
  // 娓呯┖寰皟鍋忕Щ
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
  addCurrentActionBtn?.setAttribute("disabled", "true");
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
      const detectedSpec = detectGridSpecFromImage(img);
      if (isStandardSpriteSheet(img, detectedSpec)) {
        loadImageToWorkspace(img, detectedSpec, true);
      } else {
        clearCurrentActionFields();
        openStandardizerForImage(img, currentSpec);
      }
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

  // 1. 初始化原图离屏 Canvas
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rCtx = rawCanvas.getContext("2d")!;
  rCtx.drawImage(rawImage, 0, 0);

  // 2. 根据规格固定画布尺寸与相对定位外容器盒尺寸
  const spec = getCurrentGridSpec();
  mainCanvas.width = spec.cols * 192;
  mainCanvas.height = spec.rows * 208;

  const container = document.getElementById("canvas-container");
  if (container) {
    container.style.width = `${mainCanvas.width}px`;
    container.style.height = `${mainCanvas.height}px`;
  }

  // 计算单帧切片物理大小，以建立高精度独立的局部擦除蒙版
  const sourceSpec = getSourceGridSpec();
  let sourceCols = sourceSpec.cols;
  let sourceRows = sourceSpec.rows;
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  // 初始化各格子专属的局部擦除蒙版 Canvases 和独立的撤销重做 History 实例
  eraserMaskCanvases = [];
  maskHistory = [];
  lastActiveFrameIdx = 0;
  selectedFrameIdx = 0;

  for (let i = 0; i < getFrameCount(); i++) {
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
  addCurrentActionBtn?.removeAttribute("disabled");

  // 3. 自适应居中初始化各格子变型数据
  initTransforms();

  // 4. 閲嶇粯
  drawWorkspace();

  // 动态创建每一帧的缩放输入微控制浮层
  createFrameControlBadges();
  drawWorkspaceGrid();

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

  const sourceSpec = getSourceGridSpec();
  let sourceCols = sourceSpec.cols;
  let sourceRows = sourceSpec.rows;
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  const scaleX = 192 / singleW;
  const scaleY = 208 / singleH;
  const initialScale = Math.min(scaleX, scaleY, 1.0);

  for (let i = 0; i < getFrameCount(); i++) {
    const initT = getInitialTxTy(i, initialScale);
    transforms.push({
      x: initT.x,
      y: initT.y,
      scale: initialScale
    });
  }
}

function getSourceFrameGeometry(idx: number): { sx: number; sy: number; singleW: number; singleH: number } | null {
  if (!rawImage || idx < 0 || idx >= getFrameCount()) return null;

  const w = rawImage.naturalWidth;
  const h = rawImage.naturalHeight;
  const sourceSpec = getSourceGridSpec();
  const sourceCols = sourceSpec.cols;
  const sourceRows = sourceSpec.rows;
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  let srcCol: number;
  let srcRow: number;
  srcCol = idx % sourceCols;
  srcRow = Math.floor(idx / sourceCols);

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
    colorPreviewContainer.style.visibility = "visible";
  } else {
    isPickerActive = false;
    isEraserActive = true;
    colorPickerBtn.classList.remove("active");
    eraserToolBtn.classList.add("active");
    canvasWrapper.classList.add("eraser-active");
    canvasWrapper.classList.remove("picker-active");

    chromaControlsGroup.style.display = "none";
    eraserControlsGroup.style.display = "flex";
    colorPreviewContainer.style.display = "flex";
    colorPreviewContainer.style.visibility = isSimpleStudio ? "hidden" : "visible";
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
  colorPreviewContainer.style.visibility = "visible";
});

eraserToolBtn.addEventListener("click", () => {
  if (!rawImage) return;
  if (isEraserActive) {
    switchTool("chroma");
    return;
  }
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
  void syncActivePublishItemFromWorkspace();
}

// ── 📐 规格按钮切换绑定 ──
function updateSpecButtonStyles() {
  const buttons: Array<[GridSpecKey, HTMLButtonElement]> = [
    ["4-1x4", spec4Btn],
    ["4-2x2", spec42x2Btn],
    ["8-2x4", spec8Btn],
    ["8-1x8", spec81x8Btn],
  ];

  for (const [specKey, button] of buttons) {
    const isActive = currentSpec === specKey;
    button.classList.toggle("active", isActive);
    button.style.background = isActive ? "rgba(6, 182, 212, 0.2)" : "rgba(255,255,255,0.05)";
    button.style.borderColor = isActive ? "var(--accent)" : "rgba(255,255,255,0.1)";
    button.style.color = isActive ? "white" : "var(--text-muted)";
    button.style.fontWeight = isActive ? "600" : "500";
  }
}

function setGridSpec(spec: GridSpecKey) {
  if (currentSpec === spec) return;
  currentSpec = spec;
  updateSpecButtonStyles();

  if (rawImage) {
    initWorkspace();
  }
}

function setGridSpecSilently(spec: GridSpecKey): void {
  currentSpec = spec;
  updateSpecButtonStyles();
}

spec4Btn.addEventListener("click", () => setGridSpec("4-1x4"));
spec42x2Btn.addEventListener("click", () => setGridSpec("4-2x2"));
spec8Btn.addEventListener("click", () => setGridSpec("8-2x4"));
spec81x8Btn.addEventListener("click", () => setGridSpec("8-1x8"));

// ── 6. 吸色点选 (逆向投影公式) ──
mainCanvas.addEventListener("click", (e) => {
  if (!isPickerActive || !rawImage) return;

  const pointer = getCanvasPointer(e);
  if (!pointer) return;
  const { mx, my } = pointer;

  const idx = getFrameIndexAt(mx, my);
  if (idx === null) return;

  const { gx, gy } = getFramePosition(idx);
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
    toleranceSlider.value = "168";
    toleranceVal.textContent = "168";
    featherSlider.value = "2";
    featherVal.textContent = "2";
    processChromaKey(false);
    void syncActivePublishItemFromWorkspace();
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

window.addEventListener("keydown", (e) => {
  if (!rawImage || e.key !== "Escape") return;
  if (!isEraserActive && !isPickerActive) return;
  e.preventDefault();
  switchTool("chroma");
});

window.addEventListener("keydown", (e) => {
  if (!rawImage) return;
  const activeEl = document.activeElement;
  if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT")) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey && ["arrowleft", "a", "arrowright", "d", "arrowup", "w", "arrowdown", "s"].includes(key)) {
    e.preventDefault();
    const spec = getCurrentGridSpec();
    const col = selectedFrameIdx % spec.cols;
    const row = Math.floor(selectedFrameIdx / spec.cols);
    let nextCol = col;
    let nextRow = row;
    if (key === "arrowleft" || key === "a") nextCol = Math.max(0, col - 1);
    else if (key === "arrowright" || key === "d") nextCol = Math.min(spec.cols - 1, col + 1);
    else if (key === "arrowup" || key === "w") nextRow = Math.max(0, row - 1);
    else if (key === "arrowdown" || key === "s") nextRow = Math.min(spec.rows - 1, row + 1);
    selectedFrameIdx = Math.min(spec.frameCount - 1, nextRow * spec.cols + nextCol);
    drawWorkspaceGrid();
    return;
  }
  const delta = e.shiftKey ? 10 : 1;
  let dx = 0;
  let dy = 0;
  if (key === "arrowleft" || key === "a") dx = -delta;
  else if (key === "arrowright" || key === "d") dx = delta;
  else if (key === "arrowup" || key === "w") dy = -delta;
  else if (key === "arrowdown" || key === "s") dy = delta;
  else return;

  const t = transforms[selectedFrameIdx];
  if (!t) return;
  e.preventDefault();
  t.x += dx;
  t.y += dy;
  processChromaKey(false);
  drawWorkspaceGrid();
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

  const pointer = getCanvasPointer(e);
  if (!pointer) {
    brushPreview.style.display = "none";
    return;
  }
  const { mx, my } = pointer;
  const frameIdx = getFrameIndexAt(mx, my);
  if (frameIdx === null) {
    brushPreview.style.display = "none";
    return;
  }

  const size = Number(eraserSizeSlider.value);

  brushPreview.style.display = "block";
  brushPreview.style.width = `${size}px`;
  brushPreview.style.height = `${size}px`;
  brushPreview.style.left = `${mx}px`;
  brushPreview.style.top = `${my}px`;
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

  // 1. 获取原图行列结构，计算单帧切片物理尺寸
  const sourceSpec = getSourceGridSpec();
  let sourceCols = sourceSpec.cols;
  let sourceRows = sourceSpec.rows;
  const singleW = w / sourceCols;
  const singleH = h / sourceRows;

  tempSliceCanvas.width = singleW;
  tempSliceCanvas.height = singleH;
  const tempCtx = tempSliceCanvas.getContext("2d")!;

  for (let i = 0; i < getFrameCount(); i++) {
    const { gx, gy } = getFramePosition(i);
    const t = transforms[i];
    if (!t) continue;

    // A. 从 rawImage 中抽取第 i 帧对应的切片大图范围，渲染到 tempSliceCanvas 上
    const srcCol = i % sourceCols;
    const srcRow = Math.floor(i / sourceCols);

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
  const spec = getCurrentGridSpec();
  
  // PS-like cell dividers: visible enough to orient, but lighter than the selected frame.
  ctx.strokeStyle = "rgba(14, 165, 233, 0.24)";
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  
  // 画垂直分割线（每 192px 一条）
  for (let x = 192; x < gridCanvas.width; x += 192) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, gridCanvas.height);
    ctx.stroke();
  }
  
  // 多行规格绘制水平分割线
  for (let y = 208; y < gridCanvas.height; y += 208) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(gridCanvas.width, y);
    ctx.stroke();
  }

  ctx.setLineDash([]);
  
  for (let i = 0; i < spec.frameCount; i++) {
    const { gx, gy } = getFramePosition(i);
    ctx.save();
    ctx.fillStyle = i === selectedFrameIdx ? "rgba(255, 255, 255, 0.18)" : "rgba(255, 255, 255, 0.05)";
    ctx.fillRect(gx + 1, gy + 1, 190, 206);
    ctx.lineWidth = i === selectedFrameIdx ? 2 : 1.25;
    ctx.strokeStyle = i === selectedFrameIdx ? "rgba(93, 127, 116, 0.92)" : "rgba(129, 172, 160, 0.32)";
    if (i === selectedFrameIdx) {
      ctx.shadowColor = "rgba(143, 212, 193, 0.32)";
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.rect(gx + 1.5, gy + 1.5, 189, 205);
    ctx.stroke();
    if (i === selectedFrameIdx) {
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.strokeRect(gx + 5.5, gy + 5.5, 181, 197);
    }
    ctx.restore();
  }

  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "rgba(245, 158, 11, 0.78)";
  ctx.lineWidth = 1;
  ctx.shadowBlur = 0;

  for (let i = 0; i < spec.frameCount; i++) {
    const { gx, gy } = getFramePosition(i);

    ctx.beginPath();
    ctx.moveTo(gx + userGuideX + 0.5, gy);
    ctx.lineTo(gx + userGuideX + 0.5, gy + 208);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(gx, gy + userGuideY + 0.5);
    ctx.lineTo(gx + 192, gy + userGuideY + 0.5);
    ctx.stroke();

    if (i !== selectedFrameIdx) continue;

    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255, 250, 240, 0.98)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.95)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(gx + userGuideX - 5, gy - 7, 10, 7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(gx - 7, gy + userGuideY - 5, 7, 10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.78)";
  }

  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
}

// ── 9.2 每一帧缩放微控制浮层及一键同步逻辑 ──
function createFrameControlBadges() {
  const wrapper = document.getElementById("frame-controls-wrapper");
  if (!wrapper) return;
  wrapper.innerHTML = "";
  
  if (!rawImage) return;

  for (let i = 0; i < getFrameCount(); i++) {
    const { row, gx, gy } = getFramePosition(i);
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

      for (let j = 0; j < getFrameCount(); j++) {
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
  for (let i = 0; i < getFrameCount(); i++) {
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

  const pointer = getCanvasPointer(e);
  if (!pointer) return;
  const { mx, my } = pointer;

  const idx = getFrameIndexAt(mx, my);
  if (idx === null) return;
  selectedFrameIdx = idx;
  drawWorkspaceGrid();

  if (isPickerActive) {
    // 吸色模式单独处理 click，此处直接返回
    return;
  }

  // 1. 优先判定是否拖拽自定义辅助线 (捕获手柄和线条)
  const { gx: selectedGx, gy: selectedGy } = getFramePosition(selectedFrameIdx);
  const rx = mx - selectedGx;
  const ry = my - selectedGy;
  const inGuideScope = rx >= -10 && rx <= 202 && ry >= -10 && ry <= 218;
  const isNearGuideX = inGuideScope && Math.abs(rx - userGuideX) < GUIDE_HIT_TOLERANCE;
  const isNearGuideY = inGuideScope && Math.abs(ry - userGuideY) < GUIDE_HIT_TOLERANCE;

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
    const { gx, gy } = getFramePosition(idx);
    const centerX = gx + 96;
    const centerY = gy + 104;
    const t = transforms[idx];

    const w = rawImage.naturalWidth;
    const h = rawImage.naturalHeight;
    const sourceSpec = getSourceGridSpec();
    let sourceCols = sourceSpec.cols;
    let sourceRows = sourceSpec.rows;
    const singleW = w / sourceCols;
    const singleH = h / sourceRows;

    const rx_local = (mx - centerX - t.x) / t.scale + singleW / 2;
    const ry_local = (my - centerY - t.y) / t.scale + singleH / 2;

    lastEraserX = rx_local;
    lastEraserY = ry_local;
    hasLastEraserPoint = true;
    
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

  const pointer = getCanvasPointer(e);
  if (!pointer) return;
  const { mx, my, scaleX, scaleY } = pointer;

  // 1. 优先处理正在拖拽自定义辅助线状态，极速响应
  if (isDraggingGuideX) {
    const { gx } = getFramePosition(selectedFrameIdx);
    const rx = Math.min(Math.max(Math.round(mx - gx), 0), 192);
    userGuideX = rx;
    drawWorkspaceGrid();
    return;
  }

  if (isDraggingGuideY) {
    const { gy } = getFramePosition(selectedFrameIdx);
    const ry = Math.min(Math.max(Math.round(my - gy), 0), 208);
    userGuideY = ry;
    drawWorkspaceGrid();
    return;
  }

  // 2. 如果鼠标在滑动，并且没有处于按压拖拽中，则根据悬停位置更新 cursor 样式
  if (!isDrawingEraser && !isDraggingFrame) {
    const { gx: selectedGx, gy: selectedGy } = getFramePosition(selectedFrameIdx);
    const rx = mx - selectedGx;
    const ry = my - selectedGy;
    const inGuideScope = rx >= -10 && rx <= 202 && ry >= -10 && ry <= 218;
    const isNearX = inGuideScope && Math.abs(rx - userGuideX) < GUIDE_HIT_TOLERANCE;
    const isNearY = inGuideScope && Math.abs(ry - userGuideY) < GUIDE_HIT_TOLERANCE;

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
    const idx = activeFrameIdx;
    if (getFrameIndexAt(mx, my) !== idx) {
      hasLastEraserPoint = false;
      return;
    }
    const { gx, gy } = getFramePosition(idx);
    const centerX = gx + 96;
    const centerY = gy + 104;
    const t = transforms[idx];

    const w = rawImage.naturalWidth;
    const h = rawImage.naturalHeight;
    const sourceSpec = getSourceGridSpec();
    let sourceCols = sourceSpec.cols;
    let sourceRows = sourceSpec.rows;
    const singleW = w / sourceCols;
    const singleH = h / sourceRows;

    const rx = (mx - centerX - t.x) / t.scale + singleW / 2;
    const ry = (my - centerY - t.y) / t.scale + singleH / 2;

    if (hasLastEraserPoint) {
      eraseTrack(idx, lastEraserX, lastEraserY, rx, ry);
    } else {
      erasePoint(idx, rx, ry);
      hasLastEraserPoint = true;
    }
    lastEraserX = rx;
    lastEraserY = ry;
    processChromaKey(false);
  } else if (isDraggingFrame) {
    // 默认平移图片
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    
    // 折算物理像素与缩放比
    const t = transforms[activeFrameIdx];
    t.x = startTransformX + dx * scaleX;
    t.y = startTransformY + dy * scaleY;
    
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
    hasLastEraserPoint = false;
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

  if (e.ctrlKey) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.05 : 0.95;
    canvasZoomFactor = Math.min(Math.max(canvasZoomFactor * zoomFactor, 0.15), 6.0);
    resizeWorkspace();
    return;
  }

  e.preventDefault();

  const pointer = getCanvasPointer(e);
  if (!pointer) return;
  const { mx, my } = pointer;

  const idx = getFrameIndexAt(mx, my);
  if (idx === null) return;
  selectedFrameIdx = idx;
  drawWorkspaceGrid();

  const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
  const t = transforms[idx];
  const newScale = Math.min(Math.max(t.scale * zoomFactor, 0.05), 20.0);
  
  t.scale = newScale;
  
  // 閲嶆柊娓叉煋鍚堟垚
  processChromaKey(false);
}, { passive: false });


// ── 11. 实时预览播放逻辑 ──
let animationTimer: number | null = null;
let currentFrameIndex = 0;

function getPreviewFps(): number {
  const rawFps = Number(fpsSlider?.value || 8);
  return Math.min(Math.max(rawFps, 1), 30);
}

function updateFpsLabel(): void {
  if (fpsVal) fpsVal.textContent = `${getPreviewFps()} FPS`;
}

function startAnimationLoop() {
  if (animationTimer !== null) {
    window.clearInterval(animationTimer);
    animationTimer = null;
  }

  // FPS slider controls the preview playback speed.
  const interval = 1000 / getPreviewFps();

  animationTimer = window.setInterval(() => {
    playNextFrame();
  }, interval);
}

fpsSlider?.addEventListener("input", () => {
  updateFpsLabel();
  if (rawImage) startAnimationLoop();
});
updateFpsLabel();

function playNextFrame() {
  if (!rawImage) return;

  previewCanvas.width = 192;
  previewCanvas.height = 208;

  const pCtx = previewCanvas.getContext("2d");
  if (!pCtx) return;
  pCtx.clearRect(0, 0, 192, 208);

  // 轮播物理帧索引
  currentFrameIndex = (currentFrameIndex + 1) % getFrameCount();

  const { gx, gy } = getFramePosition(currentFrameIndex);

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
  outCanvas.width = 192 * getFrameCount();
  outCanvas.height = 208;

  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return null;
  outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
  outCtx.imageSmoothingEnabled = false;

  for (let i = 0; i < getFrameCount(); i++) {
    const { gx, gy } = getFramePosition(i);

    outCtx.drawImage(
      mainCanvas,
      gx, gy, 192, 208,
      i * 192, 0, 192, 208
    );
  }

  return outCanvas;
}

function buildWorkspaceSnapshotCanvas(): HTMLCanvasElement | null {
  if (!rawImage) return null;
  const spec = getCurrentGridSpec();
  const canvas = document.createElement("canvas");
  canvas.width = spec.cols * 192;
  canvas.height = spec.rows * 208;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mainCanvas, 0, 0);
  return canvas;
}

function buildFrameCanvases(): HTMLCanvasElement[] | null {
  if (!rawImage) return null;

  const frames: HTMLCanvasElement[] = [];
  for (let i = 0; i < getFrameCount(); i++) {
    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = 192;
    frameCanvas.height = 208;

    const frameCtx = frameCanvas.getContext("2d");
    if (!frameCtx) return null;
    frameCtx.clearRect(0, 0, 192, 208);
    frameCtx.imageSmoothingEnabled = false;

    const { gx, gy } = getFramePosition(i);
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

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("图像导出失败。"));
    }, type, quality);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",", 2)[1] || "");
    reader.onerror = () => reject(reader.error || new Error("读取图像失败。"));
    reader.readAsDataURL(blob);
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error("Failed to read image."));
    reader.readAsDataURL(file);
  });
}

function asActionType(value: string): ActionType {
  return value === "music" || value === "merit" ? value : "focus";
}

function isActionType(value: string): value is ActionType {
  return (ACTION_TYPES as readonly string[]).includes(value);
}

function frameCountForAction(actionType: ActionType): 4 | 8 {
  return actionType === "music" ? 8 : 4;
}

function candidateSpecsForAction(actionType: ActionType): GridSpecKey[] {
  return actionType === "music" ? ["8-2x4", "8-1x8"] : ["4-1x4", "4-2x2"];
}

function actionLabel(actionType: ActionType): string {
  return ACTION_LABELS[actionType];
}

function actionTypeFromFilePart(value: string): ActionType | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === "focus" || normalized === "专注" || normalized === "专注模式") return "focus";
  if (normalized === "music" || normalized === "寰嬪姩" || normalized === "闊充箰寰嬪姩") return "music";
  if (normalized === "merit" || normalized === "功德" || normalized === "功德模式") return "merit";
  return null;
}

function detectGridSpecFromImage(image: HTMLImageElement): GridSpecKey {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const aspect = width / Math.max(1, height);
  const candidates: GridSpecKey[] = ["4-1x4", "4-2x2", "8-1x8", "8-2x4"];
  return candidates
    .map((specKey) => {
      const spec = GRID_SPECS[specKey];
      const expected = (spec.cols * 192) / (spec.rows * 208);
      return { specKey, score: Math.abs(aspect - expected) };
    })
    .sort((a, b) => a.score - b.score)[0].specKey;
}

function loadImageFileForPublish(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("无法读取图片：" + file.name));
    };
    image.src = url;
  });
}

function getImageAlphaBounds(imageData: ImageData): Bounds | null {
  let minX = imageData.width;
  let minY = imageData.height;
  let maxX = -1;
  let maxY = -1;
  const data = imageData.data;
  for (let y = 0; y < imageData.height; y++) {
    for (let x = 0; x < imageData.width; x++) {
      const alpha = data[(y * imageData.width + x) * 4 + 3];
      if (alpha < 12) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return maxX >= minX ? { left: minX, top: minY, right: maxX, bottom: maxY } : null;
}

function estimateBorderColors(imageData: ImageData): [number, number, number][] {
  const counts = new Map<string, { r: number; g: number; b: number; count: number }>();
  const add = (x: number, y: number) => {
    const idx = (y * imageData.width + x) * 4;
    const alpha = imageData.data[idx + 3];
    if (alpha < 16) return;
    const r = imageData.data[idx];
    const g = imageData.data[idx + 1];
    const b = imageData.data[idx + 2];
    const key = `${Math.round(r / 12)},${Math.round(g / 12)},${Math.round(b / 12)}`;
    const cur = counts.get(key);
    if (cur) {
      cur.r += r;
      cur.g += g;
      cur.b += b;
      cur.count += 1;
    } else {
      counts.set(key, { r, g, b, count: 1 });
    }
  };

  for (let x = 0; x < imageData.width; x++) {
    add(x, 0);
    add(x, imageData.height - 1);
  }
  for (let y = 1; y < imageData.height - 1; y++) {
    add(0, y);
    add(imageData.width - 1, y);
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((c) => [Math.round(c.r / c.count), Math.round(c.g / c.count), Math.round(c.b / c.count)]);
}

function matchesBackgroundColor(imageData: ImageData, offset: number, colors: [number, number, number][]): boolean {
  const data = imageData.data;
  if (data[offset + 3] < 16) return true;
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  return colors.some(([br, bg, bb]) => Math.hypot(r - br, g - bg, b - bb) <= 72);
}

function removeChromaPixels(
  canvas: HTMLCanvasElement,
  colors: [number, number, number][],
  tolerance: number,
  feather: number,
): void {
  if (colors.length === 0) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const featherWidth = Math.max(0, feather);

  for (let offset = 0; offset < data.length; offset += 4) {
    const alpha = data[offset + 3];
    if (alpha === 0) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const diff = Math.min(...colors.map(([br, bg, bb]) => Math.hypot(r - br, g - bg, b - bb)));
    if (diff < tolerance) {
      data[offset + 3] = 0;
    } else if (featherWidth > 0 && diff < tolerance + featherWidth) {
      const ratio = (diff - tolerance) / featherWidth;
      data[offset + 3] = Math.min(alpha, Math.round(alpha * ratio));
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function removeConnectedBackground(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const colors = estimateBorderColors(imageData);
  if (colors.length === 0) return;

  const visited = new Uint8Array(canvas.width * canvas.height);
  const queue = new Int32Array(canvas.width * canvas.height);
  let head = 0;
  let tail = 0;
  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const idx = y * canvas.width + x;
    if (visited[idx]) return;
    if (!matchesBackgroundColor(imageData, idx * 4, colors)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < canvas.width; x++) {
    enqueue(x, 0);
    enqueue(x, canvas.height - 1);
  }
  for (let y = 1; y < canvas.height - 1; y++) {
    enqueue(0, y);
    enqueue(canvas.width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % canvas.width;
    const y = Math.floor(idx / canvas.width);
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  const data = imageData.data;
  for (let idx = 0; idx < visited.length; idx++) {
    const offset = idx * 4;
    if (visited[idx]) {
      data[offset + 3] = 0;
      continue;
    }

    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    if (g > r * 1.25 && g > b * 1.25) {
      data[offset + 1] = Math.round(g * 0.82);
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

function lowerBodyCenterX(imageData: ImageData, bounds: Bounds): number {
  const startY = Math.max(bounds.top, Math.round(bounds.top + (bounds.bottom - bounds.top + 1) * 0.55));
  let totalAlpha = 0;
  let weightedX = 0;
  for (let y = startY; y <= bounds.bottom; y++) {
    for (let x = bounds.left; x <= bounds.right; x++) {
      const alpha = imageData.data[(y * imageData.width + x) * 4 + 3];
      if (alpha < 24) continue;
      totalAlpha += alpha;
      weightedX += x * alpha;
    }
  }
  if (totalAlpha === 0) return (bounds.left + bounds.right + 1) / 2;
  return weightedX / totalAlpha;
}

function extractFrameForSpec(image: HTMLImageElement, specKey: GridSpecKey, idx: number): FrameExtraction {
  const spec = GRID_SPECS[specKey];
  const imageWidth = image.naturalWidth || image.width;
  const imageHeight = image.naturalHeight || image.height;
  const singleW = imageWidth / spec.cols;
  const singleH = imageHeight / spec.rows;
  const srcCol = idx % spec.cols;
  const srcRow = Math.floor(idx / spec.cols);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(singleW));
  canvas.height = Math.max(1, Math.round(singleH));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { canvas, bbox: null, lowerCenterX: canvas.width / 2 };
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    image,
    srcCol * singleW, srcRow * singleH, singleW, singleH,
    0, 0, canvas.width, canvas.height
  );
  const backgroundColors = estimateBorderColors(ctx.getImageData(0, 0, canvas.width, canvas.height));
  removeConnectedBackground(canvas);
  removeChromaPixels(canvas, backgroundColors, 170, 2);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const bbox = getImageAlphaBounds(imageData);
  return {
    canvas,
    bbox,
    lowerCenterX: bbox ? lowerBodyCenterX(imageData, bbox) : canvas.width / 2,
  };
}

function scoreCandidateSpec(image: HTMLImageElement, specKey: GridSpecKey, frames: FrameExtraction[]): number {
  const spec = GRID_SPECS[specKey];
  const validFrames = frames.filter((frame) => frame.bbox);
  const imageAspect = (image.naturalWidth || image.width) / Math.max(1, image.naturalHeight || image.height);
  const expectedAspect = (spec.cols * 192) / (spec.rows * 208);
  const heights = validFrames.map((frame) => frame.bbox!.bottom - frame.bbox!.top + 1);
  const bottoms = validFrames.map((frame) => frame.bbox!.bottom);
  const avgHeight = heights.reduce((sum, h) => sum + h, 0) / Math.max(1, heights.length);
  const heightVariance = heights.reduce((sum, h) => sum + Math.abs(h - avgHeight), 0) / Math.max(1, heights.length);
  const avgBottom = bottoms.reduce((sum, y) => sum + y, 0) / Math.max(1, bottoms.length);
  const bottomVariance = bottoms.reduce((sum, y) => sum + Math.abs(y - avgBottom), 0) / Math.max(1, bottoms.length);
  return validFrames.length * 1000 - Math.abs(imageAspect - expectedAspect) * 120 - heightVariance * 2 - bottomVariance * 1.5;
}

function buildProcessedActionCanvas(frames: FrameExtraction[], specKey: GridSpecKey): HTMLCanvasElement {
  const spec = GRID_SPECS[specKey];
  const valid = frames.filter((frame) => frame.bbox) as Array<FrameExtraction & { bbox: Bounds }>;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = spec.frameCount * 192;
  outCanvas.height = 208;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx || valid.length === 0) return outCanvas;

  const maxWidth = Math.max(...valid.map((frame) => frame.bbox.right - frame.bbox.left + 1));
  const maxHeight = Math.max(...valid.map((frame) => frame.bbox.bottom - frame.bbox.top + 1));
  const scale = Math.min((192 - 8) / maxWidth, (208 - 8) / maxHeight);

  outCtx.imageSmoothingEnabled = false;
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    if (!frame.bbox) continue;
    const bbox = frame.bbox;
    const sourceWidth = bbox.right - bbox.left + 1;
    const sourceHeight = bbox.bottom - bbox.top + 1;
    const drawWidth = Math.max(1, Math.round(sourceWidth * scale));
    const drawHeight = Math.max(1, Math.round(sourceHeight * scale));
    const lowerCenterInCrop = frame.lowerCenterX - bbox.left;
    let dx = Math.round(i * 192 + 96 - lowerCenterInCrop * scale);
    let dy = Math.round(204 - drawHeight);
    dx = Math.min(i * 192 + 192 - 4 - drawWidth, Math.max(i * 192 + 4, dx));
    dy = Math.min(208 - 4 - drawHeight, Math.max(4, dy));
    outCtx.drawImage(
      frame.canvas,
      bbox.left, bbox.top, sourceWidth, sourceHeight,
      dx, dy, drawWidth, drawHeight
    );
  }

  alignProcessedCanvasFrames(outCanvas, spec.frameCount);
  return outCanvas;
}

function frameFeatureList(imageData: ImageData): Array<{ x: number; y: number; r: number; g: number; b: number }> {
  const list: Array<{ x: number; y: number; r: number; g: number; b: number }> = [];
  for (let y = 0; y < imageData.height; y += 3) {
    for (let x = 0; x < imageData.width; x += 3) {
      const offset = (y * imageData.width + x) * 4;
      if (imageData.data[offset + 3] < 64) continue;
      list.push({ x, y, r: imageData.data[offset], g: imageData.data[offset + 1], b: imageData.data[offset + 2] });
    }
  }
  return list.slice(0, 2400);
}

function calculateSmallFeatureOffset(
  templateFeatures: Array<{ x: number; y: number; r: number; g: number; b: number }>,
  targetData: ImageData,
): { dx: number; dy: number } {
  const bounds = getImageAlphaBounds(targetData);
  if (!bounds || templateFeatures.length === 0) return { dx: 0, dy: 0 };
  let best = { dx: 0, dy: 0, score: -Infinity };
  for (let dy = -8; dy <= 8; dy++) {
    if (bounds.top + dy < 0 || bounds.bottom + dy >= 208) continue;
    for (let dx = -8; dx <= 8; dx++) {
      if (bounds.left + dx < 0 || bounds.right + dx >= 192) continue;
      let score = -(Math.abs(dx) + Math.abs(dy)) * 0.25;
      for (const feat of templateFeatures) {
        const tx = feat.x - dx;
        const ty = feat.y - dy;
        if (tx < 0 || ty < 0 || tx >= 192 || ty >= 208) {
          score -= 3;
          continue;
        }
        const offset = (ty * 192 + tx) * 4;
        if (targetData.data[offset + 3] < 64) {
          score -= 3;
          continue;
        }
        const diff = Math.abs(feat.r - targetData.data[offset]) +
          Math.abs(feat.g - targetData.data[offset + 1]) +
          Math.abs(feat.b - targetData.data[offset + 2]);
        score += diff <= 48 ? 6 : diff <= 96 ? 2 : -1;
      }
      if (score > best.score) best = { dx, dy, score };
    }
  }
  return { dx: best.dx, dy: best.dy };
}

function alignProcessedCanvasFrames(canvas: HTMLCanvasElement, framesCount: number): void {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || framesCount < 2) return;
  const templateData = ctx.getImageData(0, 0, 192, 208);
  const templateFeatures = frameFeatureList(templateData);
  if (templateFeatures.length === 0) return;

  for (let i = 1; i < framesCount; i++) {
    const frameData = ctx.getImageData(i * 192, 0, 192, 208);
    const offset = calculateSmallFeatureOffset(templateFeatures, frameData);
    if (offset.dx === 0 && offset.dy === 0) continue;
    const temp = document.createElement("canvas");
    temp.width = 192;
    temp.height = 208;
    temp.getContext("2d")?.putImageData(frameData, 0, 0);
    ctx.clearRect(i * 192, 0, 192, 208);
    ctx.drawImage(temp, i * 192 + offset.dx, offset.dy);
  }
}

function processActionImageAutomatically(image: HTMLImageElement, actionType: ActionType): ProcessedActionImage {
  let best: (ProcessedActionImage & { score: number }) | null = null;
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = image.naturalWidth || image.width;
  sourceCanvas.height = image.naturalHeight || image.height;
  const sourceCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });
  sourceCtx?.drawImage(image, 0, 0);
  const detectedColors = sourceCtx
    ? estimateBorderColors(sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height))
    : [];
  const chromaColor = detectedColors[0] || null;
  for (const specKey of candidateSpecsForAction(actionType)) {
    const frames = Array.from({ length: GRID_SPECS[specKey].frameCount }, (_, idx) => extractFrameForSpec(image, specKey, idx));
    const score = scoreCandidateSpec(image, specKey, frames);
    const validCount = frames.filter((frame) => frame.bbox).length;
    const canvas = buildProcessedActionCanvas(frames, specKey);
    const warning = validCount < GRID_SPECS[specKey].frameCount ? "仅识别到 " + validCount + "/" + GRID_SPECS[specKey].frameCount + " 个有效帧" : "";
    const candidate = {
      canvas,
      framesCount: GRID_SPECS[specKey].frameCount,
      specKey,
      chromaColor,
      chromaTolerance: 170,
      chromaFeather: 2,
      warning,
      score,
    };
    if (!best || candidate.score > best.score) best = candidate;
  }
  if (!best) throw new Error("无法处理动作图。");
  return best;
}

function parsePublishFileName(fileName: string): { petId: string; actionType: ActionType; title: string; warning: string } {
  const baseName = fileName.replace(/\.[^.]+$/, "");
  const handoffParts = baseName.split("&&").map((part) => part.trim()).filter(Boolean);
  if (handoffParts.length >= 3) {
    const [petId, name, modeName] = handoffParts;
    const actionType = actionTypeFromFilePart(modeName);
    if (petId && name && actionType) {
      return {
        petId: normalizePublishPetId(petId),
        actionType,
        title: `${name} - ${modeName}`,
        warning: "",
      };
    }
    return {
      petId: normalizePublishPetId(petId),
      actionType: actionType || asActionType(publishActionTypeSelect.value),
      title: name && modeName ? `${name} - ${modeName}` : publishTitleInput.value.trim() || baseName,
      warning: "文件名未匹配 petId&&名称&&模式名称，请补全目标桌宠或动作模式。",
    };
  }
  const parts = baseName.split(/[_\-\s]+/).filter(Boolean);
  const actionIndex = parts.findIndex((part) => !!actionTypeFromFilePart(part));
  const fallbackAction = asActionType(publishActionTypeSelect.value);
  const actionType = actionIndex >= 0 ? actionTypeFromFilePart(parts[actionIndex])! : fallbackAction;
  const petId = normalizePublishPetId(actionIndex > 0 ? parts.slice(0, actionIndex).join("_") : publishPetIdInput.value);
  const titleParts = actionIndex >= 0 ? parts.slice(actionIndex + 1) : parts;
  const title = publishTitleInput.value.trim() || titleParts.join(" ") || baseName;
  const warning = actionIndex >= 0 && petId ? "" : "文件名未完整匹配 petId_actionType_title，请补全目标桌宠或动作模式。";
  return { petId, actionType, title, warning };
}

function normalizePublishPetId(value: string): string {
  return value.trim().toLowerCase();
}

function validatePublishItem(item: PublishItem): string {
  if (!item.petId.trim()) return "请填写目标桌宠 ID。";
  if (!["focus", "music", "merit"].includes(item.actionType)) return "请选择动作模式。";
  if (!item.title.trim()) return "请填写动作标题。";
  if (!item.author.trim()) return "请填写作者。";
  if (![4, 8].includes(item.framesCount)) return "帧数必须为 4 或 8。";
  if (!item.imageBufferBase64) return item.error || "动作图尚未处理完成。";
  return item.status === "error" ? item.error : "";
}

function setPublishStatus(message = "", isError = false): void {
  if (!publishStatusText) return;
  publishStatusText.textContent = message;
  publishStatusText.style.color = isError ? "var(--error)" : "var(--text-secondary)";
}

function clearCurrentActionFields(): void {
  activePublishItemId = "";
  if (!publishPetIdInput || !publishActionTypeSelect || !publishTitleInput || !publishDescriptionInput) {
    return;
  }
  publishPetIdInput.value = "";
  publishActionTypeSelect.value = currentMode;
  publishTitleInput.value = "";
  publishDescriptionInput.value = "";
  setPublishStatus("");
  renderPublishItems();
}

function previewDataUrlFromSheet(canvas: HTMLCanvasElement): string {
  const preview = document.createElement("canvas");
  preview.width = 192;
  preview.height = 208;
  preview.getContext("2d")?.drawImage(canvas, 0, 0, 192, 208, 0, 0, 192, 208);
  return preview.toDataURL("image/png");
}

function specForPublishItem(item: PublishItem, image?: HTMLImageElement): GridSpecKey {
  if (image) return detectGridSpecFromImage(image);
  return item.specKey || (item.framesCount === 8 ? "8-2x4" : "4-1x4");
}

function setChromaControls(color: [number, number, number] | null, tolerance: number, feather: number): void {
  targetColor = color;
  toleranceSlider.value = String(tolerance);
  toleranceVal.textContent = String(tolerance);
  featherSlider.value = String(feather);
  featherVal.textContent = String(feather);
  if (color) {
    colorPreviewBlock.style.backgroundColor = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    colorRgbText.textContent = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  } else {
    colorPreviewBlock.style.backgroundColor = "transparent";
    colorRgbText.textContent = "未选择";
  }
}

async function loadPublishItemToWorkspace(item: PublishItem): Promise<void> {
  const workspaceDataUrl = item.workspaceDataUrl || item.sheetDataUrl;
  if (!workspaceDataUrl) return;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const next = new Image();
    next.onload = () => resolve(next);
    next.onerror = () => reject(new Error("无法载入队列动作图。"));
    next.src = workspaceDataUrl;
  });

  suppressPublishSync = true;
  try {
    activePublishItemId = item.id;
    setGridSpecSilently(item.workspaceSpecKey || specForPublishItem(item, img));
    rawImage = img;
    initWorkspace();
    setChromaControls(item.chromaColor, item.chromaTolerance, item.chromaFeather);
    transforms = Array.from({ length: item.framesCount }, () => ({ x: 0, y: 0, scale: 1 }));
    createFrameControlBadges();
    drawWorkspace();
    currentFrameIndex = 0;
    playNextFrame();
    publishPetIdInput.value = normalizePublishPetId(item.petId);
    publishActionTypeSelect.value = item.actionType;
    publishTitleInput.value = item.title;
    publishAuthorInput.value = item.author;
    publishDescriptionInput.value = item.promptUsed;
    setPublishStatus("正在编辑：" + (item.title || item.fileName));
  } finally {
    suppressPublishSync = false;
  }
  renderPublishItems();
}

async function syncActivePublishItemFromWorkspace(): Promise<void> {
  if (suppressPublishSync || !activePublishItemId || !rawImage) return;
  const item = publishItems.find((entry) => entry.id === activePublishItemId);
  if (!item) return;
  const canvas = buildRearrangedCanvas();
  if (!canvas) return;

  const webpBlob = await canvasToBlob(canvas, "image/webp", 0.96);
  item.framesCount = getFrameCount() as 4 | 8;
  item.petId = normalizePublishPetId(publishPetIdInput.value) || item.petId;
  item.actionType = asActionType(publishActionTypeSelect.value);
  item.frameDuration = ACTION_FRAME_DURATIONS[item.actionType];
  item.title = publishTitleInput.value.trim() || item.title;
  item.author = publishAuthorInput.value.trim() || item.author;
  item.promptUsed = publishDescriptionInput.value.trim();
  item.imageBufferBase64 = await blobToBase64(webpBlob);
  item.previewUrl = previewDataUrlFromSheet(canvas);
  item.sheetDataUrl = canvas.toDataURL("image/png");
  item.specKey = currentSpec;
  item.workspaceDataUrl = buildWorkspaceSnapshotCanvas()?.toDataURL("image/png") || item.workspaceDataUrl;
  item.workspaceSpecKey = currentSpec;
  item.chromaColor = targetColor ? [...targetColor] as [number, number, number] : null;
  item.chromaTolerance = Number(toleranceSlider.value);
  item.chromaFeather = Number(featherSlider.value);
  item.status = "ready";
  renderPublishItems();
}

function updatePublishButtons(): void {
  if (!publishCountBadge || !addCurrentActionBtn || !publishActionsBtn || !syncToLingoPetBtn) return;
  publishCountBadge.textContent = String(publishItems.length);
  publishActionsBtn.disabled = publishItems.length === 0 || publishItems.every((item) => !!validatePublishItem(item));
  syncToLingoPetBtn.disabled = publishActionsBtn.disabled;
  addCurrentActionBtn.disabled = !rawImage ||
    !publishPetIdInput.value.trim() ||
    !isActionType(publishActionTypeSelect.value) ||
    !publishTitleInput.value.trim();
}

function renderPublishItems(): void {
  if (!publishItemsList) return;
  const previousScrollTop = publishItemsList.scrollTop;
  publishItemsList.replaceChildren();
  for (const item of publishItems) {
    const error = validatePublishItem(item);
    const row = document.createElement("div");
    row.className = `publish-item${error ? " invalid" : ""}${item.id === activePublishItemId ? " active" : ""}`;
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    row.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, select, button")) return;
      void loadPublishItemToWorkspace(item).catch((err) => {
        console.error(err);
        setPublishStatus("载入队列动作失败：" + (err instanceof Error ? err.message : String(err)), true);
      });
    });
    row.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      void loadPublishItemToWorkspace(item).catch((err) => {
        console.error(err);
        setPublishStatus("载入队列动作失败：" + (err instanceof Error ? err.message : String(err)), true);
      });
    });

    const thumb = document.createElement("img");
    thumb.className = "publish-item-thumb";
    thumb.src = item.previewUrl;
    thumb.alt = `${item.title || item.fileName} 预览`;

    const meta = document.createElement("div");
    meta.className = "publish-item-meta";

    const refreshRowState = () => {
      const nextError = validatePublishItem(item);
      row.classList.toggle("invalid", Boolean(nextError));
      const status = row.querySelector<HTMLDivElement>(".publish-item-status");
      if (status) status.textContent = nextError || (item.fileName + " · " + item.framesCount + " 帧 · " + item.specKey);
      updatePublishButtons();
    };

    const petInput = document.createElement("input");
    petInput.value = normalizePublishPetId(item.petId);
    petInput.placeholder = "petId";
    petInput.addEventListener("input", () => {
      item.petId = normalizePublishPetId(petInput.value);
      petInput.value = item.petId;
      if (item.id === activePublishItemId) publishPetIdInput.value = item.petId;
      refreshRowState();
    });

    const actionSelect = document.createElement("select");
    for (const actionType of ["focus", "music", "merit"] as ActionType[]) {
      const option = document.createElement("option");
      option.value = actionType;
      option.textContent = actionLabel(actionType);
      option.selected = item.actionType === actionType;
      actionSelect.append(option);
    }
    actionSelect.addEventListener("change", () => {
      const nextAction = asActionType(actionSelect.value);
      if (item.actionType === nextAction) return;
      const previousFrameCount = item.framesCount;
      item.actionType = nextAction;
      item.framesCount = frameCountForAction(nextAction);
      item.frameDuration = ACTION_FRAME_DURATIONS[nextAction];
      if (item.file) void reprocessPublishItem(item);
      else if (previousFrameCount !== item.framesCount) {
        item.status = "error";
        item.imageBufferBase64 = "";
        item.error = "当前工作台动作的帧数与新模式不匹配，请重新加入当前工作台。";
        renderPublishItems();
      } else {
        renderPublishItems();
      }
    });

    const titleInput = document.createElement("input");
    titleInput.className = "publish-item-title";
    titleInput.value = item.title;
    titleInput.placeholder = "动作标题";
    titleInput.addEventListener("input", () => {
      item.title = titleInput.value.trim();
      if (item.id === activePublishItemId) publishTitleInput.value = item.title;
      refreshRowState();
    });

    const status = document.createElement("div");
    status.className = "publish-item-status";
    status.textContent = error || (item.fileName + " · " + item.framesCount + " 帧 · " + item.specKey);

    meta.append(petInput, actionSelect, titleInput, status);

    const remove = document.createElement("button");
    remove.className = "publish-item-remove";
    remove.type = "button";
    remove.title = "移除";
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      const index = publishItems.findIndex((entry) => entry.id === item.id);
      if (index >= 0) publishItems.splice(index, 1);
      if (activePublishItemId === item.id) activePublishItemId = publishItems[0]?.id || "";
      renderPublishItems();
    });

    row.append(thumb, meta, remove);
    publishItemsList.append(row);
  }
  publishItemsList.scrollTop = previousScrollTop;
  updatePublishButtons();
}

async function createPublishItemFromCanvas(
  canvas: HTMLCanvasElement,
  meta: {
    file?: File;
    fileName: string;
    petId: string;
    actionType: ActionType;
    title: string;
    warning?: string;
    specKey: GridSpecKey;
    workspaceDataUrl?: string;
    workspaceSpecKey?: GridSpecKey;
    chromaColor?: [number, number, number] | null;
    chromaTolerance?: number;
    chromaFeather?: number;
  },
): Promise<PublishItem> {
  const webpBlob = await canvasToBlob(canvas, "image/webp", 0.96);
  return {
    id: `publish-${Date.now()}-${publishSeq++}`,
    file: meta.file,
    fileName: meta.fileName,
    petId: normalizePublishPetId(meta.petId),
    actionType: meta.actionType,
    title: meta.title,
    author: publishAuthorInput.value.trim() || "anonymous",
    promptUsed: publishDescriptionInput.value.trim(),
    framesCount: frameCountForAction(meta.actionType),
    frameDuration: ACTION_FRAME_DURATIONS[meta.actionType],
    imageBufferBase64: await blobToBase64(webpBlob),
    previewUrl: previewDataUrlFromSheet(canvas),
    sheetDataUrl: canvas.toDataURL("image/png"),
    workspaceDataUrl: meta.workspaceDataUrl || canvas.toDataURL("image/png"),
    workspaceSpecKey: meta.workspaceSpecKey || meta.specKey,
    chromaColor: meta.chromaColor ?? (targetColor ? [...targetColor] as [number, number, number] : null),
    chromaTolerance: meta.chromaTolerance ?? Number(toleranceSlider.value),
    chromaFeather: meta.chromaFeather ?? Number(featherSlider.value),
    status: "ready",
    error: meta.warning || "",
    specKey: meta.specKey,
  };
}

async function reprocessPublishItem(item: PublishItem): Promise<void> {
  if (!item.file) return;
  item.status = "processing";
  item.error = "";
  renderPublishItems();
  try {
    const image = await loadImageFileForPublish(item.file);
    const processed = processActionImageAutomatically(image, item.actionType);
    const webpBlob = await canvasToBlob(processed.canvas, "image/webp", 0.96);
    item.framesCount = processed.framesCount;
    item.frameDuration = ACTION_FRAME_DURATIONS[item.actionType];
    item.imageBufferBase64 = await blobToBase64(webpBlob);
    item.previewUrl = previewDataUrlFromSheet(processed.canvas);
    item.sheetDataUrl = processed.canvas.toDataURL("image/png");
    item.specKey = processed.specKey;
    item.workspaceDataUrl = item.sheetDataUrl;
    item.workspaceSpecKey = processed.specKey;
    item.chromaColor = processed.chromaColor;
    item.chromaTolerance = processed.chromaTolerance;
    item.chromaFeather = processed.chromaFeather;
    item.status = "ready";
    item.error = processed.warning;
    if (item.id === activePublishItemId) {
      await loadPublishItemToWorkspace(item);
    }
  } catch (err) {
    item.status = "error";
    item.error = err instanceof Error ? err.message : String(err);
  }
  renderPublishItems();
}

async function addCurrentWorkspaceToPublishQueue(): Promise<void> {
  if (!isActionType(publishActionTypeSelect.value)) {
    setPublishStatus("请先选择动作模式。", true);
    return;
  }
  const actionType = publishActionTypeSelect.value;
  let canvas: HTMLCanvasElement | null = null;
  let specKey = currentSpec;
  if (getFrameCount() === frameCountForAction(actionType)) {
    canvas = buildRearrangedCanvas();
  } else if (rawImage) {
    const processed = processActionImageAutomatically(rawImage, actionType);
    canvas = processed.canvas;
    specKey = processed.specKey;
  }
  if (!canvas) {
    alert("请先上传或生成动作图。");
    return;
  }
  const workspaceSnapshot = buildWorkspaceSnapshotCanvas();
  const petId = normalizePublishPetId(publishPetIdInput.value);
  publishPetIdInput.value = petId;
  const title = publishTitleInput.value.trim();
  const item = await createPublishItemFromCanvas(canvas, {
    fileName: "当前工作台",
    petId,
    actionType,
    title,
    specKey,
    workspaceDataUrl: workspaceSnapshot?.toDataURL("image/png"),
    workspaceSpecKey: currentSpec,
    chromaColor: targetColor ? [...targetColor] as [number, number, number] : null,
    chromaTolerance: Number(toleranceSlider.value),
    chromaFeather: Number(featherSlider.value),
    warning: petId && title ? "" : "请填写目标桌宠 ID 和动作标题",
  });
  publishItems.unshift(item);
  activePublishItemId = item.id;
  renderPublishItems();
  setPublishStatus("已添加到动作发布列表");
}

async function addBatchFilesToPublishQueue(files: File[]): Promise<void> {
  if (files.length === 0) return;
  batchImportActionsBtn.disabled = true;
  setPublishStatus("正在自动处理 " + files.length + " 张动作图...");
  try {
    for (const file of files) {
      const parsed = parsePublishFileName(file.name);
      setPublishStatus("正在处理 " + file.name + "...");
      try {
        const image = await loadImageFileForPublish(file);
        const processed = processActionImageAutomatically(image, parsed.actionType);
        const workspaceDataUrl = await fileToDataUrl(file);
        const item = await createPublishItemFromCanvas(processed.canvas, {
          file,
          fileName: file.name,
          petId: parsed.petId,
          actionType: parsed.actionType,
          title: parsed.title,
          warning: parsed.warning || processed.warning,
          specKey: processed.specKey,
          workspaceDataUrl,
          workspaceSpecKey: processed.specKey,
          chromaColor: processed.chromaColor,
          chromaTolerance: processed.chromaTolerance,
          chromaFeather: processed.chromaFeather,
        });
        publishItems.push(item);
        if (!activePublishItemId) {
          await loadPublishItemToWorkspace(item);
        }
      } catch (err) {
        const blank = document.createElement("canvas");
        blank.width = frameCountForAction(parsed.actionType) * 192;
        blank.height = 208;
        const item = await createPublishItemFromCanvas(blank, {
          file,
          fileName: file.name,
          petId: parsed.petId,
          actionType: parsed.actionType,
          title: parsed.title,
          warning: err instanceof Error ? err.message : String(err),
          specKey: candidateSpecsForAction(parsed.actionType)[0],
        });
        item.imageBufferBase64 = "";
        publishItems.push(item);
      }
      renderPublishItems();
    }
    setPublishStatus("已处理 " + files.length + " 张动作图，请确认队列后发布。");
  } finally {
    batchImportActionsBtn.disabled = false;
    batchActionFilesInput.value = "";
  }
}

async function publishQueuedActions(items = publishItems, publishToWorkshop = false): Promise<void> {
  await syncActivePublishItemFromWorkspace();
  const invalid = items.filter((item) => !!validatePublishItem(item));
  if (invalid.length > 0) {
    const proceed = window.confirm("There are " + invalid.length + " incomplete action items. Skip them and continue?");
    if (!proceed) return;
  }
  const validItems = items.filter((item) => !validatePublishItem(item));
  if (validItems.length === 0) {
    alert("No valid actions to import.");
    return;
  }

  publishActionsBtn.disabled = true;
  syncToLingoPetBtn.disabled = true;
  const activeButton = publishToWorkshop ? syncToLingoPetBtn : publishActionsBtn;
  activeButton.querySelector("span")!.textContent = publishToWorkshop ? "Publishing..." : "Importing...";
    setPublishStatus(publishToWorkshop
      ? "Publishing " + validItems.length + " actions and importing to LingoPet..."
      : "Importing " + validItems.length + " actions to LingoPet...");

  try {
    const response = await fetch(WORKSHOP_SHARE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        createImportManifest: true,
        publishToWorkshop,
        items: validItems.map((item) => ({
          petId: normalizePublishPetId(item.petId),
          actionType: item.actionType,
          title: item.title,
          author: item.author,
          promptUsed: item.promptUsed,
          framesCount: item.framesCount,
          frameDuration: item.frameDuration,
          imageBufferBase64: item.imageBufferBase64,
        })),
      }),
    });
    const result = await response.json() as ShareResponse;
    if (!response.ok || !result.success) {
      throw new Error(result.error || ("HTTP " + response.status));
    }
    if (publishToWorkshop) {
      for (const item of validItems) item.status = "published";
    }
    renderPublishItems();
    setPublishStatus(publishToWorkshop
      ? "Published " + validItems.length + " actions. Opening LingoPet..."
      : "Opening LingoPet to import " + validItems.length + " actions...");
    if (result.openAppUrl) {
      window.location.href = result.openAppUrl;
    } else {
      throw new Error("Missing LingoPet import link.");
    }
  } catch (err) {
    console.error(publishToWorkshop ? "Publish and import failed" : "Import to LingoPet failed", err);
    setPublishStatus((publishToWorkshop ? "Publish and import" : "Import to LingoPet") + " failed: " + (err instanceof Error ? err.message : String(err)), true);
  } finally {
    publishActionsBtn.querySelector("span")!.textContent = "Import to LingoPet";
    syncToLingoPetBtn.querySelector("span")!.textContent = "Import and publish";
    updatePublishButtons();
  }
}

if (!isSimpleStudio) {
  publishAuthorInput.value = localStorage.getItem("lingopet_workshop_author") || "";
  publishAuthorInput.addEventListener("input", () => {
    localStorage.setItem("lingopet_workshop_author", publishAuthorInput.value.trim());
  });

  publishActionTypeSelect.addEventListener("change", () => {
    if (isActionType(publishActionTypeSelect.value)) {
      currentMode = publishActionTypeSelect.value;
      modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === currentMode));
      updatePrompt();
    }
    updatePublishButtons();
  });

  addCurrentActionBtn.addEventListener("click", () => {
    void addCurrentWorkspaceToPublishQueue().catch((err) => {
      console.error(err);
      setPublishStatus("Failed to add to publish queue: " + (err instanceof Error ? err.message : String(err)), true);
    });
  });

  batchImportActionsBtn.addEventListener("click", () => {
    batchActionFilesInput.click();
  });

  batchActionFilesInput.addEventListener("change", () => {
    const files = Array.from(batchActionFilesInput.files || []);
    void addBatchFilesToPublishQueue(files).catch((err) => {
      console.error(err);
      setPublishStatus("Batch import failed: " + (err instanceof Error ? err.message : String(err)), true);
    });
  });

  publishActionsBtn.addEventListener("click", () => {
    void publishQueuedActions(publishItems, false);
  });

  syncToLingoPetBtn.addEventListener("click", () => {
    void publishQueuedActions(publishItems, true);
  });

  [publishPetIdInput, publishTitleInput].forEach((input) => {
    input.addEventListener("input", updatePublishButtons);
  });
}

copySheetBtn.addEventListener("click", () => {
  const outCanvas = buildRearrangedCanvas();
  if (!outCanvas) return;

  outCanvas.toBlob(async (blob) => {
    if (!blob) {
      alert("复制动作图失败。");
      return;
    }
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob })
      ]);

      const span = copySheetBtn.querySelector("span");
      if (span) {
        span.textContent = "已复制";
        copySheetBtn.style.background = "var(--success)";
        setTimeout(() => {
          span.textContent = "一键复制";
          copySheetBtn.style.background = "";
        }, 2000);
      }
    } catch (err) {
      console.error("剪贴板写入失败", err);
      alert("复制失败，请检查浏览器剪贴板权限，或在 HTTPS/Localhost 下使用。");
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
    a.download = "vibepet_1x" + getFrameCount() + "_sheet.png";
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
});

exportZipBtn.addEventListener("click", async () => {
  const frameCanvases = buildFrameCanvases();
  if (!frameCanvases) return;

  const originalHtml = exportZipBtn.innerHTML;
  exportZipBtn.disabled = true;
  exportZipBtn.innerHTML = '<div class="export-btn-text"><strong>Packing ZIP...</strong><span>Generating frame PNGs</span></div>';

  try {
    const zip = new JSZip();
    for (let i = 0; i < frameCanvases.length; i++) {
      const blob = await canvasToPngBlob(frameCanvases[i]);
      zip.file("frame-" + String(i + 1).padStart(2, "0") + ".png", blob);
    }

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vibepet_" + getFrameCount() + "_frames.zip";
    a.click();
    URL.revokeObjectURL(url);

    exportZipBtn.innerHTML = '<div class="export-btn-text"><strong>ZIP exported</strong><span>' + frameCanvases.length + ' frame PNGs</span></div>';
    setTimeout(() => {
      exportZipBtn.innerHTML = originalHtml;
      exportZipBtn.disabled = false;
    }, 1600);
  } catch (err) {
    console.error("Frame ZIP export failed", err);
    alert("Frame ZIP export failed: " + (err instanceof Error ? err.message : String(err)));
    exportZipBtn.innerHTML = originalHtml;
    exportZipBtn.disabled = false;
  }
});

// ── 13. 画布自适应等比例缩放与手动画布平移缩放机制 ──
function resizeWorkspace() {
  const container = document.getElementById("canvas-container");
  const wrapper = document.querySelector(".canvas-wrapper");
  if (!container || !wrapper) return;

  const spec = getCurrentGridSpec();
  const w = spec.cols * 192;
  const h = spec.rows * 208;

  const rect = wrapper.getBoundingClientRect();
  
  // 留出合适 margin 和安全高度（Badge top: -36px, bottom: 208+8px 悬浮在外面占用的高）
  const padX = 32;
  const padY = spec.rows > 1 ? 96 : 72;

  const scaleX = (rect.width - padX) / w;
  const scaleY = (rect.height - padY) / h;
  
  // 取水平和垂直方向的极小值，最大不超过 1.0 作为基础自适应比例
  const k = Math.max(Math.min(scaleX, scaleY), 0.1);

  // 最终的真实渲染缩放比 = 自适应比例 * 手动画布缩放系数
  const finalScale = k * canvasZoomFactor;

  // 始终以中心为原点，无缝应用位移平移与最终缩放
  container.style.transform = "translate(" + canvasPanX + "px, " + canvasPanY + "px) scale(" + finalScale + ")";
  container.style.transformOrigin = "center center";
}

window.addEventListener("resize", resizeWorkspace);

// ── 14. 鼠标按住中键/Space键平移画布 & Alt+滚轮无感缩放画布交互监听 ──
const canvasWrapperEl = document.querySelector(".canvas-wrapper") as HTMLElement;

// Alt + 滚轮缩放整个画布
canvasWrapperEl.addEventListener("wheel", (e) => {
  if (e.ctrlKey) {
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
