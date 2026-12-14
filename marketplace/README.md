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

只整理模板不需要受信身份。提交时 Agent 核对 GitHub 账号、投稿资格、本次用量和目标路径，获得公开授权后才推送并创建 PR。不会自动合入或发布。

## 投稿码

**每码可投 5 个新工具，首次投稿时绑定一个 GitHub 账号。** 永久受信作者直接投稿，无需使用投稿码。其他作者请向维护者私下获取。用码只获得投稿资格，每份稿件仍由仓库所有者审核。

1. 将收到的码保存在仓库外的本机文本文件里。安装 Node.js 24 和 GitHub CLI，登录自己的 GitHub 账号。可让 Agent 使用投稿 Skill，仅提供文件路径。不要把原码发给 Agent、贴进 PR、写入命令行或上传到 GitHub。
2. 手动投稿时，在解压后的 `aimlab-submit-tool` 目录执行以下命令。第一条显示当前账号、余额和已投工具。第二条只在首次使用这个码时需要。把输出的整行 `<!-- aimlab-proof:… -->` 复制到 PR 说明的 Markdown 源码中。该证明仅适用于本人的 GitHub 账号。

```sh
node scripts/codes.mjs status
node scripts/codes.mjs prove <本机投稿码文件路径>
```

3. 按下方说明提交 PR。等待 **Market submission quota** 检查成功，再运行 `status` 复核。之后同一账号直接投稿即可。用完后仍可修改或重投原稿。补充新码时，随下一份新工具附上新证明即可。

按 GitHub 数字账号和工具目录名计数，目录名须与手册中的 `name` 一致。首次投稿通过账号、路径和余额检查即记账，草稿 PR 也算。手册检查失败、关闭或退稿均不退还。修改同名工具、补充附件、升级版本或换 PR 重投不重复扣。改名按新工具计。一个 PR 新增多个工具就扣多篇，余额不足时整批不扣。请勿用旧名替换为无关工具。

[公开用量](../.github/market-credits.json) 记录编号、验签公钥、额度、绑定账号、工具名和首次 PR 编号。账号改名、误发原码或检查异常时，请联系维护者核对，不要公开原码。提交的文件及 PR 说明会公开。

## 投稿

永久受信作者或持码用户通过自己的 GitHub 账号 Fork 本仓库并创建 Pull Request，无需发行版写权限。内容会公开，请先确认有权分享，移除凭据、内部地址、绝对安装路径及未公开数据。

1. 在 `marketplace/tools/<GitHub 登录名>/<工具名>/` 维护一个 `TOOL.md`。工具名就是 YAML 中的 name，在市场中应唯一，推荐用软件名和具体用途命名。提供简短的版本号 version，变更时更新。可以参考[结构示例](tools/tensor4627/xyz-composition/TOOL.md)和[统计示例](tools/tensor4627/energy-statistics/TOOL.md)。
2. 需要附件时只放入同目录下的 `examples/` 或 `references/`。只提交 UTF-8 文本，至多 128 份附件，正文与附件的 JSON 合计不超过 1 MiB。不要上传二进制安装包、模型权重、运行目录或配置库。
3. 已经在本地登记的工具，可由 Agent 调用 `tool_export`，把 content 原样保存为 TOOL.md，逐个核对 files 后按相对路径保存附件。命令与示例都应可供人工审阅。投稿前可用 `tool_inspect` 预览。
4. 通过 GitHub 的 Add file → Upload files 上传目录，在自己的分支提交，再向本仓库 main 提出 Pull Request。说明来源、授权范围、适用版本及实际测试过的环境。单次投稿仅修改自己的工具目录。
5. 仓库所有者核对投稿身份、额度检查、文件和命令，审核通过后合入。任何人都可以浏览公开内容。

## 发码与停用

仓库所有者在本仓库根目录使用已登录的 GitHub CLI 和 Node.js 24。命令直接更新 GitHub 上 main 的用量记录。发放、查询和停用均不改动永久受信名单。

| 操作 | 命令 |
| --- | --- |
| 生成一个码，额度 5 篇 | `node marketplace/issue.mjs issue` |
| 批量生成 10 个码，每码 5 篇 | `node marketplace/issue.mjs issue 10` |
| 查看编号、绑定账号、已用和剩余篇数 | `node marketplace/issue.mjs list` |
| 按公开编号停用某一码 | `node marketplace/issue.mjs revoke <编号>` |

每码单独保存在本机用户目录的 `.aimlab-market-codes/<编号>.txt`。先用 `list` 核对，再将对应的一个文件私下发给一人，切勿发送整个目录。首次绑定前持有原码的人都能用它。如果网络回执不明，先查编号，别重复发码。停用后该码不能再投稿，历史记录和已上架内容保留。

## 维护

- 所有者通过单独的提交维护 [trusted-authors.json](trusted-authors.json)。使用 GitHub 返回的数字账号 ID 和对应登录名，不能用显示名称或提交签名中的姓名。添加作者只授予投稿资格，不授予仓库写入、发版或自动合入权限。撤销作者时同步移除其市场目录，历史版本保留在 Git 中。
- 记账工作流仅从 main 加载脚本，核对 PR 作者与变更路径，按 GitHub 文件版本更新用量。审核时确认 Market submission quota 和 AIMatterLab tool market 两项检查均通过。发布工作流只允许仓库所有者从 main 部署。构建使用固定摘要的公开 MCP 包，在隔离工作区检查预览、登记、回读与导出，投稿中的程序不会作为检查步骤执行。
- 本地使用 Node.js 24，可运行 `node --test marketplace/policy.test.mjs marketplace/skill.test.mjs marketplace/credits.test.mjs`，再运行 `node marketplace/build.mjs <解压后的AIMatterLab目录> <新的输出目录>`。通过本机 HTTP 服务预览输出目录。
- 审阅提醒或撤回问题条目时，请提供工具名、版本及文档摘要。仓库所有者可以撤下条目，用户本地已登记的版本不会被远程修改。
