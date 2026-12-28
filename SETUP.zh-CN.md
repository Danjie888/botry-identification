# 上线配置

网站代码已经连接到指定的 Supabase 项目。照片保存在私有 Storage bucket 中；GitHub 只托管网站代码。

## 1. 配置 Supabase

1. 打开 [项目控制台](https://supabase.com/dashboard/project/osbssupaqsvmrovioclt)。
2. 在 **Authentication → Users** 中创建上传者账号。当前上传者 UID 已绑定为 `admin`。关闭面向公众的自行注册。按当前要求，暂不创建助理账号。
3. 数据库表、私有图片桶、访问规则、审核链接表和 Edge Function 已在当前项目配置完成；对应代码见 [`schema.sql`](supabase/schema.sql)、[`review_link.sql`](supabase/review_link.sql) 和 [`review-access`](supabase/functions/review-access/index.ts)。
4. 在 **Authentication → URL Configuration** 中，把 **Site URL** 设为 `https://danjie888.github.io/botry-identification/`，并在 **Redirect URLs** 中添加同一个完整地址。本地测试时也可加入 `http://localhost:5173/**`。

当前只有上传者需要登录。你可在网站的“助理审核链接”页面生成链接，私下发给助理；她打开链接即可查看照片、填写判断，不需要账号。任何拿到链接的人都有同样的访问能力，链接可以由你随时撤销。撤销后新请求立即被拒绝，之前打开的照片链接最多十分钟后失效。上传者邮件登录链接会跳回网站，因此仍须配置允许的跳转地址。

## 2. 发布到 GitHub Pages

将本项目文件提交到 `Danjie888/botry-identification` 仓库的 `main` 分支。**不要上传 `.env`、`node_modules` 或 `dist`**；这些路径已经写入 `.gitignore`。

在仓库 **Settings → Pages → Build and deployment** 中，将 Source 设为 **GitHub Actions**。仓库自带部署工作流，推送到 `main` 后会自动构建并发布。部署地址为 [botry-identification 网站](https://danjie888.github.io/botry-identification/)。

当前仓库已设为公开。GitHub Pages 仍需在 **Settings → Pages → Build and deployment → Source** 中首次选择 **GitHub Actions**；完成后再运行部署工作流。代码仓库和网站页面是公开的，照片仍存放在 Supabase 私有存储桶，样本记录由访问规则保护。

此地址在实际部署成功前不会显示本网站。网站能打开但无法登录时，优先检查第 1 步中的账号、`members` 表和 SQL 权限配置。

## 3. 使用

- 上传者：手动输入样本编号，上传两张 JPG、PNG、WebP 或 GIF 图片。
- 助理：打开你发的专属链接，选择“是／不是／可能是”，填写备注；选择“是”或“可能是”时，可以选择科或保留“暂无法判断到科”。
- 工作台：按结果和科筛选；导出的 Excel 包含当前筛选结果。

