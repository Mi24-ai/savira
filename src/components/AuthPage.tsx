import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, type AuthSession } from '../lib/api';
import { Blobs } from './Blobs';
import { Mascot, SpeechBubble } from './Mascot';
import { BrandLogo } from './BrandLogo';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

const BUSINESS_TYPES = [
  'UMKM',
  'Restoran & Kafe',
  'Pengolahan Makanan',
  'Manufaktur Kecil-Menengah',
  'Gedung & Fasilitas Komersial',
  'Perusahaan Jasa',
];

const INDUSTRIES = [
  'Pengolahan Makanan',
  'Kuliner & F&B',
  'Manufaktur & Perakitan',
  'Tekstil & Konveksi',
  'Ritel & Pergudangan',
  'Perhotelan & Fasilitas',
  'Pertanian & Agroindustri',
];

const SCALES = [
  'Mikro (1-10 karyawan)',
  'Kecil (11-25 karyawan)',
  'Menengah (25-80 karyawan)',
  'Perusahaan (>80 karyawan)',
];

export function AuthPage({ initialMode = 'login', onBack, onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Shared & Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [scale, setScale] = useState(SCALES[1]);
  const [location, setLocation] = useState('');

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setMode(next);
    setError(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const session = await api.login(email, password);
        onAuthenticated(session);
      } else if (mode === 'register') {
        const session = await api.register({
          name,
          email,
          password,
          businessName,
          businessType,
          industry,
          scale,
          location,
        });
        onAuthenticated(session);
      } else {
        const res = await api.forgotPassword(email);
        setInfoMessage(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      const session = await api.startDemo();
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka mode demo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-navy text-white p-12 flex-col justify-between relative overflow-hidden">
        <Blobs />
        <div className="relative">
          <BrandLogo inverted size="lg" />
          <p className="mt-12 text-sm font-semibold text-gold">
            Smart Resource, Smarter Business
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight">
            Optimalkan energi, air, dan bahan baku dari satu ruang kendali operasional.
          </h1>
          <p className="mt-4 text-sm text-ice/85 leading-relaxed">
            Setiap akun bisnis memiliki isolasi data tersendiri, target efisiensi yang dapat
            disesuaikan, serta mesin analisis anomali dan proyeksi berbasis data historis.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-ice">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>Input manual, unggah CSV spreadsheet, dan endpoint siap IoT</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>Deteksi anomali otomatis & prediksi kebutuhan 7–30 hari</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>Laporan PDF & CSV siap dipresentasikan ke manajemen</span>
            </li>
          </ul>
        </div>

        <div className="relative mt-8 flex items-center justify-center gap-5">
          <SpeechBubble tail="right" className="max-w-48">
            {mode === 'register'
              ? 'Daftar dulu, yuk! Nanti aku bantu cari pemborosannya.'
              : mode === 'login'
              ? 'Selamat datang lagi! Datamu sudah siap dicek.'
              : 'Tenang, kita pulihkan akunmu bareng-bareng.'}
          </SpeechBubble>
          <Mascot className="w-52" />
        </div>

        <div className="relative self-end mt-6 max-w-60 flex items-start gap-2 text-xs text-ice/80">
          <ShieldCheck className="w-4 h-4 shrink-0 text-gold" />
          <span>Data setiap bisnis terisolasi dan password terenkripsi dengan scrypt.</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-10 lg:px-16">
        <div className="w-full max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-8">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-navy transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Beranda
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
          </div>

          <div className="bg-white border border-line shadow-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-1 p-1 bg-panel rounded-lg mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-navy'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-navy text-white shadow-xs' : 'text-muted hover:text-navy'
                }`}
              >
                Daftar Bisnis
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-navy">
              {mode === 'login'
                ? 'Masuk ke SAVIRA'
                : mode === 'register'
                ? 'Buat Akun Bisnis Baru'
                : 'Reset Password'}
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {mode === 'login'
                ? 'Gunakan email dan password akun operasional bisnis Anda.'
                : mode === 'register'
                ? 'Lengkapi profil usaha agar target dan analisis sesuai sektor Anda.'
                : 'Masukkan email terdaftar untuk menerima instruksi pemulihan akun.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mt-4 px-4 py-3 rounded-lg bg-ice-soft border border-ice-line text-sm text-navy"
              >
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold text-ink mb-1.5">
                        Nama Lengkap
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Budi Santoso"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-business" className="block text-xs font-semibold text-ink mb-1.5">
                        Nama Bisnis
                      </label>
                      <input
                        id="reg-business"
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Dapur Sehat Nusantara"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-type" className="block text-xs font-semibold text-ink mb-1.5">
                        Jenis Usaha
                      </label>
                      <select
                        id="reg-type"
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      >
                        {BUSINESS_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-industry" className="block text-xs font-semibold text-ink mb-1.5">
                        Bidang Industri
                      </label>
                      <select
                        id="reg-industry"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      >
                        {INDUSTRIES.map((i) => (
                          <option key={i} value={i}>
                            {i}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-scale" className="block text-xs font-semibold text-ink mb-1.5">
                        Skala Bisnis
                      </label>
                      <select
                        id="reg-scale"
                        value={scale}
                        onChange={(e) => setScale(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      >
                        {SCALES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-location" className="block text-xs font-semibold text-ink mb-1.5">
                        Lokasi Usaha
                      </label>
                      <input
                        id="reg-location"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Surabaya, Jawa Timur"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-ink mb-1.5">
                  Email Bisnis
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@perusahaan.id"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-ink">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-medium text-azure hover:underline cursor-pointer"
                      >
                        Lupa password?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimal 8 karakter' : 'Masukkan password'}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-azure"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-navy rounded-lg hover:bg-azure transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk ke Dashboard'
                  : mode === 'register'
                  ? 'Daftarkan Bisnis'
                  : 'Kirim Instruksi Reset'}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-xs font-semibold text-muted hover:text-navy cursor-pointer"
                >
                  Kembali ke halaman masuk
                </button>
              )}
            </form>

            <div className="mt-6 pt-6 border-t border-line-soft">
              <p className="text-xs text-muted text-center mb-3">
                Ingin melihat simulasi UMKM pengolahan makanan (Business Plan Competition)?
              </p>
              <button
                type="button"
                onClick={handleDemo}
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold text-navy bg-ice-soft border border-ice-line rounded-lg hover:bg-ice transition-colors cursor-pointer disabled:opacity-60"
              >
                Masuk Mode Demo (CV Rasa Nusantara Pangan)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
