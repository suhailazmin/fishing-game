# Set up accounts

Players can log in with Google and save their game online. This uses [Supabase](https://supabase.com). Until these steps are done, the login buttons stay hidden and everyone plays as a guest.

You need a Supabase account and a Google account.

## 1. Make the Supabase project

1. In Supabase, make a new project. Pick a region close to your players, such as Singapore. Keep the database password somewhere safe. The game does not need it.
2. Open **SQL Editor**, paste everything from [supabase/setup.sql](../supabase/setup.sql) and press **Run**.
3. Open **Settings > API Keys** and copy the **publishable key** (`sb_publishable_...`). Copy the project's address too (`https://something.supabase.co`), shown under **Connect**.

Never use or share the **secret** key. It opens every player's save.

## 2. Make the Google login

1. In the [Google Cloud Console](https://console.cloud.google.com/auth/overview), make a project and fill in the app name (Fishing Life) and your contact email.
2. Under **Branding**, add the game's address and its privacy page: `https://suhailazmin.github.io/fishing-game/privacy.html`
3. Under **Clients**, make a client of the type **Web application**.
   - Authorized JavaScript origins: `https://suhailazmin.github.io` and `http://localhost:5173`
   - Authorized redirect URIs: `https://suhailazmin.github.io/fishing-game/` and `http://localhost:5173/`, both with the `/` at the end
4. Copy the **Client ID** and **Client secret**.
5. Under **Audience**, press **Publish app**. Before that, only the test users you list can log in.

## 3. Connect the two

In Supabase:

1. Open **Authentication > Sign In / Providers > Google**. Switch it on, paste the Client ID and Client secret, and save.
2. Open **Authentication > URL Configuration**.
   - Site URL: `https://suhailazmin.github.io/fishing-game/`
   - Redirect URLs: `https://suhailazmin.github.io/fishing-game/` and `http://localhost:5173/`

The Client secret belongs only in Supabase. Never put it in this project.

## 4. Switch it on

Fill in these lines in `.env`:

```
VITE_SUPABASE_URL=https://something.supabase.co
VITE_SUPABASE_KEY=sb_publishable_...
VITE_GOOGLE_CLIENT_ID=....apps.googleusercontent.com
```

All of them are public, so they can be in Git. To try them only on your own computer first, put the same lines in a new file called `.env.local`. Git ignores that file.

Restart `npm run dev`, then log in at http://localhost:5173.

## Good to know

- Google sends players straight back to the game, and the game passes Google's answer to Supabase. That is why Google's page shows the game's address and not Supabase's. It shows the name "Fishing Life" only after Google has verified the app (**Branding** in the Google Cloud Console).
- Free Supabase projects can be paused when nobody uses them for a while. Players can still play, and saving online goes on once you start the project again.
- Google does not allow its login inside the browsers of some chat apps. Players then need to open the link in Chrome or Safari.
