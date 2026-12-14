# AIMatterLab 工具市场

[打开工具市场](https://tensor4627.github.io/AIMatterLab-Releases/) · [浏览工具目录](tools/) · [受信作者](trusted-authors.json) · [下载 AIMatterLab](https://github.com/tensor4627/AIMatterLab-Releases/releases/latest)

市场分享科学计算工具的 `TOOL.md`、参考资料和小型示例。作者只需维护这一份手册。工具的具体安装位置、计算资源和验证记录由使用者单独管理。

## 接入

1. 在市场中按用途、格式或作者搜索。打开手册，核对来源、版本、命令、示例脚本和使用条件。
2. 点击「复制接入指令」，粘贴到启用 AIMatterLab 的 DSH 会话或接入常驻服务的 MCP 客户端。Agent 无法联网时，下载手册包 JSON 并随指令提供。
3. Agent 用 `tool_inspect` 预览，核对返回的工具标识、版本和摘要。用户授权后通过 `tool_import` 登记，再用 `tool_read` 核对结果。DSH 工具名带 `aimlab_` 前缀。登记需 edit 权限，不会自动安装程序、绑定环境或提交作业。
4. 同名工具先用 `tool_export` 对比，需更新时传原有工具的 `expectedSha256`。使用前按目标计算资源核对版本、依赖和命令。脚本需要单独审阅和部署，绑定及执行需用户授权。

[清单 JSON](https://tensor4627.github.io/AIMatterLab-Releases/catalog.json) 的 file 相对市场首页解析，指向可交给 `tool_inspect` 的 JSON。sha256 为 AIMatterLab 对手册正文与有序附件计算的文档摘要。内容变更后重新获取清单，先核对变更再接入。作者身份和格式检查不能证明软件安全、数值正确或适用于某个集群。

## 用 Agent 投稿

[查看投稿 Skill](../skills/aimlab-submit-tool/SKILL.md) · [下载 aimlab-submit-tool.zip](https://tensor4627.github.io/AIMatterLab-Releases/aimlab-submit-tool.zip)

无需打开市场网页。将压缩包中的 `aimlab-submit-tool` 整个目录安装到 Agent 的技能目录，或让支持 GitHub 安装的客户端直接读取本仓库的 `skills/aimlab-submit-tool`。例如在 Codex 中说

> 请使用 $skill-installer 从 https://github.com/tensor4627/AIMatterLab-Releases/tree/main/skills/aimlab-submit-tool 安装投稿 Skill。

加载后，在你的项目中说

> 用 $aimlab-submit-tool 把当前脚本或我指定的本地工具整理成市场投稿。保留输入输出、参数、示例与已知限制。先给我看将公开的文件，确认后再提交 PR。

只整理模板不需要受信身份。提交时 Agent 核对 GitHub 账号、受信名单和目标路径，获得公开授权后才推送并创建 PR。不会自动合入或发布。

## 投稿

目前只信任仓库所有者。其他受信用户通过自己的 GitHub 账号 Fork 本仓库并创建 Pull Request，无需发行版写权限。内容会公开，请先确认有权分享，移除凭据、内部地址、绝对安装路径及未公开数据。

1. 在 `marketplace/tools/<GitHub 登录名>/<工具名>/` 维护一个 `TOOL.md`。工具名就是 YAML 中的 name，在市场中应唯一，推荐用软件名和具体用途命名。提供简短的版本号 version，变更时更新。可以参考[结构示例](tools/tensor4627/xyz-composition/TOOL.md)和[统计示例](tools/tensor4627/energy-statistics/TOOL.md)。
2. 需要附件时只放入同目录下的 `examples/` 或 `references/`。只提交 UTF-8 文本，至多 128 份附件，正文与附件的 JSON 合计不超过 1 MiB。不要上传二进制安装包、模型权重、运行目录或配置库。
3. 已经在本地登记的工具，可由 Agent 调用 `tool_export`，把 content 原样保存为 TOOL.md，逐个核对 files 后按相对路径保存附件。命令与示例都应可供人工审阅。投稿前可用 `tool_inspect` 预览。
4. 通过 GitHub 的 Add file → Upload files 上传目录，在自己的分支提交，再向本仓库 main 提出 Pull Request。说明来源、授权范围、适用版本及实际测试过的环境。单次投稿仅修改自己的工具目录。
5. 维护者核对投稿身份、文件和命令，检查通过后合入。市场独立于软件版本更新。任何人都可以浏览公开内容，未受信账号提交的 PR 不会自动上架。

## 维护

- 所有者通过单独的提交维护 [trusted-authors.json](trusted-authors.json)。使用 GitHub 返回的数字账号 ID 和对应登录名，不能用显示名称或提交签名中的姓名。添加作者只授予投稿资格，不授予仓库写入、发版或自动合入权限。撤销作者时同步移除其市场目录，历史版本保留在 Git 中。
- 投稿检查读取目标分支的名单。发布工作流只允许仓库所有者从 main 部署。构建使用固定摘要的公开 MCP 包，在隔离工作区检查预览、登记、回读与导出，投稿中的程序不会作为检查步骤执行。
- 本地使用 Node.js 24，可运行 `node --test marketplace/policy.test.mjs`，再运行 `node marketplace/build.mjs <解压后的AIMatterLab目录> <新的输出目录>`。通过本机 HTTP 服务预览输出目录。
- 审阅提醒或撤回问题条目时，请提供工具名、版本及文档摘要。仓库所有者可以撤下条目，用户本地已登记的版本不会被远程修改。
