import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase.js';
import {
  getCircularRecommendation,
  validateWasteActionSafety,
  type ConditionStatus,
  type LeftoverSource,
  type PathwayType,
  type WasteProfile,
} from '../domain/circular-rules.js';

type WasteReason =
  | 'produksi_berlebih'
  | 'porsi_terlalu_besar'
  | 'selera_rendah'
  | 'rasa_menu_tidak_sesuai'
  | 'lainnya';

type WeightMethod = 'timbang' | 'perkiraan';

interface MenuSeedDef {
  key: string;
  name: string;
  category: string;
  waste_profile: WasteProfile;
  is_active: boolean;
}

interface ActionSeedDef {
  action_type: PathwayType;
  weight_g: number;
  partner_or_target: string;
  hoursAfterLog: number;
  notes: string;
}

interface LogSeedDef {
  index: number;
  menuKey: string;
  daysAgo: number;
  hourWib: number;
  minuteWib: number;
  prepared_portions: number;
  served_portions: number;
  leftover_weight_g: number;
  weight_method: WeightMethod;
  leftover_source: LeftoverSource;
  condition_status: ConditionStatus;
  reason: WasteReason;
  notes: string;
  actions: ActionSeedDef[];
}

const DEFAULT_TARGET_EMAIL = 'jatidumb@gmail.com';
const SIMULATION_PREFIX = '[DATA SIMULASI]';

/**
 * 9 menu makanan & bahan dapur harian Indonesia yang realistis
 * untuk 10 catatan sisa makanan akun Jati Ismoyo.
 */
const JATI_MENUS: MenuSeedDef[] = [
  {
    key: 'nasi_putih',
    name: 'Nasi putih',
    category: 'Pokok',
    waste_profile: 'karbohidrat',
    is_active: true,
  },
  {
    key: 'sayur_lodeh',
    name: 'Sayur lodeh labu siam',
    category: 'Berkuah',
    waste_profile: 'berkuah_berminyak',
    is_active: true,
  },
  {
    key: 'kulit_buah',
    name: 'Kulit pisang, jeruk & pepaya',
    category: 'Buah',
    waste_profile: 'buah_kulit',
    is_active: true,
  },
  {
    key: 'nasi_goreng',
    name: 'Nasi goreng spesial',
    category: 'Pokok & lauk',
    waste_profile: 'campuran',
    is_active: true,
  },
  {
    key: 'tempe_tahu_bacem',
    name: 'Tempe & tahu bacem',
    category: 'Lauk',
    waste_profile: 'campuran',
    is_active: true,
  },
  {
    key: 'ayam_goreng',
    name: 'Ayam goreng serundeng',
    category: 'Lauk',
    waste_profile: 'protein_hewani',
    is_active: true,
  },
  {
    key: 'ampas_sayur_kopi',
    name: 'Potongan sayur & ampas kopi',
    category: 'Ampas dapur',
    waste_profile: 'sayuran_serat',
    is_active: true,
  },
  {
    key: 'sayur_sop',
    name: 'Sayur sop wortel & kentang',
    category: 'Sayur',
    waste_profile: 'sayuran_serat',
    is_active: true,
  },
  {
    key: 'ikan_balado',
    name: 'Ikan kembung balado',
    category: 'Lauk',
    waste_profile: 'protein_hewani',
    is_active: true,
  },
];

/**
 * 10 catatan sisa makanan realistis (rentang 10 hari terakhir, skala dapur harian 2–4 porsi):
 * - Total sisa: 2.645 g (2,65 kg) — rata-rata ~265 g per catatan.
 * - Mencakup semua 3 sumber sisa, 3 kondisi, 5 penyebab, dan 7 jalur pengolahan sirkular.
 * - 2 catatan terbaru sengaja belum ditangani (1 layak konsumsi & 1 non-konsumsi)
 *   agar kedua tab di halaman Pengelolaan Limbah langsung bisa dicoba.
 */
const JATI_LOGS: LogSeedDef[] = [
  {
    index: 1,
    menuKey: 'nasi_putih',
    daysAgo: 9,
    hourWib: 19,
    minuteWib: 45,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 340,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'produksi_berlebih',
    notes: 'Sisa nasi putih mengering di pinggir rice cooker setelah makan malam, belum basi dan tanpa bumbu pedas.',
    actions: [
      {
        action_type: 'pakan_ternak',
        weight_g: 340,
        partner_or_target: 'Peternak ayam kampung & lele Pak Slamet',
        hoursAfterLog: 12,
        notes: 'Diserahkan pagi hari dalam wadah kering tanpa campuran kuah.',
      },
    ],
  },
  {
    index: 2,
    menuKey: 'sayur_lodeh',
    daysAgo: 8,
    hourWib: 13,
    minuteWib: 30,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 430,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'basi_fermentasi',
    reason: 'selera_rendah',
    notes: 'Sisa sayur lodeh bersantan lupa dimasukkan kulkas sejak semalam hingga mulai berbau asam.',
    actions: [
      {
        action_type: 'buang_prosedur',
        weight_g: 430,
        partner_or_target: 'Biodigester Biogas Bank Sampah RW 03',
        hoursAfterLog: 4,
        notes: 'Disalurkan ke tangki biodigester biogas karena kuah santan sudah asam dan berminyak.',
      },
    ],
  },
  {
    index: 3,
    menuKey: 'kulit_buah',
    daysAgo: 6,
    hourWib: 8,
    minuteWib: 30,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 285,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Kulit kupasan jeruk, pisang, dan pepaya segar bebas minyak hasil persiapan buah pagi.',
    actions: [
      {
        action_type: 'pupuk_cair_ecoenzyme',
        weight_g: 285,
        partner_or_target: 'Galon Fermentasi Eco-Enzyme Rumah',
        hoursAfterLog: 2,
        notes: 'Dicacah kecil lalu difermentasi bersama molase dan air (rasio 3:1:10).',
      },
    ],
  },
  {
    index: 4,
    menuKey: 'nasi_goreng',
    daysAgo: 5,
    hourWib: 20,
    minuteWib: 10,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 210,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Porsi nasi goreng pesan antar terlalu besar, tersisa campuran nasi, telur, dan acar di piring.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 210,
        partner_or_target: 'Unit Biopond Maggot BSF Komunitas',
        hoursAfterLog: 12,
        notes: 'Sisa piring berminyak dan berbumbu diarahkan ke biopond maggot BSF.',
      },
    ],
  },
  {
    index: 5,
    menuKey: 'tempe_tahu_bacem',
    daysAgo: 4,
    hourWib: 13,
    minuteWib: 15,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 260,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Dua porsi tempe & tahu bacem masih utuh di wadah tertutup bersih dapur, belum tersaji ke meja.',
    actions: [
      {
        action_type: 'donasi_aman',
        weight_g: 260,
        partner_or_target: 'Tetangga & pos ronda RT 05',
        hoursAfterLog: 2,
        notes: 'Dikemas rapi dalam kotak food-grade selagi hangat dan higienis.',
      },
    ],
  },
  {
    index: 6,
    menuKey: 'ayam_goreng',
    daysAgo: 3,
    hourWib: 19,
    minuteWib: 50,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 175,
    weight_method: 'timbang',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa potongan daging & serundeng ayam goreng di piring makan malam (tulang keras sudah dipisah).',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 175,
        partner_or_target: 'Unit Biopond Maggot BSF Komunitas',
        hoursAfterLog: 12,
        notes: 'Tulang keras dipisahkan terlebih dahulu sebelum masuk media maggot BSF.',
      },
    ],
  },
  {
    index: 7,
    menuKey: 'ampas_sayur_kopi',
    daysAgo: 2,
    hourWib: 18,
    minuteWib: 20,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 165,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Bonggol sawi, kulit wortel, tangkai bayam tua, dan ampas kopi tubruk harian bebas minyak.',
    actions: [
      {
        action_type: 'pupuk_kompos',
        weight_g: 165,
        partner_or_target: 'Komposter Takakura Rumah',
        hoursAfterLog: 2,
        notes: 'Dicacah kecil lalu dicampur sekam di keranjang kompos Takakura.',
      },
    ],
  },
  {
    index: 8,
    menuKey: 'sayur_sop',
    daysAgo: 2,
    hourWib: 13,
    minuteWib: 40,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 310,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Sisa sayur sop wortel & kentang masih bersih di panci terpisah, belum disentuh sendok saji.',
    actions: [
      {
        action_type: 'recycle_dapur',
        weight_g: 310,
        partner_or_target: 'Dapur Rumah (olahan kaldu & sup malam)',
        hoursAfterLog: 5,
        notes: 'Disimpan di chiller suhu <4°C lalu diolah ulang untuk makan malam.',
      },
    ],
  },
  {
    index: 9,
    menuKey: 'ikan_balado',
    daysAgo: 1,
    hourWib: 20,
    minuteWib: 5,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 180,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'rasa_menu_tidak_sesuai',
    notes: 'Bumbu balado ikan kembung terlalu pedas sehingga sebagian tidak habis di piring (menunggu penanganan).',
    actions: [],
  },
  {
    index: 10,
    menuKey: 'nasi_putih',
    daysAgo: 0,
    hourWib: 8,
    minuteWib: 15,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 290,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Kelebihan 2 porsi nasi putih masih hangat & bersih di rice cooker pagi ini (siap donasi/recycle dapur).',
    actions: [],
  },
];

function jakartaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function buildPastJakartaIso(daysAgo: number, hourWib: number, minuteWib: number): string {
  const now = new Date();
  const baseDay = new Date(now.getTime() - daysAgo * 86_400_000);
  const dateKey = jakartaDateKey(baseDay);
  const hh = String(hourWib).padStart(2, '0');
  const mm = String(minuteWib).padStart(2, '0');
  const candidate = new Date(`${dateKey}T${hh}:${mm}:00+07:00`);

  const safeCutoff = new Date(now.getTime() - 15 * 60_000);
  if (candidate.getTime() > safeCutoff.getTime()) {
    return safeCutoff.toISOString();
  }
  return candidate.toISOString();
}

function buildActionIso(logIso: string, hoursAfterLog: number): string {
  const logDate = new Date(logIso);
  const candidate = new Date(logDate.getTime() + hoursAfterLog * 3_600_000);
  const safeCutoff = new Date(Date.now() - 5 * 60_000);
  if (candidate.getTime() > safeCutoff.getTime()) {
    return safeCutoff.toISOString();
  }
  return candidate.toISOString();
}

function parseTargetEmail(): string {
  const emailArg = process.argv.find((arg) => arg.startsWith('--email='));
  if (emailArg) {
    const val = emailArg.slice('--email='.length).trim().toLowerCase();
    if (val) return val;
  }
  return DEFAULT_TARGET_EMAIL;
}

async function runSeedJati(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error(
      'Seeder diblokir saat NODE_ENV=production. Jalankan dengan ALLOW_PROD_SEED=true jika memang disengaja.'
    );
  }

  const targetEmail = parseTargetEmail();
  const supabase = getSupabaseAdmin();

  console.log(`🌱 Menyiapkan seeder 10 row realistis untuk akun: ${targetEmail}`);

  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers({
    perPage: 1000,
  });
  if (listErr) {
    throw new Error(`Gagal membaca daftar user Supabase Auth: ${listErr.message}`);
  }

  const authUser = userList?.users.find(
    (u) => u.email?.toLowerCase() === targetEmail
  );
  if (!authUser) {
    throw new Error(`Akun "${targetEmail}" tidak ditemukan di Supabase Auth.`);
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, organization_id, full_name, role, is_active')
    .eq('id', authUser.id)
    .single();

  if (profErr || !profile) {
    throw new Error(
      `Profil "${targetEmail}" tidak ditemukan di public.profiles: ${profErr?.message ?? 'kosong'}`
    );
  }

  const orgId = profile.organization_id as string;
  console.log(
    `👤 Akun ditemukan: ${profile.full_name} (${targetEmail}) | Role: ${profile.role} | Org: ${orgId}`
  );

  // 1. Upsert 9 menu realistis di organisasi Jati
  const { data: upsertedMenus, error: menuErr } = await supabase
    .from('menus')
    .upsert(
      JATI_MENUS.map((m) => ({
        organization_id: orgId,
        name: m.name,
        category: m.category,
        waste_profile: m.waste_profile,
        is_active: m.is_active,
      })),
      { onConflict: 'organization_id,name' }
    )
    .select('id, name, waste_profile');

  if (menuErr || !upsertedMenus) {
    throw new Error(`Gagal upsert menu: ${menuErr?.message ?? 'unknown'}`);
  }

  const menuByKey = new Map<string, { id: string; waste_profile: WasteProfile }>();
  for (const def of JATI_MENUS) {
    const matched = upsertedMenus.find(
      (row) => row.name.toLowerCase() === def.name.toLowerCase()
    );
    if (!matched) throw new Error(`Menu "${def.name}" tidak ditemukan setelah upsert.`);
    menuByKey.set(def.key, {
      id: matched.id as string,
      waste_profile: matched.waste_profile as WasteProfile,
    });
  }

  // 2. Bersihkan hanya log [DATA SIMULASI] sebelumnya milik Jati agar idempotent
  const { data: oldSimLogs, error: oldSimErr } = await supabase
    .from('waste_logs')
    .select('id')
    .eq('recorded_by', authUser.id)
    .like('notes', `${SIMULATION_PREFIX}%`);

  if (oldSimErr) {
    throw new Error(`Gagal memeriksa log simulasi lama: ${oldSimErr.message}`);
  }

  const oldIds = (oldSimLogs ?? []).map((r) => r.id as string);
  if (oldIds.length > 0) {
    const { error: delErr } = await supabase.from('waste_logs').delete().in('id', oldIds);
    if (delErr) throw new Error(`Gagal menghapus log simulasi lama: ${delErr.message}`);
    console.log(`🧹 Membersihkan ${oldIds.length} log simulasi lama milik ${targetEmail}.`);
  }

  // 3. Validasi seluruh 10 row terhadap aturan keamanan pangan & rekomendasi deterministik
  const prepared: Array<{
    id: string;
    payload: Record<string, unknown>;
    actions: Array<{
      recommended_pathway: PathwayType;
      action_type: PathwayType;
      weight_g: number;
      partner_or_target: string;
      action_date: string;
      notes: string;
    }>;
  }> = [];

  let totalLeftoverG = 0;
  let totalHandledG = 0;

  for (const def of JATI_LOGS) {
    const menu = menuByKey.get(def.menuKey);
    if (!menu) throw new Error(`menuKey tidak dikenal: ${def.menuKey}`);

    if (def.served_portions > def.prepared_portions) {
      throw new Error(`Log #${def.index}: served_portions melebihi prepared_portions.`);
    }
    if (def.leftover_source !== 'belum_disajikan' && def.condition_status === 'layak_konsumsi') {
      throw new Error(`Log #${def.index}: melanggar aturan keamanan pangan.`);
    }

    const rec = getCircularRecommendation({
      leftoverSource: def.leftover_source,
      conditionStatus: def.condition_status,
      wasteProfile: menu.waste_profile,
    });

    const recordedAt = buildPastJakartaIso(def.daysAgo, def.hourWib, def.minuteWib);
    let handledSoFar = 0;
    const validatedActions = [];

    for (const act of def.actions) {
      const safety = validateWasteActionSafety({
        leftoverSource: def.leftover_source,
        conditionStatus: def.condition_status,
        leftoverWeightG: def.leftover_weight_g,
        alreadyHandledWeightG: handledSoFar,
        actionType: act.action_type,
        actionWeightG: act.weight_g,
      });
      if (!safety.valid) {
        throw new Error(`Log #${def.index} action invalid: ${safety.error}`);
      }

      handledSoFar += act.weight_g;
      validatedActions.push({
        recommended_pathway: rec.primaryPathway,
        action_type: act.action_type,
        weight_g: act.weight_g,
        partner_or_target: act.partner_or_target,
        action_date: buildActionIso(recordedAt, act.hoursAfterLog),
        notes: `${SIMULATION_PREFIX} ${act.notes}`,
      });
    }

    totalLeftoverG += def.leftover_weight_g;
    totalHandledG += handledSoFar;

    const logId = crypto.randomUUID();
    prepared.push({
      id: logId,
      payload: {
        id: logId,
        organization_id: orgId,
        menu_id: menu.id,
        recorded_by: authUser.id,
        recorded_at: recordedAt,
        prepared_portions: def.prepared_portions,
        served_portions: def.served_portions,
        leftover_weight_g: def.leftover_weight_g,
        weight_method: def.weight_method,
        leftover_source: def.leftover_source,
        condition_status: def.condition_status,
        reason: def.reason,
        notes: `${SIMULATION_PREFIX} ${def.notes}`,
      },
      actions: validatedActions,
    });
  }

  // 4. Insert 10 waste_logs lalu 8 waste_actions
  const { data: insertedLogs, error: logsErr } = await supabase
    .from('waste_logs')
    .insert(prepared.map((p) => p.payload))
    .select('id');

  if (logsErr || !insertedLogs || insertedLogs.length !== prepared.length) {
    throw new Error(`Gagal insert waste_logs: ${logsErr?.message ?? 'jumlah baris tidak cocok'}`);
  }

  const actionsPayload = prepared.flatMap((item) =>
    item.actions.map((act) => ({
      organization_id: orgId,
      waste_log_id: item.id,
      recorded_by: authUser.id,
      ...act,
    }))
  );

  if (actionsPayload.length > 0) {
    const { error: actErr } = await supabase.from('waste_actions').insert(actionsPayload);
    if (actErr) throw new Error(`Gagal insert waste_actions: ${actErr.message}`);
  }

  console.log('\n✅ Seeder 10 row realistis untuk Jati selesai!');
  console.log('------------------------------------------------------------');
  console.log(`Akun            : ${profile.full_name} <${targetEmail}>`);
  console.log(`Menu            : ${menuByKey.size} menu harian realistis`);
  console.log(`Catatan limbah  : ${insertedLogs.length} baris (rentang 10 hari terakhir)`);
  console.log(`Tindakan olah   : ${actionsPayload.length} tindakan (mencakup semua 7 jalur)`);
  console.log(`Total sisa      : ${(totalLeftoverG / 1000).toFixed(2)} kg (${totalLeftoverG} g)`);
  console.log(`Sudah ditangani : ${(totalHandledG / 1000).toFixed(2)} kg (${Math.round((totalHandledG / totalLeftoverG) * 100)}%)`);
  console.log(`Belum ditangani : ${((totalLeftoverG - totalHandledG) / 1000).toFixed(2)} kg (2 catatan siap uji di /app/limbah)`);
  console.log('------------------------------------------------------------');
}

runSeedJati().catch((err) => {
  console.error('❌ Seeder Jati gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
