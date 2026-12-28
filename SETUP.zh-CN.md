# 上线配置

网站代码已经连接到指定的 Supabase 项目。照片保存在私有 Storage bucket 中；GitHub 只托管网站代码。

## 1. 配置 Supabase

1. 打开 [项目控制台](https://supabase.com/dashboard/project/osbssupaqsvmrovioclt)。
2. 在 **Authentication → Users** 中创建两个账号：一个给上传者，一个给科研助理。关闭面向公众的自行注册。记录两个账号的 **User UID**。助理只需使用自己的邮箱点登录链接，不需要记住密码。
3. 打开 **SQL Editor**，一次性执行 [`supabase/schema.sql`](supabase/schema.sql) 的全部内容。脚本会建立三张表、私有图片存储桶以及访问规则。
4. 在 SQL Editor 再执行下面的语句，将占位符换成两个 User UID：

   ```sql
   insert into public.members (id, role) values
     ('上传者的-User-UID', 'admin'),
     ('助理的-User-UID', 'reviewer');
   ```

5. 在 **Authentication → URL Configuration** 中，把网站地址 `https://Danjie888.github.io/botry-identification/` 加入允许的 **Redirect URLs**。本地测试时也可加入 `http://localhost:5173/**`。

两个账号都能查看样本；只有 `admin` 可以上传，只有 `reviewer` 可以填写或修改判断。登录邮件中的链接会跳回网站，因此必须配置允许的跳转地址。

## 2. 发布到 GitHub Pages

将本项目文件提交到 `Danjie888/botry-identification` 仓库的 `main` 分支。**不要上传 `.env`、`node_modules` 或 `dist`**；这些路径已经写入 `.gitignore`。

在仓库 **Settings → Pages → Build and deployment** 中，将 Source 设为 **GitHub Actions**。仓库自带部署工作流，推送到 `main` 后会自动构建并发布。部署成功后，预期地址为 [botry-identification 网站](https://Danjie888.github.io/botry-identification/)。

当前仓库是私有仓库。若 GitHub 账号使用免费个人方案，GitHub Pages 不能直接从私有仓库发布；需要改用支持私有仓库的方案，或另选静态网站托管服务。请不要为了上线仓促将仓库改为公开。

此地址在实际部署成功前不会显示本网站。网站能打开但无法登录时，优先检查第 1 步中的账号、`members` 表和 SQL 权限配置。

## 3. 使用

- 上传者：手动输入样本编号，上传两张 JPG、PNG、WebP 或 GIF 图片。
- 助理：选择“是／不是／可能是”，填写备注；选择“是”或“可能是”时，可以选择科或保留“暂无法判断到科”。
- 工作台：按结果和科筛选；导出的 Excel 包含当前筛选结果。

