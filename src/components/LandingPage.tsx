import {
  ArrowRight,
  Banknote,
  BarChart3,
  BrainCircuit,
  CircleAlert,
  Droplets,
  FileSpreadsheet,
  Layers,
  Leaf,
  LineChart,
  ListChecks,
  Rocket,
  SearchCheck,
  ShieldCheck,
  TrendingDown,
  X,
  Zap,
} from 'lucide-react';
import { Blobs } from './Blobs';
import { Mascot, SpeechBubble } from './Mascot';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreDemo: () => void;
  demoLoading: boolean;
  demoError: string | null;
  onDismissDemoError: () => void;
}

const VALUES = [
  { icon: SearchCheck, tone: 'bg-gold text-navy', title: 'Deteksi Boros', desc: 'Tahu di mana dan kapan pemakaian tidak wajar.' },
  { icon: ListChecks, tone: 'bg-azure text-white', title: 'Langsung Bertindak', desc: 'Saran penghematan diurutkan sesuai prioritas.' },
  { icon: Banknote, tone: 'bg-navy text-white', title: 'Terlihat dalam Rupiah', desc: 'Potensi dan hasil penghematan mudah dipahami.' },
  { icon: Layers, tone: 'bg-navy text-white', title: 'Tiga dalam Satu', desc: 'Listrik dipantau lewat sensor, air dan bahan baku lewat pencatatan.' },
  { icon: Rocket, tone: 'bg-gold text-navy', title: 'Mudah Dimulai', desc: 'Cukup input tagihan dan stok. Sensor bisa menyusul.' },
  { icon: Leaf, tone: 'bg-azure text-white', title: 'Untung dan Lestari', desc: 'Biaya turun dan limbah berkurang.' },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Data Input', desc: 'Manual, unggah CSV, atau siap sensor IoT.' },
  { step: '02', title: 'Data Processing', desc: 'Validasi satuan, biaya, dan volume produksi.' },
  { step: '03', title: 'AI Analysis', desc: 'Deteksi anomali berbasis moving average & z-score.' },
  { step: '04', title: 'Prediction', desc: 'Proyeksi kebutuhan 7, 14, dan 30 hari mendatang.' },
  { step: '05', title: 'Smart Recommendation', desc: 'Saran penghematan spesifik sesuai jenis industri.' },
  { step: '06', title: 'Resource Optimization', desc: 'Pantau realisasi biaya dan penurunan emisi CO₂e.' },
];

export function LandingPage({
  onGetStarted,
  onExploreDemo,
  demoLoading,
  demoError,
  onDismissDemoError,
}: LandingPageProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-line">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0 focus-visible:outline-2 rounded-md">
            <BrandLogo />
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-muted"
          >
            <a href="#problem" className="hover:text-navy transition-colors whitespace-nowrap shrink-0">
              Masalah
            </a>
            <a href="#solution" className="hover:text-navy transition-colors whitespace-nowrap shrink-0">
              Solusi
            </a>
            <a href="#features" className="hover:text-navy transition-colors whitespace-nowrap shrink-0">
              Fitur
            </a>
            <a href="#workflow" className="hover:text-navy transition-colors whitespace-nowrap shrink-0">
              Cara Kerja
            </a>
            <a href="#impact" className="hover:text-navy transition-colors whitespace-nowrap shrink-0">
              Dampak
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-sm font-semibold text-navy bg-gold rounded-lg hover:bg-gold-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-navy text-white lg:min-h-[calc(100svh-4rem)] flex">
          <Blobs className="[&>svg:last-child]:w-20" />
          <div className="relative w-full max-w-7xl mx-auto px-6 pt-12 pb-20 lg:pt-5 lg:pb-12 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:flex-1 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-gold mb-4">
                Smart Resource, Smarter Business
              </p>
              <h1 className="font-display font-bold text-white tracking-tight leading-[1.08] text-[clamp(2.25rem,4vw,3.5rem)] max-w-xl">
                Optimize Resources. Reduce Waste. Grow Sustainably.
              </h1>
              <p className="mt-5 text-base lg:text-lg text-ice/85 leading-relaxed max-w-xl">
                Asisten AI yang memantau, menganalisis, dan mengoptimalkan pemakaian energi, air, dan
                bahan baku, supaya UMKM dan IKM bisa menemukan pemborosan dan menekan biaya operasional.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-navy bg-gold rounded-lg hover:bg-gold-hover transition-colors cursor-pointer whitespace-nowrap"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white border border-white/35 rounded-lg hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {demoLoading ? 'Memuat Demo...' : 'Explore Platform'}
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-ice/75">
                <span>Tanpa wajib perangkat IoT</span>
                <span aria-hidden="true">·</span>
                <span>Input manual & unggah CSV</span>
                <span aria-hidden="true">·</span>
                <span>Mode demo simulasi tersedia</span>
              </div>
            </div>

            {/* Maskot */}
            <div className="lg:col-span-6 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center justify-center gap-5 xl:gap-2">
              <SpeechBubble tail="right" className="hidden xl:block w-44 shrink-0 self-start mt-16">
                Halo! Biar aku yang cari kebocoran biaya di usahamu.
              </SpeechBubble>
              <SpeechBubble tail="bottom" className="xl:hidden max-w-64 text-center">
                Halo! Biar aku yang cari kebocoran biaya di usahamu.
              </SpeechBubble>
              <Mascot className="w-60 sm:w-72 lg:w-[min(20rem,46svh)] xl:w-[min(26rem,54svh)]" />
            </div>
          </div>

          {/* Full-width KPI summary strip below hero split */}
          <div className="mt-10 lg:mt-6 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
            {[
              { value: '3 Sumber Daya', label: 'Energi, air & bahan baku dalam satu layar' },
              { value: '7 / 14 / 30 Hari', label: 'Prediksi kebutuhan dengan rentang deviasi' },
              { value: 'Rp3,39 jt/bln', label: 'Contoh potensi hemat simulasi UMKM' },
              { value: 'Siap Tanpa IoT', label: 'Input manual, CSV, dan endpoint sensor' },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-display text-xl lg:text-2xl font-bold text-gold tabular-nums">
                  {item.value}
                </p>
                <p className="text-xs text-ice/80 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
        </section>

        {/* Kenapa SAVIRA */}
        <section id="why" className="py-20 lg:py-28">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 lg:sticky lg:top-28 self-start">
              <h2 className="font-display text-3xl lg:text-5xl font-bold text-navy tracking-tight leading-[1.1]">
                Kenapa harus pilih SAVIRA?
              </h2>
              <p className="mt-5 text-base text-muted leading-relaxed">
                Dibuat untuk UMKM dan IKM kuliner, manufaktur, laundry, dan perhotelan yang ingin
                biayanya lebih terkendali.
              </p>
              <button
                type="button"
                onClick={onExploreDemo}
                disabled={demoLoading}
                className="mt-7 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer disabled:opacity-60"
              >
                {demoLoading ? 'Memuat Demo...' : 'Lihat demonya'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <ul className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-12">
              {VALUES.map(({ icon: Icon, tone, title, desc }) => (
                <li key={title} className="py-8 border-t border-navy/15 flex items-start gap-5">
                  <span className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center ${tone}`}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-bold text-navy">{title}</h3>
                    <p className="mt-2 text-base text-muted leading-relaxed">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 1. The Problem */}
        <section id="problem" className="bg-white border-t border-b border-line-soft py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-azure">01. The Problem</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl font-bold text-navy tracking-tight">
                Banyak bisnis baru menyadari pemborosan setelah tagihan akhir bulan datang.
              </h2>
              <p className="mt-4 text-base text-muted leading-relaxed">
                Operasional harian berjalan cepat, tetapi pencatatan konsumsi listrik, air, dan bahan
                baku sering kali terpisah di nota kertas atau spreadsheet berbeda.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  num: '1',
                  title: 'Pencatatan Belum Terintegrasi',
                  desc: 'Data listrik, air, dan stok bahan baku tersebar di berbagai dokumen sehingga sulit membaca efisiensi per batch produksi.',
                },
                {
                  num: '2',
                  title: 'Pemborosan Tidak Terlihat',
                  desc: 'Mesin standby di luar jam kerja, kebocoran kran kecil, dan over-portioning bahan baku perlahan menggerus margin keuntungan.',
                },
                {
                  num: '3',
                  title: 'Pengelolaan Masih Reaktif',
                  desc: 'Tanpa analisis pola dan prediksi kebutuhan, pengelola tidak memiliki dasar data untuk menentukan target penghematan.',
                },
              ].map((item) => (
                <div key={item.num} className="pt-6 border-t border-line">
                  <p className="font-mono text-sm font-semibold text-azure">0{item.num}</p>
                  <h3 className="mt-2 text-lg font-semibold text-navy">{item.title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Our Solution */}
        <section id="solution" className="py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-azure">02. Our Solution</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl font-bold text-navy tracking-tight">
                Satu platform terpadu dari pemantauan harian hingga rekomendasi penghematan berbasis AI.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  img: '/src/assets/images/Energi listrik.webp',
                  alt: 'Panel surya dan sistem efisiensi energi gedung komersial',
                  kicker: 'Energi Listrik',
                  title: 'Pantau & Deteksi Beban Puncak',
                  desc: 'Bandingkan konsumsi kWh aktual dengan target harian dan temukan lonjakan abnormal di luar jam produksi.',
                },
                {
                  img: '/src/assets/images/Air op.webp',
                  alt: 'Instalasi pipa filtrasi dan pemantauan aliran air bersih',
                  kicker: 'Air Operasional',
                  title: 'Identifikasi Pola Pemborosan Air',
                  desc: 'Analisis penggunaan air dalam m³ atau liter untuk mendeteksi anomali pembilasan maupun potensi kebocoran.',
                },
                {
                  img: '/src/assets/images/bahan baku.jpg',
                  alt: 'Bahan baku pangan terukur untuk meminimalkan limbah produksi',
                  kicker: 'Bahan Baku',
                  title: 'Kurangi Material Waste Produksi',
                  desc: 'Catat bahan masuk, terpakai, dan sisa produksi untuk meningkatkan rasio pemanfaatan bahan baku tiap shift.',
                },
              ].map((card) => (
                <article
                  key={card.title}
                  className="bg-white border border-line shadow-card rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-line-soft overflow-hidden">
                    <img
                      src={card.img}
                      alt={card.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <p className="text-xs text-azure font-semibold">{card.kicker}</p>
                    <h3 className="mt-1.5 text-lg font-semibold text-navy">{card.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{card.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Key Features (Asymmetric Bento) */}
        <section id="features" className="bg-white border-t border-b border-line-soft py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-azure">03. Key Features</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl font-bold text-navy tracking-tight">
                AI bekerja sebagai inti analisis, bukan sekadar label dekoratif.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 bg-navy text-white rounded-2xl p-8 flex flex-col justify-between">
                <div>
                  <BrainCircuit className="w-7 h-7 text-gold" />
                  <h3 className="mt-5 text-2xl font-display font-bold">
                    AI Waste Detection & Smart Recommendation
                  </h3>
                  <p className="mt-3 text-sm text-ice/90 leading-relaxed max-w-xl">
                    Menggabungkan algoritma statistik (moving average & z-score) dengan analisis
                    mendalam Gemini AI untuk mengidentifikasi penyimpangan konsumsi, memperkirakan
                    dampak biaya, dan memberi langkah tindakan yang terukur.
                  </p>
                </div>
                <div className="mt-8 pt-5 border-t border-white/15 flex flex-wrap gap-6 text-xs text-ice">
                  <span>Pending → In Progress → Completed</span>
                  <span>Berbasis data aktual bisnis Anda</span>
                </div>
              </div>

              <div className="md:col-span-5 bg-canvas border border-line rounded-2xl p-8">
                <LineChart className="w-6 h-6 text-azure" />
                <h3 className="mt-4 text-xl font-semibold text-navy">
                  Predictive Resource Forecasting
                </h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Proyeksi kebutuhan energi, air, dan bahan baku 7, 14, dan 30 hari ke depan lengkap
                  dengan rentang ketidakpastian serta status kejujuran bila data historis belum cukup.
                </p>
              </div>

              <div className="md:col-span-4 bg-canvas border border-line rounded-2xl p-6">
                <Zap className="w-5 h-5 text-azure" />
                <h3 className="mt-3 text-base font-semibold text-navy">Resource Monitoring</h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">
                  Pantau konsumsi aktual vs target untuk energi, air, dan bahan baku dalam grafik interaktif.
                </p>
              </div>

              <div className="md:col-span-4 bg-canvas border border-line rounded-2xl p-6">
                <FileSpreadsheet className="w-5 h-5 text-azure" />
                <h3 className="mt-3 text-base font-semibold text-navy">Input Manual, CSV & IoT</h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">
                  Validasi format dan satuan otomatis. Unggah spreadsheet bulanan atau integrasikan sensor smart meter.
                </p>
              </div>

              <div className="md:col-span-4 bg-canvas border border-line rounded-2xl p-6">
                <BarChart3 className="w-5 h-5 text-azure" />
                <h3 className="mt-3 text-base font-semibold text-navy">Ekspor Laporan PDF & CSV</h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">
                  Susun ringkasan konsumsi, anomali, rekomendasi, dan estimasi penghematan untuk manajemen maupun investor.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. How It Works */}
        <section id="workflow" className="py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-azure">04. How It Works</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl font-bold text-navy tracking-tight">
                Enam langkah terstruktur menuju efisiensi operasional berkelanjutan.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="pt-5 border-t border-azure">
                  <p className="font-mono text-xs font-semibold text-azure">{item.step}</p>
                  <h3 className="mt-2 text-sm font-semibold text-navy">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-muted leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Business Impact */}
        <section id="impact" className="bg-ice-soft border-t border-b border-line py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-azure">05. Business Impact</p>
                <h2 className="mt-2 font-display text-3xl lg:text-4xl font-bold text-navy tracking-tight">
                  Mengukur efisiensi finansial sekaligus jejak lingkungan secara transparan.
                </h2>
                <p className="mt-4 text-sm text-muted leading-relaxed">
                  Seluruh angka pengurangan emisi CO₂e pada SAVIRA dihitung menggunakan faktor
                  konversi yang transparan, dapat disesuaikan di halaman Settings, dan diberi label
                  estimasi—tanpa klaim berlebihan.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    icon: TrendingDown,
                    title: 'Efisiensi Biaya Operasional',
                    desc: 'Tekan lonjakan tagihan listrik, air, dan kehilangan bahan baku dengan tindakan prioritas berdasar dampak Rupiah.',
                  },
                  {
                    icon: Layers,
                    title: 'Produktivitas Lebih Terukur',
                    desc: 'Bandingkan pemakaian sumber daya terhadap volume produksi harian agar kapasitas shift lebih optimal.',
                  },
                  {
                    icon: Leaf,
                    title: 'Estimasi Penurunan CO₂e',
                    desc: 'Pantau estimasi pengurangan jejak karbon, air bersih, dan limbah produksi untuk laporan ESG UMKM.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Arsitektur Data Terisolasi',
                    desc: 'Setiap akun bisnis memiliki ruang data terpisah sehingga catatan biaya dan produksi tetap aman.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="bg-white border border-line shadow-card rounded-xl p-6">
                      <Icon className="w-5 h-5 text-azure" />
                      <h3 className="mt-3 text-base font-semibold text-navy">{item.title}</h3>
                      <p className="mt-1.5 text-sm text-muted leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 6. Call to Action */}
        <section className="pt-32 pb-20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="relative bg-gold text-navy rounded-3xl px-8 pt-10 lg:px-14 lg:pt-0 flex flex-col lg:flex-row lg:items-center gap-8">
              <div className="flex-1 lg:py-14">
                <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight">
                  Start Optimizing Your Resources Today.
                </h2>
                <p className="mt-3 text-sm lg:text-base text-navy/85 leading-relaxed">
                  Buat akun bisnis Anda atau jelajahi skenario simulasi lengkap untuk UMKM
                  pengolahan makanan tanpa instalasi perangkat tambahan.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="px-6 py-3 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer whitespace-nowrap"
                >
                  Daftar Sekarang
                </button>
                <button
                  type="button"
                  onClick={onExploreDemo}
                  disabled={demoLoading}
                  className="px-6 py-3 text-sm font-semibold text-navy border border-navy/40 rounded-lg hover:bg-navy/10 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {demoLoading ? 'Memuat...' : 'Buka Mode Demo'}
                </button>
                </div>
              </div>
              <div className="flex items-end justify-center gap-4 lg:-mt-20 lg:self-end pb-4">
                <SpeechBubble tail="right" className="hidden sm:block max-w-40 mb-32">
                  Coba demonya dulu, yuk!
                </SpeechBubble>
                <Mascot className="w-52 lg:w-68" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {demoError && (
        <div
          role="alert"
          className="fixed z-50 bottom-6 inset-x-4 sm:inset-x-0 sm:mx-auto sm:max-w-md bg-white border border-line rounded-2xl shadow-float p-4 flex items-start gap-3"
        >
          <CircleAlert className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-navy">Mode demo belum bisa dibuka</p>
            <p className="mt-0.5 text-muted">{demoError}</p>
          </div>
          <button
            type="button"
            onClick={onDismissDemoError}
            aria-label="Tutup pesan"
            className="p-1 text-muted hover:text-navy cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <footer className="bg-navy py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo size="sm" inverted />
            <span className="text-xs text-ice/80">Smart Resource, Smarter Business.</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-ice/80">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-gold" />
              Energi · Air · Bahan Baku
            </span>
            <span>© 2026 SAVIRA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
