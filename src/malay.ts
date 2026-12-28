/**
 * Every English text in the game, and the same in Bahasa Melayu. The English must match the code exactly.
 * Keep the parts in curly brackets. Short texts fit best: long ones are drawn smaller.
 * Names of fish and places are Malaysian already, so they are not here.
 */
export const MALAY: ReadonlyMap<string, string> = new Map(Object.entries({
  // Messages while fishing
  'Hold to charge your cast': 'Tahan untuk melontar',
  'Hold to choose a depth': 'Tahan untuk pilih kedalaman',
  'Release to throw': 'Lepaskan untuk melontar',
  'Release to drop': 'Lepaskan untuk jatuhkan',
  'Wait for a bite...': 'Tunggu ikan makan...',
  'Press now!': 'Tekan sekarang!',
  "Don't tap! Hold it": 'Jangan ketik! Tahan',
  'Too tight! Let go': 'Terlalu tegang! Lepaskan',
  'Too loose! Reel in': 'Terlalu kendur! Karau',
  'Hold to reel, let go to ease off': 'Tahan untuk karau, lepas untuk kendurkan',
  'New fish! Press to continue': 'Ikan baharu! Tekan untuk teruskan',
  'Trophy fish! Press to continue': 'Ikan trofi! Tekan untuk teruskan',
  'New heaviest! Press to continue': 'Rekod berat baharu! Tekan untuk teruskan',
  'You caught a fish! Press to continue': 'Dapat seekor ikan! Tekan untuk teruskan',
  'Coins! Press to continue': 'Syiling! Tekan untuk teruskan',
  'Pulling in the box...': 'Menarik kotak...',
  'Too early! No fish yet': 'Terlalu awal! Belum ada ikan',
  'Too slow! It got away': 'Terlalu lambat! Ikan terlepas',
  'The line snapped!': 'Tali putus!',
  'Line too loose! It slipped off': 'Tali terlalu kendur! Ikan terlepas',
  "It's dashing! Let go": 'Ikan memecut! Lepaskan',
  "It's jumping! Reel in": 'Ikan melompat! Karau',
  "It's diving! Go easy": 'Ikan menyelam! Perlahan',
  "It's not done yet!": 'Ikan belum mengalah!',
  "It's hiding! Pull it out": 'Ikan bersembunyi! Tarik keluar',
  "It's puffed up! Let go": 'Ikan mengembung! Lepaskan',
  'Rolling! Stay in the middle': 'Ikan berpusing! Kekal di tengah',

  // What to do about each special move
  'The line gets tight fast. Let go until the fish calms down.': 'Tali cepat tegang. Lepaskan sehingga ikan tenang.',
  'The line goes slack. Hold to reel in until the fish lands.': 'Tali jadi kendur. Tahan untuk karau sehingga ikan jatuh semula ke air.',
  'The green part gets smaller. Reel a little at a time.': 'Bahagian hijau mengecil. Karau sedikit demi sedikit.',
  'The fish gets some strength and line back. Keep going!': 'Ikan kembali bertenaga dan menarik tali. Teruskan!',
  'It is stuck in a rock. Keep the marker in the gold part to pull it out.': 'Ikan tersangkut di celah batu. Kekalkan penanda di bahagian emas untuk menariknya keluar.',
  'Reeling does not help now. Let go, and the fish floats up to you.': 'Karau tidak membantu sekarang. Lepaskan, dan ikan akan terapung kepada anda.',
  'The marker will swing to both sides. Get it into the gold part first.': 'Penanda akan berayun ke kiri dan kanan. Bawa ke bahagian emas dahulu.',

  // Tips
  'Need {count} more coins': 'Perlu {count} syiling lagi',
  'Buy {name}?': 'Beli {name}?',
  'Open {name}?': 'Buka {name}?',
  'You will have {count} coins left': 'Baki anda nanti {count} syiling',
  Buy: 'Beli',
  Open: 'Buka',
  'Spend your coins in the Shop': 'Belanjakan syiling di Kedai',
  'Hold the mouse, a finger or Space': 'Tahan tetikus, jari atau Space',
  'Let go inside the box on the bar': 'Lepaskan di dalam kotak pada bar',
  'Do not press until you see a red !': 'Jangan tekan sebelum nampak ! merah',
  'Keep the marker in the green part': 'Kekalkan penanda di bahagian hijau',
  'Not saved! Press Profile': 'Tidak disimpan! Tekan Profil',
  'Aim for the golden water!': 'Sasarkan air emas!',
  'Aim for the lily pads': 'Sasarkan daun teratai',
  'Heavy fish live in the deep, far out': 'Ikan berat ada di air dalam, jauh di sana',
  'High tide! Fish are far, in the roots': 'Air pasang! Ikan jauh, di celah akar',
  'Low tide! Fish are near, in the channel': 'Air surut! Ikan dekat, di alur sungai',
  'Stop inside the green box': 'Berhenti di dalam kotak hijau',
  'Hold longer to go deeper': 'Tahan lebih lama untuk lebih dalam',
  '← Current helps! Reel in': '← Arus membantu! Karau',
  'Strong current! Go easy →': 'Arus kuat! Perlahan →',

  // Words that pop up
  'SNAP!': 'PUTUS!',
  'Slipped off!': 'Terlepas!',
  'Great cast!': 'Lontaran hebat!',
  'Deep drop!': 'Cukup dalam!',
  'Hooked!': 'Mengena!',
  'Trophy fish!': 'Ikan trofi!',
  'Golden water!': 'Air emas!',
  'Lily pads!': 'Daun teratai!',
  'Out of bait!': 'Umpan habis!',
  "It's raining!": 'Hujan turun!',
  'Monsoon rain!': 'Hujan tengkujuh!',
  'Picture saved!': 'Gambar disimpan!',
  'Could not share it': 'Tidak dapat dikongsi',

  // Rare events
  'School of fish!': 'Kawanan ikan!',
  'In the school!': 'Tepat pada kawanan!',
  'A coin box!': 'Kotak syiling!',
  'Got the box!': 'Dapat kotak!',
  'Giant shadow!': 'Bayang gergasi!',
  'Right on top of it!': 'Tepat di atasnya!',
  'School of {fish}': 'Kawanan {fish}',
  'Coin box': 'Kotak syiling',
  'Giant shadow': 'Bayang gergasi',
  'last cast': 'lontaran terakhir',
  '{count} casts left': '{count} lontaran lagi',

  // Bars, signs and buttons
  Depth: 'Kedalaman',
  'Cast power': 'Kuasa lontaran',
  Paused: 'Dijeda',
  'Press to go on': 'Tekan untuk sambung',
  Loose: 'Kendur',
  Tight: 'Tegang',
  '{metres} m to go': 'Lagi {metres} m',
  Journal: 'Jurnal',
  Shop: 'Kedai',
  Map: 'Peta',
  Goals: 'Matlamat',
  Profile: 'Profil',
  Share: 'Kongsi',
  Evening: 'Petang',
  Night: 'Malam',
  Dawn: 'Subuh',
  Day: 'Siang',
  Rain: 'Hujan',
  Common: 'Biasa',
  Uncommon: 'Kurang biasa',
  Rare: 'Nadir',
  Epic: 'Epik',
  Legendary: 'Legenda',
  Trophy: 'Trofi',

  // Screens
  'Medals {won}/{all}': 'Pingat {won}/{all}',
  'Journal {found}/{all}': 'Jurnal {found}/{all}',
  'Goals {done}/{all}': 'Matlamat {done}/{all}',
  Places: 'Tempat',
  Back: 'Kembali',
  Close: 'Tutup',
  'Next fish': 'Ikan lain',
  'Page {page}/{pages}': 'Muka {page}/{pages}',
  Records: 'Rekod',
  'None yet': 'Belum ada',
  'All medals won!': 'Semua pingat dimenangi!',
  '{count} to next medal': '{count} lagi untuk pingat',
  Rods: 'Joran',
  Reels: 'Kekili',
  Lines: 'Tali',
  Bait: 'Umpan',
  Style: 'Gaya',
  Decor: 'Hiasan',
  'In use': 'Digunakan',
  Use: 'Guna',
  Hide: 'Sorok',
  Show: 'Tunjuk',
  'Never runs out': 'Tidak akan habis',
  '{count} left': 'Tinggal {count}',
  'Pack of {count}': 'Pek {count} umpan',
  Strength: 'Kekuatan',
  Speed: 'Kelajuan',
  Luck: 'Tuah',
  'Fish {found}/{all}': 'Ikan {found}/{all}',
  'Coins x{times}': 'Syiling x{times}',
  'Start a trip': 'Mula trip',
  'Trips: {count} more fish': 'Trip: {count} ikan lagi',
  'Best trip: {points}': 'Trip terbaik: {points}',
  Travel: 'Pergi',
  Today: 'Hari ini',
  'This week': 'Minggu ini',
  'New ones every Monday': 'Cabaran baharu setiap Isnin',
  'Today only': 'Hari ini sahaja',
  'Next goals': 'Matlamat seterusnya',
  'All goals done!': 'Semua matlamat selesai!',
  'Now win every medal in the Journal.': 'Kini menangi setiap pingat dalam Jurnal.',
  'Done!': 'Selesai!',
  'Best {weight} kg': 'Terberat {weight} kg',
  'Caught {count}': 'Ditangkap {count}',
  'Best {weight} kg   ·   Caught {count}': 'Terberat {weight} kg   ·   Ditangkap {count}',
  'Not caught yet': 'Belum ditangkap',
  'Any time': 'Bila-bila masa',
  'Bites: {times}': 'Makan umpan: {times}',
  'Likes: {bait}': 'Suka: {bait}',
  'Next shell: catch {count} more': 'Cengkerang seterusnya: tangkap {count} lagi',
  'Next shell: catch one of {weight} kg': 'Cengkerang seterusnya: tangkap seekor seberat {weight} kg',
  'Next shell: land a trophy': 'Cengkerang seterusnya: dapatkan trofi',
  'Next shell: keep the line out of danger': 'Cengkerang seterusnya: jauhkan tali daripada bahaya',
  'All shells won!': 'Semua cengkerang dimenangi!',
  'Catch this fish to read its story.': 'Tangkap ikan ini untuk membaca kisahnya.',

  // Fishing trips
  'Daily Trip': 'Trip Harian',
  'Daily Trip, {date}': 'Trip Harian, {date}',
  'One try, the same for every player': 'Satu cubaan, sama untuk semua pemain',
  'You borrow:': 'Anda pinjam:',
  'Your fish count as always': 'Ikan anda dikira seperti biasa',
  'Not open yet, so fish only give points': 'Belum dibuka, jadi ikan beri mata sahaja',
  'Go on': 'Teruskan',
  Start: 'Mula',
  'Go on later': 'Sambung nanti',
  'Best Daily Trip: {points}': 'Trip Harian terbaik: {points}',
  'A new trip comes tomorrow': 'Trip baharu datang esok',
  'Fishing Life Daily Trip, {date}: {points} points': 'Trip Harian Fishing Life, {date}: {points} mata',
  'Can you beat it? {link}': 'Boleh anda kalahkan? {link}',
  'Score copied!': 'Skor disalin!',
  '{count} casts left · {points} points': 'Tinggal {count} balingan · {points} mata',
  '+{points} points': '+{points} mata',
  '{points} points': '{points} mata',
  'End trip': 'Tamatkan trip',
  'Press again to end': 'Tekan lagi untuk tamat',
  'Pick a boost': 'Pilih satu bantuan',
  'For all {count} casts': 'Untuk semua {count} balingan',
  'You have: {boosts}': 'Anda ada: {boosts}',
  'Trip finished': 'Trip tamat',
  'New best score!': 'Skor terbaik baharu!',
  'Best here: {points}': 'Terbaik di sini: {points}',
  'Best fish': 'Ikan terbaik',
  'No fish this time': 'Tiada ikan kali ini',
  Done: 'Selesai',
  'Try again': 'Cuba lagi',
  'Sharp Eyes': 'Mata Tajam',
  'Giant Hunter': 'Pemburu Gergasi',
  'Heavy Water': 'Air Berat',
  'Small Fry': 'Ikan Kecil',
  'Steady Hands': 'Tangan Tenang',
  'Last Chance': 'Peluang Terakhir',
  'Extra Bait': 'Umpan Tambahan',
  'On a Roll': 'Rentak Menang',
  'Big Game': 'Buruan Besar',
  'Golden Cup': 'Piala Emas',
  'Calm Water': 'Air Tenang',
  'Golden Tide': 'Pasang Emas',
  'More trophies': 'Lebih banyak trofi',
  'Fish pull less hard': 'Ikan kurang kuat menarik',
  'Less time to hook': 'Kurang masa untuk menyentap',
  'Common fish score x2.5': 'Mata ikan biasa x2.5',
  'Rare or better scores half': 'Ikan nadir ke atas separuh mata',
  'Clean fights score x1.5': 'Mata lawan kemas x1.5',
  'Other fights score half': 'Lawan lain separuh mata',
  'The last cast scores x3': 'Mata balingan terakhir x3',
  'Other casts score 10% less': 'Balingan lain kurang 10% mata',
  '2 more casts': 'Tambah 2 balingan',
  'All fish score 10% less': 'Semua ikan kurang 10% mata',
  'All fish score 5% less': 'Semua ikan kurang 5% mata',
  'Fish in a row score more': 'Ikan berturut-turut lebih mata',
  'Rare or better scores x1.6': 'Mata ikan nadir ke atas x1.6',
  'Common fish score half': 'Ikan biasa separuh mata',
  'Trophies score x3': 'Mata trofi x3',
  'Other fish score 10% less': 'Ikan lain kurang 10% mata',
  'Golden water comes often': 'Air emas kerap muncul',

  // Notices
  'Goal done: {goal}': 'Matlamat selesai: {goal}',
  'Challenge done: {challenge}': 'Cabaran selesai: {challenge}',
  'New {medal} medal: {record}': 'Pingat {medal} baharu: {record}',
  'New shell: {fish} {won}/{all}': 'Cengkerang baharu: {fish} {won}/{all}',
  'All {all} shells: {fish}!': 'Semua {all} cengkerang: {fish}!',
  bronze: 'gangsa',
  silver: 'perak',
  gold: 'emas',

  // Sharing
  'I caught this {fish} in Fishing Life: {weight} kg! Can you beat it? {link}':
    'Saya dapat {fish} ini dalam Fishing Life: {weight} kg! Boleh anda kalahkan? {link}',
  'I caught this trophy {fish} in Fishing Life: {weight} kg! Can you beat it? {link}':
    'Saya dapat {fish} trofi ini dalam Fishing Life: {weight} kg! Boleh anda kalahkan? {link}',

  // Rods, reels and lines
  'Old Rod': 'Joran Lama',
  'River Rod': 'Joran Sungai',
  'Pro Rod': 'Joran Pro',
  'Master Rod': 'Joran Mahaguru',
  'Basic Reel': 'Kekili Asas',
  'Fast Reel': 'Kekili Laju',
  'Smooth Reel': 'Kekili Lancar',
  'Sea Reel': 'Kekili Laut',
  'Good at everything': 'Baik untuk semua',
  'Reels in faster': 'Karau lebih laju',
  'Tightens faster': 'Cepat tegang',
  'Tightens slower': 'Lambat tegang',
  'Reels in slower': 'Karau lebih perlahan',
  'Loosens faster': 'Cepat kendur',
  'Basic Line': 'Tali Asas',
  'Thick Line': 'Tali Tebal',
  'Sinking Line': 'Tali Tenggelam',
  'Clear Line': 'Tali Jernih',
  'Good for any fish': 'Sesuai untuk semua ikan',
  'Slow to snap': 'Lambat putus',
  'Fewer rare fish': 'Kurang ikan nadir',
  'Heavier fish': 'Ikan lebih berat',
  'Longer wait': 'Tunggu lebih lama',
  'More rare fish': 'Lebih banyak ikan nadir',
  'Snaps sooner': 'Cepat putus',

  // Hats, bobbers and decorations
  'Straw Hat': 'Topi Jerami',
  Songkok: 'Songkok',
  Terendak: 'Terendak',
  "Captain's Hat": 'Topi Kapten',
  'Golden Hat': 'Topi Emas',
  'Red Bobber': 'Pelampung Merah',
  'Rubber Duck': 'Itik Getah',
  Durian: 'Durian',
  'Glow Bobber': 'Pelampung Cahaya',
  'Oil Lamps': 'Pelita',
  Cat: 'Kucing',
  'Moon Kite': 'Wau Bulan',
  Sampan: 'Sampan',
  'Painted Boat': 'Perahu Berukir',

  // The aquarium
  Aquarium: 'Akuarium',
  'Aquarium {inside}/{room}': 'Akuarium {inside}/{room}',
  View: 'Lihat',
  Fish: 'Ikan',
  Tanks: 'Tangki',
  Things: 'Perhiasan',
  'Room for {count} fish': 'Muat {count} ekor ikan',
  'In the tank': 'Dalam tangki',
  'Tank full': 'Tangki penuh',
  'Put in': 'Masukkan',
  'Catch a fish to put it here.': 'Tangkap ikan untuk diletakkan di sini.',
  'Small Tank': 'Tangki Kecil',
  'Home Tank': 'Tangki Rumah',
  'Grand Tank': 'Tangki Mewah',
  'Ocean Hall': 'Dewan Lautan',
  'Sea Grass': 'Rumput Laut',
  'Coral Garden': 'Taman Karang',
  'Clay Jar': 'Tempayan',
  'Treasure Chest': 'Peti Harta',
  'Giant Clam': 'Kima Gergasi',
  Shipwreck: 'Kapal Karam',
  'Old Fort': 'Kota Lama',
  'Sea Turtle': 'Penyu',

  // Bait
  Worm: 'Cacing',
  'Big Bait': 'Umpan Besar',
  'Brings heavier fish': 'Ikan lebih berat datang',
  'Glow Bait': 'Umpan Cahaya',
  'Ignores bite times': 'Tidak kira waktu',
  'Lucky Bait': 'Umpan Tuah',
  'Brings rarer fish': 'Ikan lebih nadir datang',
  Cricket: 'Cengkerik',
  'Palm Fruit': 'Buah Sawit',
  Frog: 'Katak',
  'Chicken Liver': 'Hati Ayam',
  'Live Prawn': 'Udang Hidup',
  Squid: 'Sotong',
  'Live Sardine': 'Sardin Hidup',
  'Feather Lure': 'Umpan Bulu',
  'Tiny Shrimp': 'Udang Geragau',
  'Metal Jig': 'Jig Besi',
  'Small Crab': 'Ketam Kecil',
  'Fish Head': 'Kepala Ikan',
  'Mud Worm': 'Pumpun',
  'Green Moss': 'Lumut Hijau',
  'Fiddler Crab': 'Ketam Rebab',
  'Live Mullet': 'Belanak Hidup',
  'For {fish}': 'Untuk {fish}',

  // Goals
  'Catch 3 fish': 'Tangkap 3 ekor ikan',
  'Find 3 kinds of fish': 'Cari 3 jenis ikan',
  'Make 3 great casts': 'Buat 3 lontaran hebat',
  'Catch 3 fish in a row': 'Tangkap 3 ekor ikan berturut-turut',
  'Catch a fish of 5 kg or more': 'Tangkap ikan 5 kg atau lebih',
  'Buy a better rod': 'Beli joran yang lebih baik',
  'Catch 5 uncommon fish or better': 'Tangkap 5 ikan kurang biasa atau lebih baik',
  'Catch a rare fish or better': 'Tangkap ikan nadir atau lebih baik',
  'Travel to a new place': 'Pergi ke tempat baharu',
  'Buy a reel or a line': 'Beli kekili atau tali',
  'Make 15 great casts': 'Buat 15 lontaran hebat',
  'Find 10 kinds of fish': 'Cari 10 jenis ikan',
  'Catch a trophy fish': 'Tangkap seekor ikan trofi',
  'Catch 6 fish in a row': 'Tangkap 6 ekor ikan berturut-turut',
  'Catch an epic fish or better': 'Tangkap ikan epik atau lebih baik',
  'Open 3 places': 'Buka 3 tempat',
  'Open every place': 'Buka semua tempat',
  'Catch a fish of 60 kg or more': 'Tangkap ikan 60 kg atau lebih',
  'Catch 75 fish': 'Tangkap 75 ekor ikan',
  'Catch a legendary fish': 'Tangkap seekor ikan legenda',
  'Get trophies of 5 kinds of fish': 'Dapatkan trofi 5 jenis ikan',
  'Find all 80 kinds of fish': 'Cari semua 80 jenis ikan',
  'Get trophies of all 80 kinds': 'Dapatkan trofi semua 80 jenis',
  'Find 25 kinds of fish': 'Cari 25 jenis ikan',
  'Find 40 kinds of fish': 'Cari 40 jenis ikan',
  'Find 60 kinds of fish': 'Cari 60 jenis ikan',
  'Get trophies of 15 kinds of fish': 'Dapatkan trofi 15 jenis ikan',
  'Get trophies of 40 kinds of fish': 'Dapatkan trofi 40 jenis ikan',
  'Win 50 shells': 'Menangi 50 cengkerang',
  'Win 150 shells': 'Menangi 150 cengkerang',
  'Win 300 shells': 'Menangi 300 cengkerang',
  'Start a trip and score 2,000 points': 'Mula trip dan dapatkan 2,000 mata',
  'Start a trip and score 5,000 points': 'Mula trip dan dapatkan 5,000 mata',

  // When the game cannot be drawn
  'Something went wrong. Please reload the game.': 'Ada masalah. Sila muat semula permainan.',
  'Reload': 'Muat semula',

  // Records
  'Biggest fish': 'Ikan terberat',
  'Rarest fish': 'Ikan paling nadir',
  'Fish caught': 'Ikan ditangkap',
  'Coins earned': 'Syiling diperoleh',
  'Kinds found': 'Jenis ditemui',
  'Trophies won': 'Trofi dimenangi',
  'Shells won': 'Cengkerang dimenangi',
  'Best trip': 'Trip terbaik',

  // Orders from villagers, and fish in a row
  Orders: 'Pesanan',
  'Finish all 3 for new ones': 'Siapkan ketiga-tiga untuk pesanan baharu',
  '{weight} kg or more': '{weight} kg atau lebih',
  'Any size': 'Semua saiz',
  'Order done: {fish} for {name}': 'Pesanan siap: {fish} untuk {name}',
  '{count} in a row: +{bonus}%': '{count} berturut-turut: +{bonus}%',

  // Challenges
  'Catch 5 fish': 'Tangkap 5 ekor ikan',
  'Make 4 great casts': 'Buat 4 lontaran hebat',
  'Catch 3 fish in the evening': 'Tangkap 3 ekor ikan waktu petang',
  'Catch 3 common fish': 'Tangkap 3 ekor ikan biasa',
  'Catch 3 fish in the day': 'Tangkap 3 ekor ikan waktu siang',
  'Catch 3 fish in the rain': 'Tangkap 3 ekor ikan ketika hujan',
  'Catch 4 fish at night': 'Tangkap 4 ekor ikan waktu malam',
  'Catch 4 fish in a row': 'Tangkap 4 ekor ikan berturut-turut',
  'Catch 2 Tengas': 'Tangkap 2 ekor Tengas',
  'Catch 2 fish at dawn': 'Tangkap 2 ekor ikan waktu subuh',
  'Catch 2 Patin': 'Tangkap 2 ekor Patin',
  'Catch 2 Jenahak': 'Tangkap 2 ekor Jenahak',
  'Catch 2 Siakap': 'Tangkap 2 ekor Siakap',
  'Catch 2 Kitang': 'Tangkap 2 ekor Kitang',
  'Catch an Ungah': 'Tangkap seekor Ungah',
  'Catch a Toman': 'Tangkap seekor Toman',
  'Catch a fish of 10 kg or more': 'Tangkap ikan 10 kg atau lebih',
  'Catch 2 rare fish or better': 'Tangkap 2 ikan nadir atau lebih baik',
  'Catch a fish of 5 kg or more at night': 'Tangkap ikan 5 kg atau lebih waktu malam',
  'Catch a rare fish in the rain': 'Tangkap ikan nadir atau lebih baik ketika hujan',
  'Catch an Alu-alu': 'Tangkap seekor Alu-alu',
  'Catch a Gerepoh': 'Tangkap seekor Gerepoh',
  'Catch 40 fish': 'Tangkap 40 ekor ikan',
  'Make 25 great casts': 'Buat 25 lontaran hebat',
  'Catch 15 fish in the rain': 'Tangkap 15 ekor ikan ketika hujan',
  'Catch 20 common fish': 'Tangkap 20 ekor ikan biasa',
  'Catch 10 fish in the evening': 'Tangkap 10 ekor ikan waktu petang',
  'Catch 10 rare fish or better': 'Tangkap 10 ikan nadir atau lebih baik',
  'Catch 15 fish at night': 'Tangkap 15 ekor ikan waktu malam',
  'Catch 10 fish in a row': 'Tangkap 10 ekor ikan berturut-turut',
  'Catch 8 fish of 10 kg or more': 'Tangkap 8 ikan 10 kg atau lebih',
  'Catch 3 trophy fish': 'Tangkap 3 ekor ikan trofi',
  'Catch 5 epic fish or better': 'Tangkap 5 ikan epik atau lebih baik',
  'Catch 4 fish of 20 kg or more': 'Tangkap 4 ikan 20 kg atau lebih',

  // Stories: Paya Bakau
  'A mudskipper. It walks over the mud on its front fins, and can breathe through its wet skin.':
    'Ikan yang berjalan di atas lumpur dengan sirip depannya. Ia boleh bernafas melalui kulitnya yang basah.',
  'A silver biddy. Its mouth stretches out like a tube to pick food from the sand.':
    'Ikan kecil berwarna perak. Mulutnya memanjang seperti tiub untuk mengutip makanan dari pasir.',
  'The spotted scat. It eats almost anything, and the spines in its fins can sting.':
    'Ikan bulat yang berbintik. Ia makan hampir semua benda, dan duri pada siripnya boleh menyengat.',
  'A halfbeak. Its lower jaw is as long as a needle, but the upper one is short.':
    'Rahang bawahnya panjang seperti jarum, tetapi rahang atasnya pendek.',
  'A tongue sole. It lies flat on the mud, with both eyes on the same side of its body.':
    'Ikan pipih seperti lidah. Ia berbaring di atas lumpur, dengan kedua-dua mata di sebelah badan yang sama.',
  'Curved black stripes run along its body. It can grunt when somebody catches it.':
    'Belang hitam yang melengkung ada di sepanjang badannya. Ia boleh berbunyi apabila ditangkap.',
  'The archerfish. It spits a jet of water to knock insects off the leaves above.':
    'Ikan ini memancutkan air dari mulutnya untuk menjatuhkan serangga dari daun di atas.',
  'A small cousin of the giant tarpon. It can gulp air when there is little oxygen in the water.':
    'Saudara kecil ikan tarpon gergasi. Ia boleh menelan udara apabila oksigen dalam air berkurangan.',
  'A rabbitfish. It nibbles on sea plants all day, and the spines in its fins can sting.':
    'Ikan ini meragut tumbuhan laut sepanjang hari. Duri pada siripnya boleh menyengat.',
  'A grunter. It grinds the teeth in its throat, and that makes the sound it is named after.':
    'Ia mengisar gigi di dalam tekaknya. Bunyi itulah yang memberinya nama.',
  'The sicklefish. Its side fins are long and curved, like the blade of a sickle.':
    'Sirip sisinya panjang dan melengkung, seperti mata sabit.',
  'A small catfish with very long whiskers. It is at home in fresh water and in salty water.':
    'Ikan bermisai yang sangat panjang misainya. Ia boleh hidup dalam air tawar dan air masin.',
  'The mangrove jack. Young ones hide among the roots, and move out to the reef when they grow up.':
    'Raja paya bakau. Anaknya bersembunyi di celah akar, lalu berpindah ke terumbu apabila besar.',
  'A catfish with a tail like an eel. The sharp spines near its head can sting very badly.':
    'Ikan bermisai dengan ekor seperti belut. Duri tajam berhampiran kepalanya sangat bisa.',
  'A pike conger. It hunts at night, with a long mouth full of sharp teeth.':
    'Ikan panjang seperti belut. Ia memburu pada waktu malam, dengan mulut panjang yang penuh gigi tajam.',
  'The milkfish. It has no teeth and eats tiny plants. People have farmed it for hundreds of years.':
    'Ikan susu. Ia tidak bergigi dan makan tumbuhan halus. Manusia telah menternaknya selama ratusan tahun.',
  'The giant sea catfish. Like the Duri, the father keeps the eggs in his mouth until they hatch.':
    'Ikan duri gergasi. Seperti Duri, bapanya menyimpan telur di dalam mulut sehingga menetas.',
  'A stingray with a pattern like a big cat. Its thin tail can be twice as long as its body.':
    'Ikan pari dengan corak seperti kucing besar. Ekornya yang halus boleh mencapai dua kali panjang badannya.',
  'A wedgefish. It looks like a shark, but it is a kind of ray. It is in great danger, so real ones should be let go.':
    'Rupanya seperti jerung, tetapi ia sejenis pari. Ia sangat terancam, jadi ikan sebenar patut dilepaskan.',
  'The sawfish, a giant ray. It finds and stuns fish with its saw. It is almost gone from the wild, and protected.':
    'Pari gergasi dengan muncung seperti gergaji untuk mengesan dan memukul ikan. Ia hampir pupus dan dilindungi.',

  // Stories: Tasik Rimba
  'Small river fish that swim in big, shining groups. Many people love them fried until crispy.':
    'Ikan sungai kecil yang berenang dalam kawanan besar yang berkilau. Ramai suka memakannya goreng rangup.',
  'It eats leaves and fruit that fall into the river. Young ones are often kept in aquariums.':
    'Ikan ini makan daun dan buah yang jatuh ke sungai. Anaknya sering dipelihara dalam akuarium.',
  'It can breathe air. When its pond dries up, it crawls over wet land to find a new one.':
    'Ikan ini boleh menghirup udara. Apabila kolamnya kering, ia merangkak di tanah basah untuk mencari kolam baharu.',
  'The giant gourami. It breathes air at the surface, builds a nest from plants and guards its eggs.':
    'Ikan gurami gergasi. Ia menghirup udara di permukaan, membina sarang daripada tumbuhan dan menjaga telurnya.',
  'It breathes air, so it can live in shallow rice fields. It is often salted and dried in the sun.':
    'Ikan ini menghirup udara, jadi ia boleh hidup di sawah yang cetek. Ia sering dimasinkan dan dijemur.',
  'It came from Africa, and now lives in rivers and fish farms all over Malaysia. Many mothers keep their eggs safe in their mouth.':
    'Ikan ini berasal dari Afrika, dan kini hidup di sungai dan kolam ternakan di seluruh Malaysia. Banyak ibunya menyimpan telur di dalam mulut.',
  'A smaller cousin of the Kelah. It likes cool, clean streams that run fast from the hills.':
    'Saudara Kelah yang lebih kecil. Ia suka anak sungai yang sejuk, bersih dan deras dari bukit.',
  'A strong hunter that chases smaller fish. Anglers love it because it hits the hook so hard.':
    'Pemangsa kuat yang mengejar ikan kecil. Kaki pancing menyukainya kerana ia menyambar mata kail dengan kuat.',
  'Patin cooked in tempoyak, a sauce made from durian, is a famous dish from Pahang.':
    'Patin masak tempoyak, iaitu durian yang diperam, ialah hidangan terkenal dari Pahang.',
  'It breathes air, and can wait in the mud when its pond dries up. Many people eat haruan soup to help wounds heal.':
    'Ikan ini menghirup udara, dan boleh menunggu dalam lumpur apabila kolamnya kering. Ramai makan sup haruan untuk membantu luka sembuh.',
  'A walking catfish. On wet nights it can wriggle over land from one pond to the next.':
    'Ikan keli boleh "berjalan". Pada malam yang basah, ia menggeliat di atas tanah dari satu kolam ke kolam lain.',
  'It finds food in muddy water by touch and taste, with its long whiskers. It is lovely in asam pedas.':
    'Dengan misainya yang panjang, ia mencari makanan dalam air keruh melalui sentuhan dan rasa. Sedap dimasak asam pedas.',
  'The giant snakehead. Both parents guard their babies, and will even attack people who come too close.':
    'Saudara Haruan yang sangat besar. Ibu dan bapanya menjaga anak, malah menyerang orang yang terlalu dekat.',
  'It looks like an eel, but it is not a true one. A row of small spines runs along its back.':
    'Rupanya seperti belut, tetapi ia bukan belut sebenar. Sebaris duri kecil ada di sepanjang belakangnya.',
  'It ripples the long fin under its body to swim, and can go backwards as easily as forwards.':
    'Ikan ini berenang dengan mengalunkan sirip panjang di bawah badannya. Ia boleh mengundur semudah ke depan.',
  'Also called the sultan fish. It eats seeds and fruit that fall from trees along big rivers.':
    'Juga dipanggil ikan sultan. Ia makan biji dan buah yang jatuh dari pokok di tepi sungai besar.',
  'A giant catfish that hunts at night. Its wide mouth is full of small, sharp teeth.':
    'Ikan bermisai gergasi yang memburu pada waktu malam. Mulutnya yang lebar penuh dengan gigi kecil yang tajam.',
  'A river giant that can grow longer than 1 metre. It is now very rare, so real ones should be let go.':
    'Gergasi sungai yang boleh membesar lebih daripada 1 meter. Kini ia amat jarang ditemui, jadi yang sebenar patut dilepaskan.',
  'The king of the river. It needs clean, fast water. In Taman Negara, people come to see and feed wild ones.':
    'Raja sungai. Ia memerlukan air yang bersih dan deras. Di Taman Negara, orang datang melihat dan memberi makan Kelah liar.',
  'The arowana, or dragon fish. The father keeps the babies safe in his mouth. Wild ones are protected.':
    'Arowana, atau ikan naga. Bapanya menjaga anak di dalam mulut. Kelisa liar dilindungi.',

  // Stories: Jeti Kampung
  'Named after the yellow stripe on its side. It is small, tasty and often fried whole.':
    'Namanya datang daripada jalur kuning di sisinya. Ia kecil, sedap dan sering digoreng seekor.',
  'An everyday fish in Malaysian kitchens. It swims with its mouth wide open to catch tiny food in the water.':
    'Ikan harian di dapur Malaysia. Ia berenang dengan mulut ternganga untuk menangkap makanan halus di dalam air.',
  'The little fish that makes nasi lemak so good. It is boiled in salt water, then dried in the sun.':
    'Ikan kecil yang menyedapkan nasi lemak. Ia direbus dalam air garam, kemudian dijemur.',
  'A mullet. It often jumps right out of the water, and nobody is quite sure why.':
    'Ikan ini sering melompat keluar dari air, dan tiada siapa benar-benar pasti sebabnya.',
  'A croaker. It makes a croaking sound with a bag of air inside its body.':
    'Ikan ini mengeluarkan bunyi seperti katak dengan pundi udara di dalam badannya.',
  'A threadfin bream. It lives near the sea bed, and is often made into fish balls.':
    'Ikan ini hidup dekat dasar laut, dan sering dijadikan bebola ikan.',
  'The golden snapper. Young ones grow up among mangrove roots, then move out to deeper water.':
    'Anaknya membesar di celah akar bakau, kemudian berpindah ke air yang lebih dalam.',
  'The silver pomfret. Its meat is soft and white, and it is often steamed whole for a big family dinner.':
    'Bawal putih. Isinya lembut dan putih, dan sering dikukus seekor untuk makan malam sekeluarga.',
  'The loose threads under its head work like fingers. It uses them to feel for food in cloudy water.':
    'Jejari halus di bawah kepalanya berfungsi seperti jari. Ia menggunakannya untuk meraba makanan dalam air keruh.',
  'A small tuna. It has to keep swimming, day and night, to breathe.':
    'Sejenis tuna kecil. Ia perlu terus berenang, siang dan malam, untuk bernafas.',
  'The father carries the eggs in his mouth until they hatch. Be careful: its sharp spines can sting.':
    'Bapanya membawa telur di dalam mulut sehingga menetas. Awas, durinya yang tajam boleh menyengat.',
  'Long and flat, like the parang knife it is named after. It is full of tiny bones.':
    'Panjang dan leper, seperti parang yang menjadi namanya. Ia penuh dengan tulang halus.',
  'A barracuda. It waits without moving, then shoots forward to grab its food.':
    'Ikan barakuda. Ia menunggu tanpa bergerak, kemudian meluru untuk menyambar makanan.',
  'The queenfish. It leaps again and again when hooked. Dried and salted, it is a popular ikan masin.':
    'Ikan ini melompat berkali-kali apabila terkena mata kail. Ia juga popular sebagai ikan masin.',
  'A giant threadfin. Salted kurau is one of the most expensive kinds of ikan masin.':
    'Saudara Senangin yang sangat besar. Kurau masin ialah antara ikan masin yang paling mahal.',
  'The red snapper. Its big head is the star of a famous dish: fish head curry.':
    'Kepalanya yang besar menjadi bintang hidangan terkenal, iaitu kari kepala ikan.',
  'The Spanish mackerel. Its teeth can cut a fishing line. It is a favourite for otak-otak and fish crackers.':
    'Giginya boleh memutuskan tali pancing. Ia menjadi pilihan untuk otak-otak dan keropok ikan.',
  'The mahi-mahi. It shines gold, green and blue, but the colours fade soon after it leaves the water.':
    'Ikan mahi-mahi. Ia berkilau emas, hijau dan biru, tetapi warnanya cepat pudar selepas keluar dari air.',
  'One of the fastest fish in the sea. It lifts its sail to herd small fish. Rompin in Pahang is famous for them.':
    'Antara ikan terpantas di laut. Ia menaikkan layarnya untuk mengepung ikan kecil. Rompin di Pahang terkenal dengannya.',
  'The black marlin. The biggest ones can weigh over 700 kg, and those giants are all females.':
    'Marlin hitam. Yang terbesar boleh melebihi 700 kg, dan semua gergasi itu betina.',

  // Stories: Kelong Laut
  'Hard plates on its tail can scratch your hand. It is best stuffed with sambal and fried.':
    'Sisik keras pada ekornya boleh melukakan tangan. Paling sedap disumbat sambal dan digoreng.',
  'A grouper. It opens its huge mouth so fast that small fish are sucked in whole.':
    'Ia membuka mulutnya yang besar dengan begitu pantas sehingga ikan kecil disedut hidup-hidup.',
  'A ponyfish. It can glow in the dark, with help from tiny living things inside its body.':
    'Ikan ini boleh bercahaya dalam gelap, dengan bantuan hidupan halus di dalam badannya.',
  'A fusilier. It feeds in big groups by day, and hides in holes in the reef at night.':
    'Ikan ini makan dalam kawanan besar pada waktu siang, dan bersembunyi di lubang terumbu pada waktu malam.',
  "The gizzard shad. It eats mud and tiny plants, and grinds them in a stomach a bit like a chicken's.":
    'Ikan ini makan lumpur dan tumbuhan halus, lalu mengisarnya dalam perut yang seakan-akan hempedal ayam.',
  'A pufferfish. It gulps water to blow itself up when it is scared. Its poison can kill, so never eat one.':
    'Ia menelan air untuk mengembungkan badan apabila takut. Racunnya boleh membunuh, jadi jangan sekali-kali memakannya.',
  'The barramundi. Most are born male, and turn into females when they are older.':
    'Kebanyakannya lahir jantan, dan bertukar menjadi betina apabila lebih tua.',
  'A hairtail. It hangs straight up in the water, head at the top, and waits for food to swim by.':
    'Ikan ini tegak di dalam air dengan kepala di atas, sambil menunggu makanan berenang lalu.',
  'The black pomfret. It is really a cousin of the Gerepoh, and sometimes swims on its side.':
    'Sebenarnya ia saudara Gerepoh, dan kadangkala berenang mengiring.',
  'A sweetlips, named after its thick lips. It can grunt by grinding the teeth in its throat.':
    'Ikan berbibir tebal. Ia boleh berbunyi dengan mengisar gigi di dalam kerongkongnya.',
  'A trevally as shiny as a mirror. Young ones trail long threads, a bit like a stinging jellyfish.':
    'Berkilat seperti cermin. Anaknya mempunyai jejari sirip yang panjang, seakan-akan obor-obor yang menyengat.',
  'It starts life with one eye on each side. Then one eye moves across, and it lies flat on the sand.':
    'Pada mulanya, ada satu mata di setiap sisi. Kemudian sebelah matanya beralih, dan ia berbaring rata di atas pasir.',
  'The giant trevally. It is so strong that it has been filmed leaping out of the sea to catch birds.':
    'Ikan ini sangat kuat sehingga pernah dirakam melompat keluar dari laut untuk menangkap burung.',
  'The cobia. It likes to follow sharks, rays and turtles, and eats what they leave behind.':
    'Ikan ini suka mengikut jerung, pari dan penyu, lalu makan sisa yang ditinggalkan.',
  'The rainbow runner. It sometimes rubs itself on the rough skin of sharks to get clean.':
    'Kadangkala ia menggesel badan pada kulit jerung yang kasar untuk membersihkan diri.',
  'Its name means mouse grouper, for its small, pointed face. It is one of the most expensive reef fish.':
    'Namanya datang daripada mukanya yang kecil dan tirus seperti tikus. Ia antara ikan terumbu yang paling mahal.',
  'A stingray. Its mouth is under its body, and its tail can sting. Grilled with sambal, it is ikan bakar at its best.':
    'Mulutnya di bawah badan, dan ekornya boleh menyengat. Dibakar dengan sambal, inilah ikan bakar yang terbaik.',
  'The giant grouper, one of the biggest fish on the reef. It can grow longer than a tall person.':
    'Kerapu gergasi, antara ikan terbesar di terumbu. Ia boleh menjadi lebih panjang daripada orang yang tinggi.',
  'The tiger shark. It eats almost anything. Its stripes fade as it gets older.':
    'Jerung ini makan hampir apa sahaja. Belangnya pudar apabila ia semakin tua.',
  'A hammerhead. Its wide head can sense fish that hide under the sand, and its eyes see almost all the way round.':
    'Kepalanya yang lebar boleh mengesan ikan di bawah pasir, dan matanya melihat hampir ke semua arah.',

  // The page and the profile window
  'Fishing Life, a fishing game. Hold the mouse, a finger or the spacebar to cast.':
    'Fishing Life, permainan memancing. Tahan tetikus, jari atau bar ruang untuk melontar.',
  'Install app': 'Pasang aplikasi',
  'Tap to play': 'Ketik untuk main',
  'Play as guest': 'Main sebagai tetamu',
  'Continue with Google': 'Teruskan dengan Google',
  Guest: 'Tetamu',
  'My profile': 'Profil saya',
  'Your game is not being saved on this device.': 'Permainan anda tidak disimpan pada peranti ini.',
  'You could lose what you just did if you close or reload the page. Open':
    'Kemajuan terkini anda boleh hilang jika halaman ditutup atau dimuat semula. Buka',
  'below and keep a copy now. Then free up some space, or allow this site to save data in your browser.':
    'di bawah dan simpan salinan sekarang. Kemudian kosongkan sedikit ruang, atau benarkan laman ini menyimpan data dalam pelayar anda.',
  'Fish found': 'Ikan ditemui',
  Trophies: 'Trofi',
  Coins: 'Syiling',
  'Your game is only on this device. Log in to save it online and play on any device.':
    'Permainan anda hanya ada pada peranti ini. Log masuk untuk menyimpannya dalam talian dan bermain pada mana-mana peranti.',
  'We keep your game, and the name, email and picture link from Google.':
    'Kami menyimpan permainan anda, serta nama, e-mel dan pautan gambar daripada Google.',
  Privacy: 'Privasi',
  'Log in again': 'Log masuk semula',
  'Stay a guest': 'Kekal sebagai tetamu',
  'Your account and this device have different games. Which one do you want to keep? The other one is deleted, and you cannot undo this.':
    'Akaun anda dan peranti ini mempunyai permainan yang berbeza. Yang mana satu anda mahu simpan? Yang satu lagi akan dipadam, dan ini tidak boleh dibatalkan.',
  'Game in your account': 'Permainan dalam akaun anda',
  'Game on this device': 'Permainan pada peranti ini',
  "Keep my account's game": 'Simpan permainan akaun saya',
  "Keep this device's game": 'Simpan permainan peranti ini',
  'Sound effects': 'Kesan bunyi',
  'Music': 'Muzik',
  'Nature sounds': 'Bunyi alam',
  'Relaxed mode': 'Mod santai',
  'More time to hook a fish, and gentler fights. You earn the same.':
    'Lebih masa untuk menyentap ikan, dan ikan melawan lebih lembut. Ganjaran tetap sama.',
  'Save code': 'Kod simpanan',
  'This code holds your whole game. Use it as a backup, or to play on another device. Make a new one after you play more.':
    'Kod ini mengandungi seluruh permainan anda. Gunakannya sebagai sandaran, atau untuk bermain pada peranti lain. Buat kod baharu selepas anda bermain lagi.',
  'Your save code': 'Kod simpanan anda',
  'Copy code': 'Salin kod',
  'Load a code': 'Muatkan kod',
  'Paste a code here': 'Tampal kod di sini',
  Load: 'Muatkan',
  'Game in this code': 'Permainan dalam kod ini',
  'Game on this device now': 'Permainan pada peranti ini sekarang',
  'The game on this device will be replaced. You cannot undo this.':
    'Permainan pada peranti ini akan diganti. Ini tidak boleh dibatalkan.',
  'Replace my game': 'Ganti permainan saya',
  Cancel: 'Batal',
  'Log out': 'Log keluar',
  'Delete account': 'Padam akaun',
  '{found} of {all} fish, {coins} coins, {done} of {goals} goals':
    '{found} daripada {all} ikan, {coins} syiling, {done} daripada {goals} matlamat',
  'Copied! Now send it to yourself or keep it somewhere safe.':
    'Disalin! Sekarang hantar kepada diri sendiri atau simpan di tempat selamat.',
  'Could not copy it for you. The code is selected, so copy it yourself.':
    'Tidak dapat menyalinnya untuk anda. Kod sudah dipilih, jadi salin sendiri.',
  'Paste a code first.': 'Tampal kod dahulu.',
  'This code does not work. Check that you copied all of it.': 'Kod ini tidak berfungsi. Pastikan anda menyalin semuanya.',
  'Your game is loaded. Have fun!': 'Permainan anda telah dimuatkan. Selamat bermain!',
  'Saving online...': 'Menyimpan dalam talian...',
  'Your game is saved online.': 'Permainan anda disimpan dalam talian.',
  'No internet. Your game is safe on this device, and will be saved online later.':
    'Tiada internet. Permainan anda selamat pada peranti ini, dan akan disimpan dalam talian nanti.',
  'Could not save online. Your game is safe on this device. Trying again soon.':
    'Tidak dapat menyimpan dalam talian. Permainan anda selamat pada peranti ini. Akan cuba lagi sebentar nanti.',
  'Your login has ended. Log in again to go on saving online.':
    'Log masuk anda telah tamat. Log masuk semula untuk terus menyimpan dalam talian.',
  'No internet, so your game is not saved online yet.': 'Tiada internet, jadi permainan anda belum disimpan dalam talian.',
  'Could not save online. Trying again soon.': 'Tidak dapat menyimpan dalam talian. Akan cuba lagi sebentar nanti.',
  'You did not log in. You are playing as a guest.': 'Anda tidak log masuk. Anda bermain sebagai tetamu.',
  'The login did not work. Please try again.': 'Log masuk tidak berjaya. Sila cuba lagi.',
  'No internet, so the login did not finish. Please try again.': 'Tiada internet, jadi log masuk tidak selesai. Sila cuba lagi.',
  'Log out? Your game stays in your account, and this device starts a new guest game.':
    'Log keluar? Permainan anda kekal dalam akaun, dan peranti ini memulakan permainan tetamu baharu.',
  'You are logged out. This is a new guest game.': 'Anda telah log keluar. Ini permainan tetamu baharu.',
  'Could not save your game online first, so you are still logged in. Check your internet and try again.':
    'Permainan anda tidak dapat disimpan dalam talian dahulu, jadi anda masih log masuk. Semak internet anda dan cuba lagi.',
  'Delete your account and the game saved online? You cannot undo this. The game on this device stays.':
    'Padam akaun anda dan permainan yang disimpan dalam talian? Ini tidak boleh dibatalkan. Permainan pada peranti ini kekal.',
  'Your account is deleted. You are playing as a guest.': 'Akaun anda telah dipadam. Anda bermain sebagai tetamu.',
  'Could not delete your account. Check your internet and try again.':
    'Tidak dapat memadam akaun anda. Semak internet anda dan cuba lagi.',
  'You are playing as a guest, with the game on this device.': 'Anda bermain sebagai tetamu, dengan permainan pada peranti ini.',
  'One moment...': 'Sebentar...',
}));
