// Run this ONCE locally via Node (never expose SUPABASE_SECRET_KEY or ADMIN_PASSWORD to frontend):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/setup-admin.mjs

import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

if (!url || !secretKey || !adminEmail || !adminPassword) {
  console.error('Missing required env vars: SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD');
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === adminEmail.toLowerCase());

  if (!user) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { name: 'Store Admin' },
    });
    if (createErr) throw createErr;
    user = created.user;
  }

  const { error: roleErr } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        email: adminEmail.toLowerCase(),
        name: 'Store Admin',
        role: 'admin',
      },
      { onConflict: 'id' }
    );

  if (roleErr) throw roleErr;
  console.log('Admin account provisioned safely.');
}

run().catch((err) => {
  console.error('Admin setup failed:', err.message);
  process.exit(1);
});
