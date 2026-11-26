import React from 'react';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Wifi,
  WifiOff,
  Clock,
  Zap,
  ExternalLink,
  ShieldCheck,
  RotateCcw,
  Activity,
  Server,
  Layers,
} from 'lucide-react';
import { useCBT } from '../../context/CBTContext';
import { getSupabaseProjectRef } from '../../lib/supabase';

interface SupabaseConnectionPanelProps {
  compact?: boolean;
  title?: string;
  className?: string;
}

export const SupabaseConnectionPanel: React.FC<SupabaseConnectionPanelProps> = ({
  compact = false,
  title = 'Manajemen & Status Koneksi Supabase',
  className = '',
}) => {
  const {
    connectionDetails,
    isCheckingConnection,
    connectionRetryInfo,
    checkSupabaseConnection,
    retrySupabaseConnection,
    supabaseState,
    supabaseMessage,
    showToast,
  } = useCBT();

  const handleCheckConnection = async () => {
    if (isCheckingConnection) return;
    const res = await checkSupabaseConnection({ force: true });
    if (res.state === 'connected') {
      showToast(
        'Koneksi Berhasil',
        `Terhubung ke Supabase (${res.latencyMs} ms). Database siap digunakan.`,
        'success'
      );
    } else if (res.state === 'paused') {
      showToast(
        'Proyek Supabase Dijeda',
        'Proyek dijeda karena inaktivitas. Lanjutkan melalui Supabase Dashboard.',
        'warning'
      );
    } else {
      showToast('Koneksi Gagal', res.message, 'error');
    }
  };

  const handleRetry = async () => {
    if (isCheckingConnection) return;
    showToast(
      'Mencoba Ulang Koneksi',
      'Menjalankan pemeriksaan ulang koneksi dengan jeda bertahap...',
      'info'
    );
    const res = await retrySupabaseConnection();
    if (res.state === 'connected') {
      showToast(
        'Pemulihan Koneksi Berhasil',
        `Koneksi Supabase berhasil dipulihkan (${res.latencyMs} ms).`,
        'success'
      );
    } else {
      showToast('Pemulihan Koneksi Gagal', res.message, 'error');
    }
  };

  const hostRef = getSupabaseProjectRef();
  const state = connectionDetails?.state || supabaseState;
  const latencyMs = connectionDetails?.latencyMs ?? 0;
  const checkedAt = connectionDetails?.checkedAt;

  const formattedTime = checkedAt
    ? new Date(checkedAt).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }) + ' WIB'
    : 'Belum pernah diperiksa';

  // Format latency speed indicator
  const getLatencyBadge = (ms: number) => {
    if (state !== 'connected' || ms <= 0) {
      return { label: 'Tidak Aktif', color: 'bg-slate-100 text-slate-600 border-slate-200' };
    }
    if (ms < 120) {
      return { label: 'Sangat Cepat', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (ms < 350) {
      return { label: 'Normal / Stabil', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
    return { label: 'Tinggi (Lambat)', color: 'bg-amber-50 text-amber-800 border-amber-200' };
  };

  const latencyBadge = getLatencyBadge(latencyMs);

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all ${className}`}
      role="region"
      aria-label="Panel Status Koneksi Supabase"
    >
      {/* Top Header Card */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs transition-colors ${
              isCheckingConnection
                ? 'bg-amber-500 text-white animate-pulse'
                : state === 'connected'
                ? 'bg-emerald-600 text-white'
                : state === 'paused'
                ? 'bg-amber-500 text-white'
                : state === 'unconfigured'
                ? 'bg-slate-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {isCheckingConnection ? (
              <Activity className="w-5 h-5 animate-spin" />
            ) : state === 'connected' ? (
              <Wifi className="w-5 h-5" />
            ) : state === 'paused' ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <WifiOff className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <span className="text-xs text-slate-300" aria-hidden="true">
                •
              </span>
              <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Host: {hostRef}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Pemeriksaan koneksi nyata ke database PostgreSQL Supabase menggunakan kueri baca aman
              pada tabel <code className="font-mono font-bold text-slate-800">public.app_settings</code>.
            </p>
          </div>
        </div>

        {/* Action Buttons: Koneksi & Coba Lagi */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Tombol Coba Lagi jika gagal atau proyek dijeda */}
          {(state === 'error' || state === 'paused') && (
            <button
              type="button"
              disabled={isCheckingConnection}
              onClick={handleRetry}
              className="px-3.5 py-2.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-800 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-2xs transition-colors"
              title="Coba lagi pemeriksaan koneksi dengan jeda bertahap (maksimal 3 kali)"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isCheckingConnection ? 'animate-spin' : ''}`} />
              <span>Coba Lagi</span>
            </button>
          )}

          {/* Tombol Utama: Koneksi / Periksa Koneksi */}
          <button
            type="button"
            disabled={isCheckingConnection}
            onClick={handleCheckConnection}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-2xs transition-all ${
              isCheckingConnection
                ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                : 'bg-[#1D4ED8] hover:bg-blue-800 text-white'
            }`}
            title="Kirim permintaan nyata ke database Supabase untuk menguji ketersediaan data"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 shrink-0 ${isCheckingConnection ? 'animate-spin' : ''}`}
            />
            <span>{isCheckingConnection ? 'Menghubungkan...' : 'Koneksi / Periksa'}</span>
          </button>
        </div>
      </div>

      {/* Retry in-progress indicator */}
      {connectionRetryInfo && isCheckingConnection && (
        <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-700 shrink-0" />
          <span>
            Sedang mencoba memulihkan koneksi: <strong>Percobaan {connectionRetryInfo.current} dari {connectionRetryInfo.max}</strong>{' '}
            (jeda bertahap {(connectionRetryInfo.nextDelayMs / 1000).toFixed(1)}s)...
          </span>
        </div>
      )}

      {/* Metrics Row (Responsive 1-col on mobile, 3-cols on desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 bg-white">
        {/* Metric 1: Status Koneksi */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Status Koneksi Supabase
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isCheckingConnection
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : state === 'connected'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : state === 'paused'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : state === 'schema_missing'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : state === 'unconfigured'
                  ? 'bg-slate-100 text-slate-700 border-slate-300'
                  : 'bg-rose-50 text-rose-800 border-rose-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isCheckingConnection
                    ? 'bg-amber-500 animate-ping'
                    : state === 'connected'
                    ? 'bg-emerald-500'
                    : state === 'paused'
                    ? 'bg-amber-500'
                    : state === 'unconfigured'
                    ? 'bg-slate-400'
                    : 'bg-rose-500'
                }`}
              />
              <span>
                {isCheckingConnection
                  ? 'Menghubungkan...'
                  : state === 'connected'
                  ? 'Terhubung'
                  : state === 'paused'
                  ? 'Proyek Dijeda'
                  : state === 'schema_missing'
                  ? 'Tabel Belum Dibuat'
                  : state === 'unconfigured'
                  ? 'Belum Dikonfigurasi'
                  : 'Gagal Terhubung'}
              </span>
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            {state === 'connected'
              ? 'PostgreSQL aktif & kueri SELECT berhasil'
              : state === 'paused'
              ? 'Proyek dijeda di Supabase Dashboard'
              : state === 'unconfigured'
              ? 'Periksa konfigurasi .env'
              : 'Gagal merespons kueri data'}
          </p>
        </div>

        {/* Metric 2: Durasi Respons (Latensi) */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Durasi Respons (Latensi)
          </div>
          <div className="flex items-center gap-2.5 pt-0.5">
            <span className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
              {state === 'connected' && latencyMs > 0 ? `${latencyMs} ms` : '-'}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border ${latencyBadge.color}`}
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span>{latencyBadge.label}</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Waktu bolak-balik (round-trip) kueri PostgREST ke database
          </p>
        </div>

        {/* Metric 3: Waktu Pemeriksaan Terakhir */}
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Waktu Pemeriksaan Terakhir
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 pt-1 font-mono">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="tabular-nums">{formattedTime}</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight">
            Pemeriksaan otomatis berkala tiap 5 menit saat tab aktif
          </p>
        </div>
      </div>

      {/* Informative Status / Error / Paused Message Box */}
      <div className="p-5 sm:p-6 border-t border-slate-100 bg-slate-50/60">
        {state === 'connected' ? (
          <div className="p-4 rounded-xl bg-emerald-50/90 border border-emerald-200/90 text-emerald-950 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Database Supabase Berhasil Diakses & Siap Digunakan</span>
            </div>
            <p className="text-emerald-800/90 leading-relaxed">
              {connectionDetails?.message || supabaseMessage || 'Terhubung aktif ke database PostgreSQL Supabase.'}{' '}
              Operasi pembacaan data nyata pada tabel{' '}
              <code className="font-mono font-bold text-emerald-900">
                public.{connectionDetails?.tableNameUsed || 'app_settings'}
              </code>{' '}
              berhasil dengan durasi respons <strong>{latencyMs} ms</strong>.
            </p>
          </div>
        ) : state === 'paused' ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Proyek Supabase Berstatus Dijeda (Paused)</span>
              </div>
              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
              >
                <span>Buka Supabase Dashboard</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-amber-800 leading-relaxed">
              Proyek Supabase Anda sedang dalam kondisi dijeda (paused) oleh kebijakan Supabase untuk
              menghemat sumber daya free tier setelah periode tidak ada kueri.
            </p>

            <div className="p-3 bg-amber-100/70 border border-amber-300/80 rounded-lg space-y-1">
              <span className="font-bold text-amber-900 block">Cara Memulihkan Proyek:</span>
              <p className="text-amber-800 leading-relaxed">
                1. Buka <strong>Supabase Dashboard</strong> resmi (
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold"
                >
                  supabase.com/dashboard
                </a>
                ).
                <br />
                2. Pilih proyek Anda dan klik tombol <strong>"Resume project" / "Restore project"</strong>.
                <br />
                3. Tunggu 1–2 menit hingga database kembali aktif, lalu klik tombol <strong>"Koneksi"</strong> di atas.
              </p>
            </div>

            <p className="text-[11px] text-amber-700 italic">
              Catatan Keamanan: Tombol di antarmuka web ini tidak dapat membangunkan proyek yang dijeda
              secara langsung karena memerlukan izin administratif (Management API), yang tidak boleh
              disimpan pada sisi klien (frontend).
            </p>
          </div>
        ) : state === 'schema_missing' ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Tabel Database Belum Dibuat</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              Koneksi jaringan dan otentikasi ke Supabase berhasil, namun tabel aplikasi CBT belum
              tersedia pada skema database PostgreSQL.
            </p>
            <div className="text-[11px] text-amber-900 bg-amber-100/80 p-2.5 rounded border border-amber-200">
              <strong>Solusi:</strong> Buka tab <strong>Database Supabase</strong> di menu navigasi,
              lalu klik tombol <strong>"Buat & Perbaiki Tabel Otomatis"</strong> untuk menginisialisasi
              skema tabel.
            </div>
          </div>
        ) : state === 'unconfigured' ? (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 text-slate-800 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Server className="w-4 h-4 text-slate-600 shrink-0" />
              <span>Variabel Lingkungan Supabase Belum Diatur</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Variabel environment <code className="font-mono text-slate-900 font-bold">VITE_SUPABASE_URL</code>{' '}
              dan <code className="font-mono text-slate-900 font-bold">VITE_SUPABASE_ANON_KEY</code>{' '}
              belum diatur atau masih menggunakan nilai placeholder bawaan.
            </p>
            <p className="text-[11px] text-slate-500">
              Silakan atur nilai tersebut pada file <code className="font-mono">.env</code> aplikasi
              Anda untuk mengaktifkan sinkronisasi database dan fitur real-time.
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-950 text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Koneksi ke Database Supabase Gagal</span>
            </div>
            <p className="text-rose-900 font-semibold leading-relaxed">
              {connectionDetails?.message || supabaseMessage || 'Koneksi ke server database Supabase gagal.'}
            </p>
            {connectionDetails?.errorDetails && (
              <div className="font-mono text-[11px] bg-rose-100/70 p-2.5 rounded border border-rose-200 text-rose-800 break-words">
                Rincian: {connectionDetails.errorDetails}
              </div>
            )}
            {connectionDetails?.suggestedAction && (
              <div className="text-[11px] text-rose-900 bg-white/80 p-2.5 rounded border border-rose-200">
                <strong>Rekomendasi Tindakan:</strong> {connectionDetails.suggestedAction}
              </div>
            )}
          </div>
        )}

        {/* Security & Architecture Guarantee Notice */}
        <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Row Level Security (RLS) aktif • Non-Destructive Health Check • Kunci administratif aman
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-slate-400">
            <Layers className="w-3 h-3 text-slate-400 shrink-0" />
            <span>Interval Monitor: 5 Menit</span>
          </div>
        </div>
      </div>
    </div>
  );
};
