# LingoPet Sprite Studio

LingoPet Sprite Studio 是一个面向桌面宠物素材制作的纯前端精灵图处理工具。它可以把上传的动作大图拆分为 4 帧或 8 帧工作区，辅助完成背景扣除、手动擦除、逐帧重心对齐、实时动画预览，并导出桌宠可用的单行 spritesheet 或逐帧 PNG 压缩包。

## 功能特性

- 图片导入：支持拖拽、点击上传和 `Ctrl + V` 粘贴图片。
- 网格规格：支持 4 帧和 8 帧动作规格，输出单行 `1*n` spritesheet。
- 图像处理：提供吸管式纯色背景扣除、容差/羽化调节、橡皮擦手动修正。
- 帧调整：支持单帧拖拽、滚轮缩放、方向微调和一键同步缩放。
- 重心对齐：内置像素包围盒对齐逻辑，便于生成稳定的桌宠动作帧。
- 实时预览：在右侧预览区循环播放当前动作效果。
- 导出能力：支持复制 spritesheet 到剪贴板、导出 PNG 大图、导出逐帧 ZIP。

## 技术栈

- Vite
- TypeScript
- Canvas API
- JSZip
- lucide icons

## 快速开始

```bash
npm install
npm run dev
```

开发服务器启动后，按终端提示打开本地地址。

## 构建

```bash
npm run build
```

构建产物会输出到 `dist/` 目录。

## 使用流程

1. 上传或粘贴一张精灵动作大图。
2. 选择 4 帧或 8 帧规格。
3. 使用吸管去除纯色背景，必要时用橡皮擦修正细节。
4. 拖拽或缩放单帧，让动作位置更稳定。
5. 在实时预览区检查动画效果。
6. 复制或导出单行 spritesheet，也可以导出逐帧 ZIP。

## 目录结构

```text
.
├── index.html
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── main.ts
│   ├── style.css
│   └── assets/
├── package.json
├── package-lock.json
└── tsconfig.json
```

## 注意事项

- 本项目主要依赖浏览器 Canvas 能力，推荐使用最新版 Chrome、Edge 或 Safari。
- 复制图片到剪贴板需要浏览器授予剪贴板权限，并通常要求在 `localhost` 或 HTTPS 环境下运行。
- `node_modules/` 和 `dist/` 为本地依赖与构建产物，不会提交到仓库。
