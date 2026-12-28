# BotryScope

[简体中文上线指南](SETUP.zh-CN.md)

An internal, bilingual screening workspace for Botryosphaeriales. The uploader adds one sample ID and two photos. The reviewer records **Yes / No / Possibly**, an optional family for Yes or Possibly, and notes. The dashboard filters results and exports a real `.xlsx` workbook. Authorized users can sign in by clicking an emailed link; password sign-in remains available as a secondary option.

The six families and 32 genera in the expandable reference list were transcribed from [botryosphaeriales.org/outline.php](https://botryosphaeriales.org/outline.php). Check that page again when maintaining the taxonomy.

## Local setup

1. Create a Supabase project. In Authentication, create two users and disable public signups. Copy each user's UUID. Add the website URL to **Authentication → URL Configuration → Redirect URLs** for emailed sign-in links.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
3. In the SQL Editor, add the two users to the access list (replace the UUIDs):

   ```sql
   insert into public.members (id, role) values
     ('UPLOADER_USER_UUID', 'admin'),
     ('REVIEWER_USER_UUID', 'reviewer');
   ```

4. Copy `.env.example` to `.env` and add your project's URL and **publishable/anon** key. Never put a service role or secret key in `.env`.
5. Run:

   ```sh
   npm install
   npm run dev
   ```

The app uses a private Supabase Storage bucket. Photos are accessed using time-limited signed URLs. Review data is protected by row level security. The app code can be hosted on a static host, including GitHub Pages, while photos and records stay in Supabase. The Vite base path is relative so a repository subpath works.

## GitHub Pages deployment

The repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). In the repository settings:

1. Set **Pages → Build and deployment → Source** to **GitHub Actions**.
2. Push to `main` or start the **Deploy website to GitHub Pages** workflow manually. The workflow already contains the project's public URL and publishable key. These are public browser client values; access to photos and records is controlled by Supabase RLS.

The expected Pages URL for the supplied repository is `https://Danjie888.github.io/botry-identification/` after deployment is enabled. Login will work only after the SQL schema and both user accounts have been configured in Supabase.

The repository is currently private. GitHub Pages on private repositories requires a plan that supports it. The published Pages site itself is public, while the app's data remains protected by Supabase sign-in and RLS.

## Roles

- `admin`: uploads samples, views results, filters and exports.
- `reviewer`: views samples and photos, creates or edits assessments, filters and exports.

The family field appears only when the reviewer selects Yes or Possibly. It can remain blank when the family is uncertain. Selecting No clears the family. Latin family and genus names are the same in both interface languages.

## Data and backups

The Excel export includes the currently filtered sample IDs, decisions, families, notes, and review timestamps. It does **not** include the photos. Keep a separate backup of the Supabase database and Storage bucket, especially before changing providers or deleting the project.

