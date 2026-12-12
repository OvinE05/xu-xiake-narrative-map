# 《徐霞客游记》新媒体交互叙事舆图 — 项目交接文档（HANDOFF）

> **最后更新**：2026-12-12（V3.0「明代刻本 · 馆藏绢本古舆图」60fps 流畅重构 × 历史厚重感 × 史料扩展 × 国产 Q 版旅途过场动画）  
> **当前状态**：已完成 V3.0 全栈重塑——彻底去除暗黑科幻设定与高耗能重绘瓶颈，回归明代刻本与馆藏绢本古舆图历史美学；新增自维基文库 45 篇原始游记与明清史料汇编而成的 `historical_sources.json`；绘制并集成**国产水墨 Q 版徐霞客形象（`xu_xiake_q.png`）**与 **10 段史实驱动 Q 版旅途过场缓冲动画**。`课堂练习/` 独立目录未作任何修改。本地预览服务运行于 `http://127.0.0.1:4173/`。

---

## 一、 V3.0 核心优化与重构总览

1. **60fps 丝滑性能架构重构（`tokens.css` / `XiakeMapCanvas.tsx` / `PrologueOverlay.tsx`）**：
   - **全局移除 `backdrop-filter`**：废除叠在 WebGL 地图之上的磨砂玻璃模糊层，采用高对比不透明陈年宣纸与明代双边书帧（`.paper-panel` / `.woodblock-frame`），大幅降低 GPU 帧缓冲回读开销。
   - **默认二维高速平面舆图**：默认关闭重负载的 `setTerrain` / 远程 Terrarium DEM 山影网格（`reliefEnabled = false`），在顶栏保留按需开启的「山川晕渲」开关。
   - **消除后台常驻动画与逐帧 `setData` 卡顿**：删除原 `110ms` `setInterval` 虚线脉冲定时器、删除 `XiakeMapCanvas.tsx` 内 1.4–5.6 秒逐帧 `jumpTo` + `trailSrc.setData()` 阻塞循环、删除序幕 HTML5 Canvas 粒子循环与 `.radar-ring` 无限波纹动画。地图跳转改为原生 GPU `map.flyTo()`，所有交互动效仅动画 `transform` 与 `opacity`，并严格禁用 `transition-all`。
2. **「明代刻本 · 馆藏绢本古舆图」历史美学体系（`tokens.css` / `parchmentStyle.ts` / `symbolMapping.ts`）**：
   - **默认主题「馆藏绢本」（`antique-silk`）**：采用陈年古绢底色 `#F3EAD7`、徽墨 `#221A13`、石绿 `#28594B`、花青 `#284966`、赭石 `#8A5429` 与印泥朱砂 `#9E2A22`，配合三层明式海域古波纹与经纬线网。
   - **可切换「明刻墨本」（`ming-woodblock`）**：仿明代《广舆图》素宣墨线高反差刻本，朱砂行迹清晰醒目。
   - **去科幻化全案润色**：全面替换 `观测台 / LiDAR / 全息 / 球面投影 / 遥测读数` 等科幻术语，重塑为「行纪故事」「舆图考索」「格物考据斋」「典籍史料库」「古今里程尺」与静态古典「子午正针 · 北坎」罗经。
3. **史料典藏深度扩充（`build_historical_sources.mjs` → `historical_sources.json`）**：
   - 脚本直采本地 [data-pipeline/raw/](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/data-pipeline/raw/) 45 篇维基文库公有领域文本并校验：
     - **10 段途次过场史料（`journeyInterludes`）**：涵盖《游天台山日记》「梁隍闻虎·松门早雨」、《游黄山日记》「冰雪没趾」、《游武夷山日记》「舟子跣水挽舟」、《楚游日记》「湘江新塘夜盗」、《粤西游日记》「秉炬探岩」、《滇游日记》「万里负骨绝粮」「木府论江」「腾越硫黄塘持伞观沸泉」等真实沿途故事。
     - **36 处锚点原文扩读（`anchorExtraExcerpts`）**：每处古迹均在剧情卡与详览抽屉中附带可展开的维基文库扩读节选。
     - **「典籍史料库」四页签弹窗（`CitationsModal.tsx`）**：新增 **历代名家评注**（钱谦益《嘱托》、陈函辉《墓志铭》、季梦良《季会明序》、潘耒序、木增酬唱、丁文江年谱考）与 **霞客生平年谱**（1587–1641 十大节点及明清劫余抄刻源流）。
4. **国产水墨 Q 版人物形象与旅途过场缓冲动画（`xu_xiake_q.png` / `JourneySceneStage.tsx` / `JourneyInterludeOverlay.tsx`）**：
   - **Q 版徐霞客主形象（[xu_xiake_q.png](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/public/assets/xu_xiake_q.png)）**：使用 Nano Banana 生成 2.5 头身国风青衫斗笠小霞客并经 Python PIL 边缘抠图透明化，替代原细高人物立绘驻足于地图与藏书票海报之上。
   - **8 幕 Q 版旅途过场剧场（`JourneyInterludeOverlay.tsx` + `JourneySceneStage.tsx`）**：包含两幅精选 AI 国风绘本原画（[rain.jpg](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/public/assets/interludes/rain.jpg)、[volcano.jpg](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/public/assets/interludes/volcano.jpg)）及 6 套 60fps 国风 SVG + Q 版角色合成动画舞台（闻虎、踏雪、泛筏、夜盗、探洞、万里孤征），配有可暂停细读、直达跳过与小霞客跳步里程进度条；顶栏亦设「旅途过场」开关随时启闭。

---

## 二、 关键新增与更新文件索引

| 模块 | 文件路径 | 核心作用 |
| :--- | :--- | :--- |
| **资产抠图与压缩** | [process_v3_assets.py](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/data-pipeline/scripts/process_v3_assets.py) | 抠取 `256×256` 透明 `xu_xiake_q.png`，压缩 `1280×720` 过场插画至 `public/assets/interludes/` |
| **史料提取脚本** | [build_historical_sources.mjs](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/data-pipeline/scripts/build_historical_sources.mjs) | 自维基文库原文校验提取 10 段途次过场、36 处扩读节选、6 家评注与 10 条生平年谱 |
| **史料数据包** | [historical_sources.json](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/public/data/historical_sources.json) | 全站历史文献与旅途过场数据源 |
| **全局视觉令牌** | [tokens.css](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/styles/tokens.css) | `antique-silk` / `ming-woodblock` 令牌、明代双边书帧、纯合成器动画与零模糊规范 |
| **古舆图样式引擎** | [parchmentStyle.ts](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/map/parchmentStyle.ts) | 馆藏绢本 / 明刻墨本 / 禹贡旧说 / 溯江实勘四变体（按需挂载 3D 山川晕渲） |
| **Q 版过场舞台** | [JourneySceneStage.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/story/JourneySceneStage.tsx), [JourneyInterludeOverlay.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/story/JourneyInterludeOverlay.tsx) | 8 类途次动画舞台、雨水/飞雪/蒸汽/火光纯 CSS 粒子、Q 版行进进度条与史料卡片 |
| **60fps 舆图画布** | [XiakeMapCanvas.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/map/XiakeMapCanvas.tsx) | 移除轮询定时器与逐帧 `setData`，切换为原生 `flyTo` 与 Q 版小霞客印记 |
| **史料典藏与格物斋** | [CitationsModal.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/social/CitationsModal.tsx), [EmpiricalLabsModal.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/labs/EmpiricalLabsModal.tsx), [XiakePosterModal.tsx](file:///C:/Users/li251/Desktop/%E6%96%B0%E5%AA%92%E4%BD%93%E5%9C%B0%E5%9B%BE/frontend/src/components/social/XiakePosterModal.tsx) | 历代评注与年谱弹窗、四维实证长卷、《霞客行迹签》Q 版藏书票 |

---

## 三、 V3.0 构建、规范审计与全量截图核验记录（2026-12-12）

- **Style Spec 校验**：`antique-silk`、`ming-woodblock`、`yugong`、`xiake`（均含 `relief=false/true` 共 8 组）全部通过 `@maplibre/maplibre-gl-style-spec` `validateStyleMin` 零错误校验。
- **静态质量审计**：`frontend/src` 全部源码中**零 `transition-all` 属性、零 `backdrop-filter` / `backdrop-blur`、零地图 `setInterval`、零残留科幻词**（`课堂练习/` 完全未修改）。
- **TypeScript + Vite 生产构建**（`cd frontend; npm run build`）：退出码 `0`（`11.33s`，`✓ 1612 modules transformed`）：
  - `dist/assets/index-Cagwa0aw.js`：`331.28 kB`（gzip `100.24 kB`）
  - `dist/assets/index-BxMXswbb.css`：`160.10 kB`（gzip `25.57 kB`）
  - `dist/assets/EmpiricalLabsModal-9mmeTqz0.js`：`40.57 kB`（gzip `12.58 kB`）
  - `dist/assets/CitationsModal-u0Pr062h.js`：`10.50 kB`（gzip `3.37 kB`）
- **Chrome Headless CDP 实测与十组截图走查**（`http://127.0.0.1:4173/`）：
  - `consoleErrors: []`、`pageErrors: []`（零报错）。
  - 全部十张实景截图通过视觉审阅：序幕明刻长卷（Q 版徽像与山水背景和谐）、主图馆藏绢本与明刻墨本热切换、《梁隍闻虎》SVG+Q版过场动画、《松门早雨》AI 绘本 Q 版过场动画、舆图考索名录与古籍扩读抽屉、典籍史料库（钱谦益/陈函辉/季梦良/潘耒/木增/丁文江评注）、《溯江纪源》双屏古卷辩源（滑块实测拖至 `64`）、《霞客行纪数谱》以及 `390×844` 移动端适配均表现完整、对比度清晰。

---

## 四、 常用运行与构建命令

```powershell
node data-pipeline/scripts/build_historical_sources.mjs         # 重新提取并校验维基文库史料数据包
cd frontend; npm run build                                      # TypeScript 校验与 Vite 生产构建
cd frontend; npx vite preview --port 4173 --host 127.0.0.1      # 启动本地静态预览服务
```
