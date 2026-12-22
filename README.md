# KASEEB

Static website + installable app (PWA). No server, no API keys.

## Files
```
kaseeb/
├── index.html              the page
├── manifest.webmanifest    app name and icons (install on phone)
├── sw.js                   lets the site install as an app
├── README.md
├── supabase.sql            run once in Supabase: tables, roles, security rules
└── assets/
    ├── css/style.css       all the design
    ├── js/config.js        YOUR SETTINGS: WhatsApp number, gold feed, signals
    ├── js/app.js           live prices, agent, chat, news
    └── icons/              logo icons for the app
```

## Upload to GitHub Pages
1. GitHub > New repository > name it `kaseeb` > Public > Create.
2. Add file > Upload files > drag in everything inside this folder (keep the `assets` folder as it is) > Commit.
3. Settings > Pages > Source: Deploy from a branch > Branch: main, folder: / (root) > Save.
4. After about a minute the site is live at `https://<your-username>.github.io/kaseeb/`

## Login: Hesham = Admin, Khaled = view only (Supabase, free)
1. supabase.com > New project (free plan). Wait until it's ready.
2. SQL Editor > New query > paste all of `supabase.sql` > Run.
3. Authentication > Users > Add user > Create new user:
   - Email `hesham@kaseeb.app`, type your password, tick Auto Confirm User.
   - Email `khaled@kaseeb.app`, type Khaled's password, tick Auto Confirm User.
   You type the passwords there yourself; they are never in the site's code.
4. SQL Editor: run only part 7 of `supabase.sql` again (the two `insert into public.profiles` lines) to give the roles.
5. Project Settings > API: copy Project URL and the anon public key into `assets/js/config.js` (SUPABASE_URL, SUPABASE_ANON_KEY), then upload the file again.
6. Sign in on the site with username `hesham` or `khaled` and the password.

What each one can do:
- Hesham (Admin): post recommendations, mark them hit target / hit stop / closed, delete them, send one to WhatsApp, and write the day's note.
- Khaled (View only): sees everything live, can't change anything. Supabase blocks changes on its server, so editing the code doesn't get around it.
- `LOCK_SITE: true` in config.js keeps the whole site behind the login. Set it to `false` to make the site public with login only for the desk.

## Install as an app
- Android / Chrome: the "Install the app" button on the site, or Chrome menu > Install app.
- iPhone: open the site in Safari > Share > Add to Home Screen.

## Add a recommendation
Open `assets/js/config.js`, copy the example line under `SIGNALS`, remove the `//` at its start, edit the numbers, and save (on GitHub: the pencil icon > Commit).

## Data sources
- Bitcoin: Binance public stream, every trade. Reconnects by itself; falls back to a 1-second update if the stream drops.
- Gold, charts, gold technical rating, news and economic calendar: TradingView widgets on the Vantage feed (VANTAGE:XAUUSD).
- Red breaking bar: Arabic Google News headlines on gold, Bitcoin and the dollar (via rss2json), refreshed every 2 minutes.
