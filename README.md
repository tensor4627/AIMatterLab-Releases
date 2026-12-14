# AIMatterLab

用自然语言编排科学计算流程，管理 SSH 连接、计算环境和集群作业。在 DeepSeek Harness 中查看流程图、修改参数和核对计算产物，也可以直接通过 MCP 接入其他客户端。

**[下载最新版本](https://github.com/tensor4627/AIMatterLab-Releases/releases/latest)**　·　[所有版本与更新记录](https://github.com/tensor4627/AIMatterLab-Releases/releases)

## [工具市场 ↗](https://tensor4627.github.io/AIMatterLab-Releases/)

查找科学计算工具，预览 `TOOL.md` 和示例，复制指令交给 Agent 接入。[浏览原始目录](marketplace/tools/) · [投稿指南](marketplace/README.md#投稿) · [机器可读清单](https://tensor4627.github.io/AIMatterLab-Releases/catalog.json)

受信作者可直接投稿，其他作者凭投稿码每码可投 5 个新工具。[投稿码用法](marketplace/README.md#投稿码) · [维护者发码](marketplace/README.md#发码与停用)

无需打开网页也可以投稿。使用 [aimlab-submit-tool](skills/aimlab-submit-tool/SKILL.md) 让 Agent 整理自定义工具、检查附件并按授权提交 PR。[安装与用法](marketplace/README.md#用-agent-投稿) · [下载 Skill](https://tensor4627.github.io/AIMatterLab-Releases/aimlab-submit-tool.zip)

## 选择一个安装包

| 使用场景 | 下载文件 | 如何安装 |
| --- | --- | --- |
| DeepSeek Harness（推荐） | [DSH 插件 1.1.0](https://github.com/tensor4627/AIMatterLab-Releases/releases/download/v1.1.0/aimatterlab-dsh-1.1.0.tgz) | 在「插件 → 添加插件」中选择本地 TGZ，启用后点击对话栏的 AIMatterLab。 |
| 独立使用 Codex、Claude 等 MCP 客户端 | [独立 MCP 1.1.0](https://github.com/tensor4627/AIMatterLab-Releases/releases/download/v1.1.0/AIMatterLab-MCP-1.1.0.zip) | 安装 Node.js 24.9 或更高版本。解压 ZIP 后按包内 README 启动后台，并配置客户端。 |

已验证平台为 Windows x64。DSH 插件包含后台，无需再安装独立 MCP 包。每个安装包都附有同名的 `.sha256` 校验文件。

## 使用与升级

- 在本机工作区打开 AIMatterLab，插件会查找或启动后台。使用 `/aimlab status` 查看接入状态。操作远端资源或提交任务前，由用户输入 `/aimlab attach run` 授权，用 `/aimlab detach` 撤回当前会话的接入。
- 升级前请保留工作区和状态目录，等待作业和传输完成，再停止旧后台。更新插件后重新启动 DSH。
- 请在登录终端中完成认证。反馈问题时请移除密码、私钥、验证码、连接地址和私人数据。

本仓库用于软件分发和工具市场。GitHub 自动生成的 Source code 压缩包只包含公开资料、工具示例和市场站点文件。请从 Releases 下载安装包。软件使用条款见各版本随包声明。
