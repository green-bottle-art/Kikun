'use client';

import { AlertTriangle } from 'lucide-react';

export type VerifierAction = 'APPROVE' | 'REJECT';

type Props = {
  action: VerifierAction;
  bookingCode: string;
  roomName: string;
  applicantName: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DecisionConfirmationModal({
  action,
  bookingCode,
  roomName,
  applicantName,
  loading,
  onCancel,
  onConfirm,
}: Props) {
  const approving = action === 'APPROVE';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="decision-confirm-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <span className={`flex h-10 w-10 items-center justify-center rounded-full ${approving ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h2 id="decision-confirm-title" className="font-semibold text-slate-900">Konfirmasi Keputusan</h2>
            <p className="text-sm text-slate-500">Tinjau ringkasan sebelum keputusan disimpan.</p>
          </div>
        </div>
        <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-slate-500">Kode booking</dt><dd className="font-mono font-semibold text-slate-800">{bookingCode}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-slate-500">Ruangan</dt><dd className="text-right font-medium text-slate-800">{roomName}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-slate-500">Pemohon</dt><dd className="text-right font-medium text-slate-800">{applicantName}</dd></div>
          <div className="flex justify-between gap-4 border-t border-slate-200 pt-2"><dt className="text-slate-500">Keputusan</dt><dd className={`font-semibold ${approving ? 'text-emerald-700' : 'text-red-700'}`}>{approving ? 'Setujui & Terbitkan Surat' : 'Tolak Pengajuan'}</dd></div>
        </dl>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={loading} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Kembali</button>
          <button type="button" onClick={onConfirm} disabled={loading} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${approving ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}>
            {loading ? 'Memproses...' : 'Konfirmasi'}
          </button>
        </div>
      </section>
    </div>
  );
}
