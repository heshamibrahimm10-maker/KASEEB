/* KASEEB settings: the only file you need to edit. */
window.KASEEB_CONFIG = {
  // WhatsApp number in international format, no + or spaces
  WA: '201117630600',

  // Gold feed on TradingView. 'VANTAGE:XAUUSD' matches Vantage MT5. Backup: 'OANDA:XAUUSD'
  GOLD: 'VANTAGE:XAUUSD',
  GOLD_NAME: 'Vantage',

  // Login (Supabase). Paste the two values from Supabase > Project Settings > API.
  // Both are safe to publish: what each user can see or change is enforced by Supabase itself.
  SUPABASE_URL: '',        // e.g. 'https://abcdxyz.supabase.co'
  SUPABASE_ANON_KEY: '',   // the long "anon public" key

  // true = the whole site needs a login (only you and Khaled). false = public site, login only for the desk.
  LOCK_SITE: true,

  // Usernames map to the emails you create in Supabase: hesham -> hesham@kaseeb.app
  LOGIN_DOMAIN: 'kaseeb.app',

  // Backup recommendations shown only when Supabase isn't set up yet.
  SIGNALS: [
    // {asset: 'XAU/USD', side: 'شراء', entry: '4310', sl: '4296', tp: '4340', time: '22 ديسمبر 10:30'},
  ]
};
