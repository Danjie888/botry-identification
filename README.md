# BotryScope

[简体中文上线指南](SETUP.zh-CN.md)

An internal, bilingual screening workspace for Botryosphaeriales. The uploader adds one sample ID and two photos. The reviewer records **Yes / No / Possibly**, an optional family for Yes or Possibly, and notes. The dashboard filters results and exports a real `.xlsx` workbook. The uploader can sign in by clicking an emailed link; password sign-in remains available as a secondary option. The assistant uses a revocable review link and needs no account.

The six families and 32 genera in the expandable reference list were transcribed from [botryosphaeriales.org/outline.php](https://botryosphaeriales.org/outline.php). Check that page again when maintaining the taxonomy.

## Local setup

1. Create a Supabase project. In Authentication, create an uploader user and disable public signups. Set **Authentication → URL Configuration → Site URL** to `https://danjie888.github.io/botry-identification/` and add that exact URL to **Redirect URLs** for emailed uploader sign-in links. The assistant does not need a Supabase Auth user.
2. Run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/review_link.sql`](supabase/review_link.sql) in the Supabase SQL Editor. Deploy [`supabase/functions/review-access/index.ts`](supabase/functions/review-access/index.ts) as an Edge Function named `review-access` with JWT verification off; the function authenticates every request itself. All three have already been applied to the connected project.
3. In the SQL Editor, add the uploader to the access list (replace the UUID). This has already been done in the connected project:

   ```sql
   insert into public.members (id, role) values
     ('UPLOADER_USER_UUID', 'admin');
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

The Pages URL for the supplied repository is `https://danjie888.github.io/botry-identification/`. Uploader login works after the SQL schema, uploader membership, and redirect URL have been configured in Supabase. The uploader can generate a review link after signing in.

The repository is public. GitHub Pages still needs **Settings → Pages → Build and deployment → Source → GitHub Actions** enabled once before this workflow can publish. The published Pages site is public, while photos and records remain protected by Supabase sign-in, private Storage, the review-link checks, and RLS.

## Roles

- `admin`: uploads samples, views results, filters and exports.
- Assistant link holder: views samples and photos, creates or edits assessments, and filters the sample list. The uploader can generate or revoke the link from the site. Anyone holding the link can use it, so share it privately. Revocation blocks new requests; previously issued photo URLs expire within ten minutes.

The family field appears only when the assistant selects Yes or Possibly. It can remain blank when the family is uncertain. Selecting No clears the family. Latin family and genus names are the same in both interface languages.

## Data and backups

The Excel export includes the currently filtered sample IDs, decisions, families, notes, and review timestamps. It does **not** include the photos. Keep a separate backup of the Supabase database and Storage bucket, especially before changing providers or deleting the project.

