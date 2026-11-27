# dsh-vditor

[![npm version](https://img.shields.io/npm/v/dsh-vditor)](https://www.npmjs.com/package/dsh-vditor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Vditor 3.11.3](https://img.shields.io/badge/Vditor-3.11.3-5c8f3e.svg)](https://github.com/Vanessa219/vditor)

**基于 DSH 原生输入框的 Markdown 增强**：输入框下方的即时预览 + 按需打开的 Vditor 编辑面板，用户消息里的公式、图表、代码块也一并渲染好。

> 从 2.0 起本插件**不再接管输入框**。1.x 用 `conversation.composer.bar` 把整张输入卡片换成 Vditor，代价是要不断把宿主的契约补回来（编辑器锚点、`conversation.input.*` 座位、Enter 归属、busy-enter 提交语义），并且会让 `dsh-composer-quill`、`dsh-enter-newline` 这类插件失效。2.0 只注册宿主预留的座位，输入框永远是 DSH 自己的。

## 2.0 做了什么

| 能力 | 挂在哪里 | 说明 |
| --- | --- | --- |
| Markdown 即时预览 | `conversation.composer.dock` | 输入框正下方，用 Vditor 的 preview 渲染当前草稿；只读，不参与提交 |
| 编辑面板 | `conversation.input.left` 按钮 + `conversation.input.overlay` 面板 | 点「MD」打开一个 Vditor IR 编辑器；草稿经宿主的 `InputActions` 双向同步 |
| 消息 Markdown 渲染 | `conversation.chat.node` | 用户消息里的 KaTeX / Mermaid / 代码块高亮与复制按钮（与输入框无关，1.x 就有的能力） |
| 设置栏 | `settings.section` | 预览开关、面板里 Ctrl+Enter 的语义 |

## 使用

### 输入框下方的即时预览

正常在 DSH 输入框里打字即可，草稿会实时渲染在下面（公式、代码块、表格、Mermaid）。预览条右上角的 `×` 关掉预览，可以在设置里再打开。

### 按需打开的编辑面板

- 工具行左侧的 **MD** 按钮打开面板；再点一次或按 `Esc` 关闭。
- 面板里是 Vditor 的 IR 模式：边写边渲染，公式/表格/代码块即时生效。
- 草稿与原生输入框是同一份：面板里敲的每个字都会同步回宿主草稿，关掉面板后输入框里就是刚才写的内容。
- `Ctrl+Enter` 默认**保存并发送**；可以在设置里改成"只保存并关闭"。
- 面板里输入 `@` 会在工作区里搜文件，选中后插入绝对路径；左下角的附件按钮可以把文件路径插入草稿；粘贴图片会落盘到工作区 `.dsh-assets/` 并插入 Markdown 图片链接。

## 设置

DSH 设置里新增一栏 **Vditor Markdown**（排在原生与其它插件各栏之后）：

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| 输入框下方显示 Markdown 预览 | 开 | 关掉后预览条不再出现（预览条自己的 `×` 也是这个开关） |
| 面板里 Ctrl+Enter 直接发送 | 开 | 关掉时 `Ctrl+Enter` 只保存并关闭，发送仍由输入框按钮负责 |

两项即时生效，保存在浏览器 `localStorage` 的 `dsh.vditor.settings.v2`（与 `dsh-composer-quill`、`dsh-enter-newline` 的做法一致）。

## 与其它输入框插件的兼容性

2.0 不占用 `conversation.composer.bar`，所以和本机这些插件天然共存，**不需要任何一方改代码**：

- `dsh-composer-quill`：灰字补全、`Tab` 接受、`Ctrl+Shift+Space` 手动请求都作用在宿主输入框上，不受影响。
- `dsh-enter-newline`：Enter 归属完全由它和宿主决定，本插件不拦截任何按键（只有面板**内部**的 `Ctrl+Enter` / `Esc` 归本插件）。
- `dsh-windows-mcp`、`dsh-vision-router` 等工具行胶囊/粘贴判定：宿主座位和 `[data-composer-input]` 都还在原位。
- 如果只想要消息渲染、不想要预览和入口，把预览关掉即可；插件没有任何路径会替换宿主输入框。

## 安装

> **版本要求**：DSH ≥ `0.2.2-rc.5`（验证使用的版本：`conversation.input.left` / `input.overlay` / `composer.dock` 座位与 `InputActions` 草稿接口）。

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

> **注意**：Vditor 从 `https://unpkg.com/vditor@3.11.3` 动态加载，运行时需要联网；预览与面板都依赖它。

## 说明

- 面板只读写宿主草稿，不拷贝文件内容；`@` 搜索与附件按钮返回的是路径，模型会自己读取。
- 粘贴的图片会落到工作区 `.dsh-assets/`，不会上传到远端。
- 想回到 1.x 的"接管输入框"模式：checkout `1.5.0`（本仓库历史里保留着整卡实现）。1.x 的设置键 `dsh.vditor.settings.v1` 不再被读取。

## License

本项目遵循 [MIT License](./LICENSE)。
