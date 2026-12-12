---
trigger: always_on
description: 实施类任务一律通过 agy-codex 交给本地 Codex 执行，不在会话内直接改文件。
---

# 实施类任务交给 Codex

## 分工

- 纯问答、解释代码、方案讨论：直接在会话里回答，不要派活。
- 任何需要修改文件、生成代码、跑构建或测试的请求：一律通过 agy-codex 的 `start_codex` 交给本地 Codex 执行，**自己不要直接改文件**。

## 派活时必须写清

- 绝对 `workdir`：`C:\Users\li251\Desktop\新媒体地图`
- 允许修改的范围，默认只在 `frontend/src/` 与 `data-pipeline/` 内
- 不要修改 `课堂练习/` 目录；搜索和统计时忽略 `node_modules/` 与 `dist/`
- 验收动作：前端改动完成后在 `frontend` 目录执行 `npm run build`

## 模式选择

- 只读排查、调研：`mode: "read"`
- 代码审查：`mode: "review"`
- 需要改文件：`mode: "apply"`

## 交付与验收

- 保存返回的 `job_id`，静默轮询 `get_codex_result` 直到结束；并行任务优先用 `wait_codex_jobs`。
- 汇报时给出 `job_id`、`files_changed` 实际清单，以及验收命令的运行结果。
- 不要只转述 Codex 的自述，要用 `git diff` 与实际构建结果核对后再汇报。
