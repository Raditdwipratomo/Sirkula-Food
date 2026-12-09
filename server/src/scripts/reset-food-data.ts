import { getSupabaseAdmin } from '../config/supabase.js';

/**
 * Urutan penghapusan yang aman terhadap foreign key constraint:
 * 1. waste_actions (merujuk ke waste_logs)
 * 2. waste_logs (merujuk ke menus dengan ON DELETE RESTRICT)
 * 3. ai_recommendations
 * 4. menus
 *
 * Tabel auth.users, public.profiles, dan public.organizations TIDAK disentuh.
 */
const FOOD_TABLES = [
  'waste_actions',
  'waste_logs',
  'ai_recommendations',
  'menus',
] as const;

async function resetFoodData(): Promise<void> {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_PROD_RESET !== 'true'
  ) {
    throw new Error(
      'Reset data makanan diblokir saat NODE_ENV=production. Set ALLOW_PROD_RESET=true jika memang disengaja.'
    );
  }

  const supabase = getSupabaseAdmin();

  console.log('🧹 Memulai reset tabel data makanan (akun user & organisasi tetap utuh)...');

  for (const table of FOOD_TABLES) {
    const { data, error } = await supabase
      .from(table)
      .delete()
      .not('id', 'is', null)
      .select('id');

    if (error) {
      throw new Error(`Gagal menghapus isi tabel ${table}: ${error.message}`);
    }

    const { count, error: countErr } = await supabase
      .from(table)
      .select('id', { count: 'exact', head: true });

    if (countErr) {
      throw new Error(`Gagal memverifikasi tabel ${table}: ${countErr.message}`);
    }

    if ((count ?? 0) !== 0) {
      throw new Error(
        `Verifikasi gagal: tabel ${table} masih menyisakan ${count} baris.`
      );
    }

    console.log(`  ✓ ${table}: ${data?.length ?? 0} baris dihapus (sisa: 0)`);
  }

  const [profilesRes, orgsRes, authRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('organizations').select('id', { count: 'exact', head: true }),
    supabase.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  if (profilesRes.error) throw new Error(profilesRes.error.message);
  if (orgsRes.error) throw new Error(orgsRes.error.message);
  if (authRes.error) throw new Error(authRes.error.message);

  console.log('\n✅ Reset data makanan selesai!');
  console.log('----------------------------------------------------');
  console.log(`auth.users    : ${authRes.data?.users.length ?? 0} akun (tetap utuh)`);
  console.log(`profiles      : ${profilesRes.count ?? 0} profil (tetap utuh)`);
  console.log(`organizations : ${orgsRes.count ?? 0} organisasi (tetap utuh)`);
  console.log('menus / waste_logs / waste_actions / ai_recommendations : 0 baris');
  console.log('----------------------------------------------------');
}

resetFoodData().catch((err) => {
  console.error('❌ Reset data makanan gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
