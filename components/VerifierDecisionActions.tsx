'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, XCircle } from 'lucide-react';
import DecisionConfirmationModal, { type VerifierAction } from '@/components/DecisionConfirmationModal';

type Props = {
  bookingCode: string;
  roomName: string;
  applicantName: string;
};

export default function VerifierDecisionActions({ bookingCode, roomName, applicantName }: Props) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState<VerifierAction | null>(null);

  async function submitDecision() {
    if (!confirmationAction) return;
    if (confirmationAction === 'REJECT' && !note.trim()) {
      setError('Catatan alasan penolakan wajib diisi.');
      setConfirmationAction(null);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(bookingCode)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: confirmationAction, verifierNote: note.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Gagal menyimpan keputusan.');
        return;
      }
      router.push('/verifikator?tab=archive');
      router.refresh();
    } catch {
      setError('Koneksi gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
      setConfirmationAction(null);
    }
  }

  return (
    <>
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-slate-800">Catatan Verifikator</h2>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="Catatan persetujuan / alasan penolakan..." className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500" />
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => setConfirmationAction('APPROVE')} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            <CheckCircle className="h-4 w-4" /> Setujui &amp; Terbitkan Surat
          </button>
          <button type="button" onClick={() => {
            if (!note.trim()) {
              setError('Catatan alasan penolakan wajib diisi.');
              return;
            }
            setConfirmationAction('REJECT');
          }} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
            <XCircle className="h-4 w-4" /> Tolak
          </button>
        </div>
      </section>
      {confirmationAction && (
        <DecisionConfirmationModal
          action={confirmationAction}
          bookingCode={bookingCode}
          roomName={roomName}
          applicantName={applicantName}
          loading={loading}
          onCancel={() => setConfirmationAction(null)}
          onConfirm={submitDecision}
        />
      )}
    </>
  );
}
