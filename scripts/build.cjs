const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'build');
const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
if (process.env.VERCEL_ENV === 'production' && (!url || !key)) throw new Error('Production requires configured account authentication.');
if (!!url !== !!key) throw new Error('Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, or neither.');
if (url) {
  const address = new URL(url);
  if (address.protocol !== 'https:' || !address.hostname.endsWith('.supabase.co') || address.pathname !== '/') throw new Error('Use the HTTPS Supabase project base URL.');
  // Only the intentionally public publishable/anon key may ever enter frontend code.
  if (!key.startsWith('sb_publishable_')) throw new Error('Use a Supabase publishable key, never a secret/service-role key.');
}
fs.rmSync(out, {recursive:true,force:true});
fs.cpSync(path.join(root,'dist'),out,{recursive:true});
if (url) {
  fs.copyFileSync(path.join(root,'node_modules/@supabase/supabase-js/dist/umd/supabase.js'),path.join(out,'supabase.js'));
  fs.writeFileSync(path.join(out,'cloud-config.js'),'window.DEVLINGO_REQUIRE_AUTH = true;\nwindow.DEVLINGO_CONFIG = '+JSON.stringify({url,key})+';\n');
}
console.log('DevLingo build ready ('+(url?'account sync enabled':'offline-only')+').');
