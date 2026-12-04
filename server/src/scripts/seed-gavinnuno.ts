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

const DEFAULT_TARGET_EMAIL = 'gavinnuno@gmail.com';
const SIMULATION_PREFIX = '[DATA SIMULASI]';

/**
 * Daftar menu harian rumah tangga / dapur Indonesia yang realistis,
 * lengkap dengan klasifikasi waste_profile yang akurat secara biologis & kuliner.
 */
const REALISTIC_MENUS: MenuSeedDef[] = [
  {
    key: 'nasi_putih',
    name: 'Nasi putih',
    category: 'Pokok',
    waste_profile: 'karbohidrat',
    is_active: true,
  },
  {
    key: 'roti_tawar',
    name: 'Roti tawar gandum',
    category: 'Pokok',
    waste_profile: 'karbohidrat',
    is_active: true,
  },
  {
    key: 'sayur_sop',
    name: 'Sayur sop wortel & buncis',
    category: 'Sayur',
    waste_profile: 'sayuran_serat',
    is_active: true,
  },
  {
    key: 'tumis_kangkung',
    name: 'Tumis kangkung bawang putih',
    category: 'Sayur',
    waste_profile: 'sayuran_serat',
    is_active: true,
  },
  {
    key: 'ampas_dapur',
    name: 'Potongan sayur & ampas dapur',
    category: 'Ampas dapur',
    waste_profile: 'sayuran_serat',
    is_active: true,
  },
  {
    key: 'ayam_goreng',
    name: 'Ayam goreng lengkuas',
    category: 'Lauk',
    waste_profile: 'protein_hewani',
    is_active: true,
  },
  {
    key: 'ikan_balado',
    name: 'Ikan kembung balado',
    category: 'Lauk',
    waste_profile: 'protein_hewani',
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
    key: 'buah_potong',
    name: 'Semangka & melon potong',
    category: 'Buah',
    waste_profile: 'buah_kulit',
    is_active: true,
  },
  {
    key: 'sayur_lodeh',
    name: 'Sayur lodeh santan',
    category: 'Berkuah',
    waste_profile: 'berkuah_berminyak',
    is_active: true,
  },
  {
    key: 'soto_ayam',
    name: 'Soto ayam bening',
    category: 'Berkuah',
    waste_profile: 'berkuah_berminyak',
    is_active: true,
  },
  {
    key: 'tahu_tempe_orek',
    name: 'Tahu & tempe orek',
    category: 'Lauk',
    waste_profile: 'campuran',
    is_active: true,
  },
  {
    key: 'nasi_goreng',
    name: 'Nasi goreng kampung',
    category: 'Pokok & lauk',
    waste_profile: 'campuran',
    is_active: true,
  },
];

/**
 * 24 catatan sisa makanan realistis selama 14 hari terakhir (skala dapur rumah / kos 2-4 porsi).
 * - Minggu 1 (H-13 s.d. H-7): timbulan sedikit lebih tinggi (~4,4 kg) sebelum penyesuaian porsi.
 * - Minggu 2 (H-6 s.d. H-0): tren mulai menurun (~2,9 kg) seiring perbaikan porsi & penyimpanan.
 * - 3 catatan terbaru sengaja dibiarkan belum ditangani (1 layak konsumsi, 2 non-konsumsi)
 *   agar kedua tab di halaman Pengelolaan Limbah langsung bisa diuji.
 */
const REALISTIC_LOGS: LogSeedDef[] = [
  // ==================== MINGGU 1 (H-13 s.d. H-7) ====================
  {
    index: 1,
    menuKey: 'nasi_putih',
    daysAgo: 13,
    hourWib: 20,
    minuteWib: 15,
    prepared_portions: 5,
    served_portions: 3,
    leftover_weight_g: 420,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'produksi_berlebih',
    notes: 'Sisa nasi di magic com terlalu kering di pinggir panci, belum basi dan tanpa bumbu pedas.',
    actions: [
      {
        action_type: 'pakan_ternak',
        weight_g: 420,
        partner_or_target: 'Peternak unggas & lele Pak Budi',
        hoursAfterLog: 12,
        notes: 'Diserahkan pagi hari bersama wadah terpisah tanpa kuah.',
      },
    ],
  },
  {
    index: 2,
    menuKey: 'sayur_lodeh',
    daysAgo: 13,
    hourWib: 14,
    minuteWib: 10,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 480,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'basi_fermentasi',
    reason: 'produksi_berlebih',
    notes: 'Kuah santan sayur lodeh dibiarkan di suhu ruang terlalu lama sehingga mulai asam/basi.',
    actions: [
      {
        action_type: 'buang_prosedur',
        weight_g: 480,
        partner_or_target: 'Biodigester Biogas Bank Sampah RW 02',
        hoursAfterLog: 4,
        notes: 'Disalurkan ke tangki biodigester anaerob karena bersantan dan sudah asam.',
      },
    ],
  },
  {
    index: 3,
    menuKey: 'kulit_buah',
    daysAgo: 12,
    hourWib: 9,
    minuteWib: 20,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 340,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Kulit kupasan jeruk manis, pisang kepok, dan pepaya segar bebas minyak.',
    actions: [
      {
        action_type: 'pupuk_cair_ecoenzyme',
        weight_g: 340,
        partner_or_target: 'Galon Fermentasi Eco-Enzyme Dapur',
        hoursAfterLog: 2,
        notes: 'Dicacah kecil dan difermentasi dengan molase serta air (rasio 3:1:10).',
      },
    ],
  },
  {
    index: 4,
    menuKey: 'ayam_goreng',
    daysAgo: 12,
    hourWib: 19,
    minuteWib: 40,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 210,
    weight_method: 'timbang',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa daging dan kulit ayam goreng di piring makan malam (tulang keras sudah dipisah).',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 210,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 14,
        notes: 'Tulang besar disisihkan, sisa daging berlemak diurai maggot BSF.',
      },
    ],
  },
  {
    index: 5,
    menuKey: 'tahu_tempe_orek',
    daysAgo: 11,
    hourWib: 13,
    minuteWib: 30,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 260,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Dua porsi tahu tempe orek masih utuh di wadah tertutup bersih, belum tersaji ke meja.',
    actions: [
      {
        action_type: 'donasi_aman',
        weight_g: 260,
        partner_or_target: 'Petugas keamanan & tetangga RT 04',
        hoursAfterLog: 2,
        notes: 'Dikemas rapi dalam wadah food-grade selagi masih hangat dan higienis.',
      },
    ],
  },
  {
    index: 6,
    menuKey: 'soto_ayam',
    daysAgo: 11,
    hourWib: 20,
    minuteWib: 5,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 390,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa kuah soto, bihun, dan suwiran ayam dari mangkok makan malam.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 390,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 12,
        notes: 'Kuah ditiriskan dahulu sebelum ampas dimasukkan ke biopond.',
      },
    ],
  },
  {
    index: 7,
    menuKey: 'roti_tawar',
    daysAgo: 10,
    hourWib: 8,
    minuteWib: 15,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 240,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'basi_fermentasi',
    reason: 'selera_rendah',
    notes: 'Lima lembar roti tawar lupa disimpan di kulkas hingga melewati tanggal simpan & mulai berjamur.',
    actions: [
      {
        action_type: 'pupuk_kompos',
        weight_g: 240,
        partner_or_target: 'Komposter Takakura Rumah',
        hoursAfterLog: 3,
        notes: 'Disobek kecil lalu dicampur sekam bakar di keranjang Takakura.',
      },
    ],
  },
  {
    index: 8,
    menuKey: 'ampas_dapur',
    daysAgo: 10,
    hourWib: 18,
    minuteWib: 30,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 185,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Bonggol sawi, kulit wortel, batang seledri tua, dan ampas seduhan kopi harian.',
    actions: [
      {
        action_type: 'pupuk_kompos',
        weight_g: 185,
        partner_or_target: 'Komposter Takakura Rumah',
        hoursAfterLog: 2,
        notes: 'Bahan organik mentah tanpa minyak, ideal untuk kompos padat.',
      },
    ],
  },
  {
    index: 9,
    menuKey: 'nasi_goreng',
    daysAgo: 9,
    hourWib: 21,
    minuteWib: 0,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 290,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Porsi nasi goreng pesan antar terlalu besar, tersisa campuran nasi, telur, dan acar di piring.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 290,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 11,
        notes: 'Sisa campuran berminyak dialihkan ke budidaya maggot BSF.',
      },
    ],
  },
  {
    index: 10,
    menuKey: 'sayur_sop',
    daysAgo: 8,
    hourWib: 13,
    minuteWib: 45,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 360,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Potongan wortel, kentang, buncis, dan kuah kaldu sayur sop bersih belum tersentuh di panci terpisah.',
    actions: [
      {
        action_type: 'recycle_dapur',
        weight_g: 360,
        partner_or_target: 'Dapur Rumah (bahan kaldu & sup krim malam)',
        hoursAfterLog: 5,
        notes: 'Disimpan di chiller suhu <4°C dan diolah ulang menjadi sup krim sayur malam hari.',
      },
    ],
  },
  {
    index: 11,
    menuKey: 'ikan_balado',
    daysAgo: 8,
    hourWib: 19,
    minuteWib: 50,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 215,
    weight_method: 'timbang',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'rasa_menu_tidak_sesuai',
    notes: 'Sambal balado terlalu pedas sehingga sebagian lauk ikan tidak habis di piring.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 215,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 13,
        notes: 'Tidak diberikan ke unggas karena pedas dan berduri; diolah maggot BSF.',
      },
    ],
  },
  {
    index: 12,
    menuKey: 'nasi_putih',
    daysAgo: 7,
    hourWib: 20,
    minuteWib: 30,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 350,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Dua porsi nasi putih masih bersih dan hangat di rice cooker, belum tersaji ke piring.',
    actions: [
      {
        action_type: 'recycle_dapur',
        weight_g: 350,
        partner_or_target: 'Dapur Rumah (nasi goreng sarapan)',
        hoursAfterLog: 10,
        notes: 'Disimpan di wadah kedap udara dalam kulkas untuk nasi goreng sarapan besok.',
      },
    ],
  },
  {
    index: 13,
    menuKey: 'buah_potong',
    daysAgo: 7,
    hourWib: 16,
    minuteWib: 10,
    prepared_portions: 3,
    served_portions: 2,
    leftover_weight_g: 310,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'basi_fermentasi',
    reason: 'selera_rendah',
    notes: 'Potongan semangka & melon di kotak kulkas terlupa 3 hari hingga mulai berair dan berbau asam.',
    actions: [
      {
        action_type: 'pupuk_cair_ecoenzyme',
        weight_g: 310,
        partner_or_target: 'Galon Fermentasi Eco-Enzyme Dapur',
        hoursAfterLog: 2,
        notes: 'Dimasukkan ke wadah pupuk organik cair bersama gula merah.',
      },
    ],
  },

  // ==================== MINGGU 2 (H-6 s.d. H-0 — tren menurun realistis) ====================
  {
    index: 14,
    menuKey: 'tumis_kangkung',
    daysAgo: 6,
    hourWib: 13,
    minuteWib: 40,
    prepared_portions: 3,
    served_portions: 2,
    leftover_weight_g: 230,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'rasa_menu_tidak_sesuai',
    notes: 'Tumis kangkung agak keasinan dan terlalu layu setelah 4 jam di meja makan.',
    actions: [
      {
        action_type: 'pupuk_kompos',
        weight_g: 230,
        partner_or_target: 'Komposter Takakura Rumah',
        hoursAfterLog: 4,
        notes: 'Ditiriskan dari minyak lalu dicampur dedaunan kering di komposter.',
      },
    ],
  },
  {
    index: 15,
    menuKey: 'nasi_putih',
    daysAgo: 5,
    hourWib: 19,
    minuteWib: 45,
    prepared_portions: 3,
    served_portions: 3,
    leftover_weight_g: 240,
    weight_method: 'timbang',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa nasi putih tawar di piring (tanpa kuah pedas atau tulang).',
    actions: [
      {
        action_type: 'pakan_ternak',
        weight_g: 240,
        partner_or_target: 'Peternak unggas & lele Pak Budi',
        hoursAfterLog: 12,
        notes: 'Dikumpulkan kering dan diserahkan untuk pakan ayam kampung pagi hari.',
      },
    ],
  },
  {
    index: 16,
    menuKey: 'kulit_buah',
    daysAgo: 5,
    hourWib: 10,
    minuteWib: 15,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 270,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Kulit jeruk sunkist dan kulit pisang segar sisa sarapan buah.',
    actions: [
      {
        action_type: 'pupuk_cair_ecoenzyme',
        weight_g: 270,
        partner_or_target: 'Galon Fermentasi Eco-Enzyme Dapur',
        hoursAfterLog: 1,
        notes: 'Potongan kulit buah segar bebas lemak, difermentasi untuk cairan pembersih & pupuk.',
      },
    ],
  },
  {
    index: 17,
    menuKey: 'ayam_goreng',
    daysAgo: 4,
    hourWib: 14,
    minuteWib: 0,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 290,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Dua potong ayam goreng lengkuas masih utuh di wadah bersih dapur karena tamu batal datang.',
    actions: [
      {
        action_type: 'donasi_aman',
        weight_g: 290,
        partner_or_target: 'Pengemudi ojek & tetangga sekitar',
        hoursAfterLog: 1,
        notes: 'Dibagikan segera dalam kondisi hangat & tertutup rapat.',
      },
    ],
  },
  {
    index: 18,
    menuKey: 'soto_ayam',
    daysAgo: 3,
    hourWib: 20,
    minuteWib: 10,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 260,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa kuah, kol, dan suwiran ayam dari mangkok makan malam.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 260,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 12,
        notes: 'Ampas padat disaring untuk pakan larva BSF.',
      },
    ],
  },
  {
    index: 19,
    menuKey: 'ampas_dapur',
    daysAgo: 3,
    hourWib: 8,
    minuteWib: 30,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 155,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'lainnya',
    notes: 'Kulit bawang merah/putih, tangkai bayam, dan ampas teh tubruk.',
    actions: [
      {
        action_type: 'pupuk_kompos',
        weight_g: 155,
        partner_or_target: 'Komposter Takakura Rumah',
        hoursAfterLog: 2,
        notes: 'Dicacah halus agar proses pengomposan lebih cepat.',
      },
    ],
  },
  {
    index: 20,
    menuKey: 'nasi_putih',
    daysAgo: 2,
    hourWib: 19,
    minuteWib: 20,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 380,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'produksi_berlebih',
    notes: 'Sisa nasi putih dari panci penanak yang terlalu lama di mode warm sehingga agak kering.',
    // Ditangani sebagian (250 g sudah, 130 g masih menunggu) — contoh penanganan parsial yang realistis!
    actions: [
      {
        action_type: 'pakan_ternak',
        weight_g: 250,
        partner_or_target: 'Peternak unggas & lele Pak Budi',
        hoursAfterLog: 11,
        notes: 'Sebagian (250 g) sudah diserahkan pagi tadi; sisa 130 g menunggu jadwal sore.',
      },
    ],
  },
  {
    index: 21,
    menuKey: 'nasi_goreng',
    daysAgo: 2,
    hourWib: 13,
    minuteWib: 15,
    prepared_portions: 2,
    served_portions: 2,
    leftover_weight_g: 195,
    weight_method: 'perkiraan',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa sepertiga porsi nasi goreng makan siang.',
    actions: [
      {
        action_type: 'pakan_maggot_bsf',
        weight_g: 195,
        partner_or_target: 'Unit Biopond Maggot BSF RW 02',
        hoursAfterLog: 6,
        notes: 'Masuk wadah pengumpulan sampah organik basah untuk maggot BSF.',
      },
    ],
  },
  // ==================== BELUM DITANGANI (H-1 & H-0 — siap dicoba di /app/limbah) ====================
  {
    index: 22,
    menuKey: 'sayur_lodeh',
    daysAgo: 1,
    hourWib: 19,
    minuteWib: 30,
    prepared_portions: 3,
    served_portions: 2,
    leftover_weight_g: 320,
    weight_method: 'timbang',
    leftover_source: 'sisa_penyajian',
    condition_status: 'basi_fermentasi',
    reason: 'selera_rendah',
    notes: 'Sisa sayur lodeh kemarin sore lupa dipanaskan ulang sehingga mulai berbau asam (menunggu penanganan).',
    actions: [],
  },
  {
    index: 23,
    menuKey: 'sayur_sop',
    daysAgo: 1,
    hourWib: 13,
    minuteWib: 10,
    prepared_portions: 3,
    served_portions: 2,
    leftover_weight_g: 245,
    weight_method: 'timbang',
    leftover_source: 'sisa_piring',
    condition_status: 'tidak_layak_konsumsi_segar',
    reason: 'porsi_terlalu_besar',
    notes: 'Sisa sayur sop dan nasi di mangkok makan siang (menunggu penanganan pakan ternak / kompos).',
    actions: [],
  },
  {
    index: 24,
    menuKey: 'tahu_tempe_orek',
    daysAgo: 0,
    hourWib: 7,
    minuteWib: 30,
    prepared_portions: 4,
    served_portions: 2,
    leftover_weight_g: 280,
    weight_method: 'timbang',
    leftover_source: 'belum_disajikan',
    condition_status: 'layak_konsumsi',
    reason: 'produksi_berlebih',
    notes: 'Kelebihan masak 2 porsi tahu & tempe orek pagi ini, masih utuh di wadah tertutup bersih (siap donasi/recycle dapur).',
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

  // Pastikan timestamp tidak pernah di masa depan walaupun skrip dijalankan pagi buta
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

async function runRealisticSeed(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error(
      'Seeder diblokir saat NODE_ENV=production. Jalankan dengan ALLOW_PROD_SEED=true jika memang disengaja.'
    );
  }

  const targetEmail = parseTargetEmail();
  const supabase = getSupabaseAdmin();

  console.log(`🌱 Menyiapkan seeder realistis SirkulaFood untuk akun: ${targetEmail}`);

  // 1. Temukan user target di Supabase Auth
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
    throw new Error(
      `Akun dengan email "${targetEmail}" tidak ditemukan di Supabase Auth.`
    );
  }

  // 2. Ambil profil dan organization_id milik user target
  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('id, organization_id, full_name, role, is_active')
    .eq('id', authUser.id)
    .single();

  if (profErr || !profile) {
    throw new Error(
      `Profil untuk "${targetEmail}" tidak ditemukan di public.profiles: ${profErr?.message ?? 'kosong'}`
    );
  }

  const orgId = profile.organization_id as string;
  console.log(
    `👤 Akun ditemukan: ${profile.full_name} (${targetEmail}) | Role: ${profile.role} | Org: ${orgId}`
  );

  // 3. Upsert menu realistis pada organisasi milik user (aman, onConflict organization_id,name)
  const menuPayload = REALISTIC_MENUS.map((m) => ({
    organization_id: orgId,
    name: m.name,
    category: m.category,
    waste_profile: m.waste_profile,
    is_active: m.is_active,
  }));

  const { data: upsertedMenus, error: menuErr } = await supabase
    .from('menus')
    .upsert(menuPayload, { onConflict: 'organization_id,name' })
    .select('id, name, waste_profile');

  if (menuErr || !upsertedMenus) {
    throw new Error(`Gagal upsert menu realistis: ${menuErr?.message ?? 'unknown'}`);
  }

  const menuByKey = new Map<string, { id: string; waste_profile: WasteProfile }>();
  for (const def of REALISTIC_MENUS) {
    const matched = upsertedMenus.find(
      (row) => row.name.toLowerCase() === def.name.toLowerCase()
    );
    if (!matched) {
      throw new Error(`Menu "${def.name}" tidak ditemukan setelah upsert.`);
    }
    menuByKey.set(def.key, {
      id: matched.id as string,
      waste_profile: matched.waste_profile as WasteProfile,
    });
  }
  console.log(`🍽️  ${menuByKey.size} menu realistis siap dipakai.`);

  // 4. Hapus hanya log simulasi sebelumnya milik user ini agar idempotent tanpa menyentuh catatan manual asli
  const { data: existingSimLogs, error: fetchSimErr } = await supabase
    .from('waste_logs')
    .select('id')
    .eq('recorded_by', authUser.id)
    .like('notes', `${SIMULATION_PREFIX}%`);

  if (fetchSimErr) {
    throw new Error(`Gagal memeriksa log simulasi sebelumnya: ${fetchSimErr.message}`);
  }

  const existingSimIds = (existingSimLogs ?? []).map((row) => row.id as string);
  if (existingSimIds.length > 0) {
    const { error: delErr } = await supabase
      .from('waste_logs')
      .delete()
      .in('id', existingSimIds);
    if (delErr) {
      throw new Error(`Gagal membersihkan log simulasi lama: ${delErr.message}`);
    }
    console.log(
      `🧹 Membersihkan ${existingSimIds.length} catatan simulasi lama milik ${targetEmail} (catatan manual tetap utuh).`
    );
  }

  // 5. Validasi semua catatan & tindakan terhadap aturan keamanan pangan sebelum insert
  const preparedLogs: Array<{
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

  for (const def of REALISTIC_LOGS) {
    const menu = menuByKey.get(def.menuKey);
    if (!menu) throw new Error(`menuKey tidak dikenal: ${def.menuKey}`);

    if (def.served_portions > def.prepared_portions) {
      throw new Error(`Log #${def.index}: served_portions melebihi prepared_portions.`);
    }
    if (def.leftover_source !== 'belum_disajikan' && def.condition_status === 'layak_konsumsi') {
      throw new Error(
        `Log #${def.index}: melanggar aturan keamanan pangan (${def.leftover_source} tidak boleh layak_konsumsi).`
      );
    }

    const rec = getCircularRecommendation({
      leftoverSource: def.leftover_source,
      conditionStatus: def.condition_status,
      wasteProfile: menu.waste_profile,
    });

    const recordedAt = buildPastJakartaIso(def.daysAgo, def.hourWib, def.minuteWib);
    let handledSoFar = 0;
    const validatedActions: Array<{
      recommended_pathway: PathwayType;
      action_type: PathwayType;
      weight_g: number;
      partner_or_target: string;
      action_date: string;
      notes: string;
    }> = [];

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
    preparedLogs.push({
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

  // 6. Insert waste_logs lalu waste_actions dengan ID eksplisit agar relasi 100% tepat
  const { data: insertedLogs, error: insertLogsErr } = await supabase
    .from('waste_logs')
    .insert(preparedLogs.map((item) => item.payload))
    .select('id');

  if (insertLogsErr || !insertedLogs || insertedLogs.length !== preparedLogs.length) {
    throw new Error(
      `Gagal memasukkan waste_logs: ${insertLogsErr?.message ?? 'jumlah baris tidak cocok'}`
    );
  }

  const allActionsPayload: Array<Record<string, unknown>> = [];
  for (const item of preparedLogs) {
    for (const act of item.actions) {
      allActionsPayload.push({
        organization_id: orgId,
        waste_log_id: item.id,
        recorded_by: authUser.id,
        ...act,
      });
    }
  }

  if (allActionsPayload.length > 0) {
    const { error: insertActErr } = await supabase
      .from('waste_actions')
      .insert(allActionsPayload);
    if (insertActErr) {
      throw new Error(`Gagal memasukkan waste_actions: ${insertActErr.message}`);
    }
  }

  const totalLeftoverKg = (totalLeftoverG / 1000).toFixed(2);
  const totalHandledKg = (totalHandledG / 1000).toFixed(2);
  const unhandledKg = ((totalLeftoverG - totalHandledG) / 1000).toFixed(2);
  const pct = Math.round((totalHandledG / totalLeftoverG) * 100);

  console.log('\n✅ Seeder realistis selesai!');
  console.log('------------------------------------------------------------');
  console.log(`Akun            : ${profile.full_name} <${targetEmail}>`);
  console.log(`Menu aktif      : ${menuByKey.size} menu masakan & bahan dapur`);
  console.log(`Catatan limbah  : ${insertedLogs.length} catatan (rentang 14 hari terakhir)`);
  console.log(`Tindakan olah   : ${allActionsPayload.length} tindakan (mencakup semua 7 jalur)`);
  console.log(`Total sisa      : ${totalLeftoverKg} kg (${totalLeftoverG} g)`);
  console.log(`Sudah ditangani : ${totalHandledKg} kg (${pct}%)`);
  console.log(`Belum ditangani : ${unhandledKg} kg (siap uji di halaman Pengelolaan Limbah)`);
  console.log('------------------------------------------------------------');
}

runRealisticSeed().catch((err) => {
  console.error('❌ Seeder gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
