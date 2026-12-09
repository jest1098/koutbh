# Kout Bahrain — Supabase / Vercel

The existing premium interface and game engine are retained. Firebase is removed. Offline practice needs no backend configuration. Online play uses anonymous Supabase Auth, an Edge Function with server-side validation, and Realtime notifications. Full hands are stored in a private table; only the authenticated player's hand is returned. Updates use revision checks to prevent concurrent writes. The browser polls every five seconds as a fallback. Timeouts are triggered by connected clients; no background timer runs when everyone leaves.

## 1. Supabase
1. Create a Free project at https://supabase.com/dashboard.
2. In Authentication settings enable anonymous sign-ins. For a public launch, enable CAPTCHA and add the corresponding client integration before sharing widely; this starter does not include CAPTCHA.
3. Open SQL Editor, paste the entire `setup.sql` and run once on a fresh project.
4. Install Node.js and run from this project directory:
   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase functions deploy game --no-verify-jwt
   ```
   The function validates the user token itself using Auth getUser; do not remove this check. Supabase supplies the service role secret automatically. Never put that secret in public files.
5. In Project Settings / API (or Connect), copy the project URL and publishable or legacy anon key into `public/supabase-config.js`.

## 2. Vercel
Upload the contents of this folder to a GitHub repository, import it at https://vercel.com/new, choose Other framework, root directory `./`, output directory `public`, no build or install command. Deploy. No Vercel environment variables are required. Vercel Hobby is for eligible personal non-commercial use; stay within both providers' free quotas.

## 3. Play
Open the Vercel URL, enter a name, create a room and share its code with three friends. Each player must use a separate browser profile/device (anonymous identity is stored in the browser). The game begins at four players. Rejoin using the same browser and code. Leaving does not release a seat. Offline practice is independent of Supabase. To run locally: `python -m http.server 8000 --directory public`, then open http://localhost:8000.

## Testing and limitations
Run `node test.mjs` for engine simulations. Live Supabase and Vercel deployment must be tested by the owner. No independent security audit. Anonymous room creation can be abused; free quotas are not a guarantee of unlimited service. Inactive projects may pause. Old rooms are not automatically deleted; periodically delete stale rooms using the SQL editor (e.g. `delete from public.kout_rooms where updated_at < now() - interval '7 days';`). Existing engine behavior: random initial dealer, Joker always wins including when leading, net score target 31, bids 5–8 with double penalty, 30 second turns. No new game rule changes.
