# 3 Reasons Why the Family Prays

A scene-core cousin scrapbook starter.

## Run the site locally
1. Unzip this folder.
2. Open `index.html` in a browser, or use VS Code + Live Server.
3. The site works in local demo mode immediately. Photos and lore are stored in that browser only.

## Turn on shared online posts and photos (Supabase)
This starter uses Supabase Auth, a Postgres table, and Supabase Storage for shared photo/lore posts.

1. Create a project at https://supabase.com/
2. In Supabase, open Project Settings > API. Copy the Project URL and anon/public key.
3. Paste them into `config.js`. Do NOT use the service_role key.
4. Open SQL Editor and run the contents of `supabase.sql`.
5. In Storage, create a bucket named `trio-photos` and mark it Public. The SQL file adds authenticated upload/delete policies.
6. In Authentication > Providers, enable Email. Each cousin can create their own account using the COUSIN LOGIN panel on the website. If email confirmation is enabled, confirm the email before signing in.
7. Host the folder on a static host (for example Netlify, Cloudflare Pages, or GitHub Pages). All three cousins visit the same hosted URL and sign in.

Important:
- Supabase shared mode syncs scrapbook photos and lore. Guestbook and audio player are not cloud-synced in this starter.
- Music is selected from the current device and plays locally; it is not uploaded.
- The sample profiles are editable directly in `index.html`.
- Current delete policy lets each account delete only its own posts/photos. If you want everyone to moderate everything, policies need to be adjusted deliberately.
- Public photo URLs mean anyone who obtains a photo URL may view that image. Do not upload private photos.
- Keep the Supabase anon key in `config.js` only; never expose a service_role key.
