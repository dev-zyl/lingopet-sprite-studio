import "./admin.css";

type ActionType = "focus" | "music" | "merit";
type WorkshopStatus = "published" | "hidden";
type ManageAction = "hide" | "restore" | "delete";

interface WorkshopItem {
  title: string;
  author: string;
  petId: string;
  actionType: ActionType;
  status?: WorkshopStatus;
  framesCount: number;
  frameDuration: number;
  promptUsed?: string;
  imageUrl: string;
  createdTime?: string;
  updatedTime?: string;
  metaPath: string;
}

const WORKSHOP_INDEX_URLS = [
  "https://raw.gitmirror.com/dev-zyl/LingoPet-workshop/main/patches/index.json",
  "https://raw.githubusercontent.com/dev-zyl/LingoPet-workshop/main/patches/index.json",
  "https://fastly.jsdelivr.net/gh/dev-zyl/LingoPet-workshop@main/patches/index.json",
];

const MANAGE_API = import.meta.env.VITE_WORKSHOP_MANAGE_API || "https://api.lingopet.xyz/api/workshop-manage";
const WORKSHOP_RAW_BASE = "https://raw.githubusercontent.com/dev-zyl/LingoPet-workshop/main/";

const els = {
  token: document.getElementById("admin-token-input") as HTMLInputElement,
  search: document.getElementById("search-input") as HTMLInputElement,
  actionFilter: document.getElementById("action-filter") as HTMLSelectElement,
  statusFilter: document.getElementById("status-filter") as HTMLSelectElement,
  refresh: document.getElementById("refresh-btn") as HTMLButtonElement,
  cleanupHandoffs: document.getElementById("cleanup-handoffs-btn") as HTMLButtonElement,
  total: document.getElementById("total-count") as HTMLElement,
  visible: document.getElementById("visible-count") as HTMLElement,
  status: document.getElementById("status-text") as HTMLParagraphElement,
  grid: document.getElementById("items-grid") as HTMLElement,
};

let items: WorkshopItem[] = [];
let busyMetaPath = "";

function actionLabel(actionType: string): string {
  if (actionType === "focus") return "专注模式";
  if (actionType === "music") return "音乐律动";
  if (actionType === "merit") return "功德模式";
  return actionType;
}

function setStatus(message: string, isError = false): void {
  els.status.textContent = message;
  els.status.style.color = isError ? "var(--danger)" : "var(--muted)";
}

function imageUrlFromMetaPath(metaPath: string): string {
  return `${WORKSHOP_RAW_BASE}${metaPath.replace(/\.json$/i, ".webp")}`;
}

function normalizeImageUrl(item: Partial<WorkshopItem>): string {
  const metaPath = String(item.metaPath || "");
  if (metaPath.startsWith("patches/")) {
    return imageUrlFromMetaPath(metaPath);
  }

  const url = String(item.imageUrl || "");
  return url
    .replace("https://raw.gitmirror.com/ZhangYiLong416/vibepet-workshop/main/", WORKSHOP_RAW_BASE)
    .replace("https://raw.githubusercontent.com/ZhangYiLong416/vibepet-workshop/main/", WORKSHOP_RAW_BASE)
    .replace("https://raw.gitmirror.com/dev-zyl/LingoPet-workshop/main/", WORKSHOP_RAW_BASE);
}

async function fetchWorkshopIndex(): Promise<WorkshopItem[]> {
  let lastError: unknown = null;
  for (const url of WORKSHOP_INDEX_URLS) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("index.json 格式不是数组");
      return data.map((item) => ({
        ...item,
        imageUrl: normalizeImageUrl(item),
        status: item.status === "hidden" ? "hidden" : "published",
      }));
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function filteredItems(): WorkshopItem[] {
  const query = els.search.value.trim().toLowerCase();
  const actionFilter = els.actionFilter.value;
  const statusFilter = els.statusFilter.value;
  return items.filter((item) => {
    const haystack = `${item.title} ${item.author} ${item.petId} ${item.metaPath}`.toLowerCase();
    const matchQuery = !query || haystack.includes(query);
    const matchAction = actionFilter === "all" || item.actionType === actionFilter;
    const status = item.status === "hidden" ? "hidden" : "published";
    const matchStatus = statusFilter === "all" || status === statusFilter;
    return matchQuery && matchAction && matchStatus;
  });
}

function render(): void {
  const list = filteredItems();
  els.total.textContent = String(items.length);
  els.visible.textContent = String(list.length);
  els.grid.replaceChildren();

  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = items.length ? "没有匹配当前筛选条件的动作。" : "还没有加载创意工坊数据。";
    els.grid.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const item of list) {
    fragment.append(createItemCard(item));
  }
  els.grid.append(fragment);
}

function createMeta(label: string, value: string): HTMLElement[] {
  const key = document.createElement("strong");
  key.textContent = label;
  const val = document.createElement("span");
  val.textContent = value;
  val.title = value;
  return [key, val];
}

function createItemCard(item: WorkshopItem): HTMLElement {
  const card = document.createElement("article");
  card.className = "item-card";

  const preview = document.createElement("div");
  preview.className = "sprite-preview";
  preview.setAttribute("role", "img");
  preview.setAttribute("aria-label", item.title);
  const runner = document.createElement("div");
  runner.className = "sprite-runner";
  runner.style.backgroundImage = `url("${item.imageUrl}")`;
  runner.style.setProperty("--frames", String(item.framesCount || 4));
  runner.style.setProperty("--duration", `${Math.max(0.4, ((item.frameDuration || 120) * (item.framesCount || 4)) / 1000)}s`);
  preview.append(runner);

  const main = document.createElement("div");
  main.className = "item-main";

  const title = document.createElement("h2");
  title.className = "item-title";
  const titleText = document.createElement("span");
  titleText.textContent = item.title || "未命名动作";
  titleText.title = item.title || "";
  const status = document.createElement("span");
  status.className = `status-badge ${item.status === "hidden" ? "hidden" : ""}`;
  status.textContent = item.status === "hidden" ? "已隐藏" : "已发布";
  title.append(titleText, status);

  const meta = document.createElement("div");
  meta.className = "item-meta";
  meta.append(
    ...createMeta("目标", item.petId),
    ...createMeta("模式", actionLabel(item.actionType)),
    ...createMeta("作者", item.author || "anonymous"),
    ...createMeta("帧数", `${item.framesCount} 帧 / ${item.frameDuration}ms`),
    ...createMeta("路径", item.metaPath),
  );

  main.append(title, meta);

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const view = document.createElement("button");
  view.type = "button";
  view.textContent = "打开图片";
  view.addEventListener("click", () => window.open(item.imageUrl, "_blank", "noopener,noreferrer"));

  const toggle = document.createElement("button");
  toggle.type = "button";
  const nextAction: ManageAction = item.status === "hidden" ? "restore" : "hide";
  toggle.textContent = item.status === "hidden" ? "恢复" : "隐藏";
  toggle.disabled = busyMetaPath === item.metaPath;
  toggle.addEventListener("click", () => void runManageAction(item, nextAction));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "danger";
  remove.textContent = "删除";
  remove.disabled = busyMetaPath === item.metaPath;
  remove.addEventListener("click", () => void runManageAction(item, "delete"));

  actions.append(view, toggle, remove);
  card.append(preview, main, actions);
  return card;
}

async function loadItems(): Promise<void> {
  els.refresh.disabled = true;
  setStatus("正在加载创意工坊数据...");
  try {
    items = await fetchWorkshopIndex();
    render();
    setStatus(`已加载 ${items.length} 个动作。`);
  } catch (error) {
    setStatus(`加载失败：${error instanceof Error ? error.message : String(error)}`, true);
  } finally {
    els.refresh.disabled = false;
  }
}

async function runManageAction(item: WorkshopItem, action: ManageAction): Promise<void> {
  const token = els.token.value.trim();
  if (!token) {
    setStatus("请先填写管理 Token。", true);
    els.token.focus();
    return;
  }

  if (action === "delete") {
    const confirmed = window.confirm(`确认删除「${item.title}」？这会删除 metadata，并尝试删除动作图。`);
    if (!confirmed) return;
  }

  busyMetaPath = item.metaPath;
  render();
  setStatus(`${action === "delete" ? "正在删除" : action === "hide" ? "正在隐藏" : "正在恢复"}「${item.title}」...`);
  try {
    const response = await fetch(MANAGE_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-token": token,
      },
      body: JSON.stringify({ action, metaPath: item.metaPath }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);

    if (action === "delete") {
      items = items.filter((entry) => entry.metaPath !== item.metaPath);
    } else {
      item.status = action === "hide" ? "hidden" : "published";
      item.updatedTime = new Date().toISOString();
    }
    render();
    setStatus("操作成功。GitHub Actions 更新 index.json 后，公开列表会同步刷新。");
  } catch (error) {
    setStatus(`操作失败：${error instanceof Error ? error.message : String(error)}`, true);
  } finally {
    busyMetaPath = "";
    render();
  }
}

async function cleanupHandoffs(): Promise<void> {
  const token = els.token.value.trim();
  if (!token) {
    setStatus("请先填写管理 Token。", true);
    els.token.focus();
    return;
  }

  const confirmed = window.confirm("确认清理 7 天前的 handoffs 交接文件？最近 7 天内的导入链接会保留。");
  if (!confirmed) return;

  els.cleanupHandoffs.disabled = true;
  setStatus("正在清理 7 天前的 handoffs...");
  try {
    const response = await fetch(MANAGE_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-token": token,
      },
      body: JSON.stringify({ action: "cleanup-handoffs", olderThanDays: 7 }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string; deletedCount?: number; keptCount?: number };
    if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
    setStatus(`清理完成：删除 ${result.deletedCount || 0} 个 handoff 文件，保留 ${result.keptCount || 0} 个最近交接项。`);
  } catch (error) {
    setStatus(`清理失败：${error instanceof Error ? error.message : String(error)}`, true);
  } finally {
    els.cleanupHandoffs.disabled = false;
  }
}

els.token.value = localStorage.getItem("lingopet_workshop_admin_token") || "";
els.token.addEventListener("input", () => {
  localStorage.setItem("lingopet_workshop_admin_token", els.token.value.trim());
});

els.search.addEventListener("input", render);
els.actionFilter.addEventListener("change", render);
els.statusFilter.addEventListener("change", render);
els.refresh.addEventListener("click", () => void loadItems());
els.cleanupHandoffs.addEventListener("click", () => void cleanupHandoffs());

void loadItems();
