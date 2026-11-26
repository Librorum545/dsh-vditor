# dsh-vditor

[![npm version](https://img.shields.io/npm/v/dsh-vditor)](https://www.npmjs.com/package/dsh-vditor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Vditor 3.11.3](https://img.shields.io/badge/Vditor-3.11.3-5c8f3e.svg)](https://github.com/Vanessa219/vditor)

让 DSH 的聊天输入更顺手——用 Vditor 即时渲染输入框，把你想说的写得漂亮、看得清楚。

## 预览

**欢迎页**

![欢迎页](https://raw.githubusercontent.com/zhy201810576/dsh-vditor/main/.pic/%E6%AC%A2%E8%BF%8E%E9%A1%B5.png)

**基础功能演示**：代码块高亮、KaTeX 数学公式、Mermaid 图表

![基础功能演示](https://raw.githubusercontent.com/zhy201810576/dsh-vditor/main/.pic/%E5%9F%BA%E7%A1%80%E5%8A%9F%E8%83%BD%E6%BC%94%E7%A4%BA.png)

**附件路径胶囊**

![文件胶囊](https://raw.githubusercontent.com/zhy201810576/dsh-vditor/main/.pic/%E6%96%87%E4%BB%B6%E8%83%B6%E5%9B%8A.png)

## 体验亮点

### 边写边渲染的输入框

- **Markdown 所见即所得**：代码块高亮、KaTeX 数学公式、Mermaid 图表即时渲染
- **斜杠命令**：输入 `/` 快速唤起 `/goal` `/compact` `/permission` `/plan` `/export` `/feedback` `/model`，实时过滤
- **`@` 引用文件**：输入 `@` 在工作区文件里实时搜索、一键插入，Windows 路径正确渲染

### 附件与图片

- **附件路径胶囊**：选择文件后以胶囊形式展示，中文文件名与 Windows 反斜杠路径均正确显示（乱码与转义问题已修复），发送时路径自动附入消息
- **粘贴图片自动保存**：剪贴板图片直接落盘到工作区，生成路径胶囊

### 更完整的消息展示

- **完整 Markdown 渲染**：用户消息里的代码块带高亮、语言徽标和复制按钮，公式、图表正常显示
- **主题自适应**：跟随亮色 / 暗色主题自动切换

### 自带完整工具行

- **模型选择器**：切换模型与推理等级，直接写入会话
- **权限菜单**：切换审批 / 访问模式（含 Full access 二次确认）
- **命令目录**：一键唤起 `/goal` `/compact` `/permission` `/plan` `/export` `/feedback` `/model`
- **上下文用量环**：实时显示上下文占用百分比与系统/工具/消息构成
- 动态 placeholder：根据会话状态智能切换提示文案（含计划模式、被阻塞原因）
- **格式工具栏可折叠**：Vditor 的格式工具栏最前面有一个折叠按钮，默认折叠；点一下展开，状态会记住

### 输入框下方的文字

输入框下方的统计行 / DeepSeek 余额默认**不显示**，这块区域交还给 DSH 原生的轮次、用量与缓存命中统计。想用插件自己的那套（`轮 · 步 | LLM | 工具 | 首字 · tok/s | 输入 · 输出` + 余额）可以在设置里打开。

## 设置

在 DSH 的「设置」里新增了一栏 **Vditor 输入框**（排在原生与其它插件各栏之后）：

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| Vditor 接管输入框 | 开 | 关：回到 DSH 原生输入框（用户消息的 Markdown 渲染仍保留），其它输入框插件完全恢复。**此项需要刷新页面生效**，设置里会给出刷新入口。 |
| 输入框下方显示统计与余额 | 关 | 关：保留 DSH 原生统计条；开：显示插件自绘的统计行与 DeepSeek 余额 |
| 展开 Vditor 格式工具栏 | 关 | 关：工具栏折叠成左上角一个按钮；开：直接展开全部格式按钮 |

后两项即时生效、不需要重启，三项都保存在浏览器 `localStorage` 的 `dsh.vditor.settings.v1`（与 `dsh-composer-quill`、`dsh-enter-newline` 的做法一致）。设置页底部还会显示当前的 **Enter 键位**归属，便于确认检测结果。

## 与其它输入框插件的兼容性

接管的代价是宿主契约：`dsh-composer-quill` 的灰字补全、`dsh-enter-newline` 的 Enter 重映射、`dsh-windows-mcp` 的「AI 控制电脑」、`dsh-vision-router` 的粘贴图片判定，都依赖 `[data-composer-input]`、`[data-composer-card]` 与 `conversation.input.*` 座位槽。本插件把这套契约**还给生态**：

- **编辑器锚点**：Vditor 的 IR 编辑根带上 `data-composer-input`，卡片外层保持 `data-composer-card`；草稿仍经宿主的 `InputActions` 双向同步，因此 quill 的灰字、Tab 接受、`Ctrl+Shift+Space` 手动请求与 vision-router 的粘贴判定都能工作。
- **Enter 键位归属**：本机 `dsh-enter-newline` **只要处于启用状态**（不看它的"跟随 DSH"热关闭预设），Enter 系列组合键就完全归它：本插件不再对真实按键做任何处理，只把它的重放事件当键位执行（发送弦 → 提交，`Shift+Enter` 换行弦 → 交给 Vditor）。它没启用时，保持插件原本的键位：`Ctrl/Cmd+Enter` 发送、`Enter` 换行。
- **投递语义不写死**：忙时到底走 steer 还是 queue，按 DSH 的忙时 Enter 行为设置（`busyEnter`）决定——普通回车用对应偏好、加速弦取偏好的反面，与宿主 `resolveSubmitMode` 同一套规则；不可 steer（不可续接的子代理）时一律 queue。发送按钮与 Enter 手势共用这套判断，插件不再把 queue 写死。
- **座位补齐**：`conversation.input.left`、`input.right`、`input.activity` 与 `composer.dock` 已渲染（「AI 控制电脑」与原生统计条因此回归）。权限 / 模型 / Plan / 上下文用量仍由本插件自绘，`input.permission`、`input.model`、`input.plan` 与 `input.overlay`（斜杠/@ 菜单）暂不接管，避免重复控件与双菜单。
- 遇到任何冲突，可以在设置里关掉「Vditor 接管输入框」一键退回原生输入框，不必卸载插件。

## 安装

> **版本要求**：DSH ≥ `0.2.2-rc.5`（本次适配验证的版本：`conversation.composer.bar` 整卡接管 + `[data-composer-input]` 编辑器契约 + `conversation.input.*` 座位槽）。更早的 0.1.x 仍能装，但座位与锚点契约不完整，未做验证。

### 通过 `dsh plugin` 命令（推荐）

```bash
dsh plugin --profile web add github:zhy201810576/dsh-vditor
```

### 通过 npm 安装

在 profile 目录（如 `~/.dsh/profiles/web`）：

```sh
pnpm add dsh-vditor
```

然后在 profile 的 `package.json` 的 `dsh.profile.bundles` 数组中加入 `"dsh-vditor"`，重启 DSH 生效。

### 从本地源码挂载

在 profile 目录（如 `~/.dsh/profiles/web`）：

```sh
pnpm add "file:path/to/dsh-vditor"
```

然后在 profile 的 `package.json` 的 `dsh.profile.bundles` 数组中加入 `"dsh-vditor"`，重启 DSH 生效。

> **注意**：Vditor 从 `https://unpkg.com/vditor@3.11.3` 动态加载，运行时需要联网。

## 说明

- 附件只引用路径、不拷贝文件内容，模型会自行读取文件。
- 若同时启用本插件的动态（会话内）版本，会与正式版重复注册，请停用其中一个。

## License

本项目遵循 [MIT License](./LICENSE)。
