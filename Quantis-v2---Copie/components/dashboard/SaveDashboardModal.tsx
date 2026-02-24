'use client';

import { useState } from 'react';
import { X, Mail, CheckCircle2 } from 'lucide-react';

interface SaveDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SaveDashboardModal({ isOpen, onClose }: SaveDashboardModalProps) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsSubmitting(true);
    // Simulation : délai puis succès
    await new Promise((r) => setTimeout(r, 800));
    setSent(true);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    onClose();
    setEmail('');
    setSent(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#E0E0E0] shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E8E8E8] flex items-center justify-between">
          <h3
            className="text-base font-semibold text-[#1A1A1A]"
            style={{ letterSpacing: '-0.02em' }}
          >
            Save dashboard
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-md hover:bg-[#F5F5F5] text-[#737373] hover:text-[#1A1A1A] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-6 py-6">
          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-[#737373] leading-relaxed" style={{ letterSpacing: '-0.01em' }}>
                Enter your email to receive a printable version of the KPIs, personal access and early access to new beta features.
              </p>
              <div>
                <label htmlFor="save-email" className="block text-xs font-medium text-[#737373] uppercase tracking-wider mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  <input
                    id="save-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    className="w-full pl-11 pr-4 py-3 border border-[#E0E0E0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 focus:border-[#D4AF37] transition-all text-sm text-[#1A1A1A] bg-white"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-[#E5E5E5] hover:border-[#D4AF37] hover:bg-[#FAFAFA] text-sm font-medium text-[#1A1A1A] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!email.trim() || isSubmitting}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#B8941F] text-[#1A1A1A] text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-[#1A1A1A]/30 border-t-[#1A1A1A] rounded-full animate-spin" />
                      Sending…
                    </>
                  ) : (
                    'Send'
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
              </div>
              <h4 className="text-base font-semibold text-[#1A1A1A] mb-2" style={{ letterSpacing: '-0.01em' }}>
                Envoyé
              </h4>
              <p className="text-sm text-[#737373] mb-6" style={{ letterSpacing: '-0.01em' }}>
                Vous recevrez la version imprimable des KPIs et votre lien d'accès personnel.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-lg bg-[#1A1A1A] text-white text-sm font-medium hover:bg-[#2A2A2A] transition-all"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
