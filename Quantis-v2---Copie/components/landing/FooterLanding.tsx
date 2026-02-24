'use client';

export function FooterLanding() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E5E5] bg-white/90 py-5 backdrop-blur-xl shadow-[0_-1px_0_0_rgba(0,0,0,0.03)]">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 sm:px-6 sm:flex-row">
        <div className="flex items-center gap-2">
          <span
            className="text-[#1A1A1A]"
            style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.03em' }}
          >
            Quantis
          </span>
          <span className="text-[#737373]" style={{ fontSize: '13px', letterSpacing: '-0.01em' }}>
            · Financial dashboard
          </span>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-6">
          <a
            href="#"
            className="text-sm text-[#737373] transition-colors hover:text-[#D4AF37]"
            style={{ letterSpacing: '-0.01em' }}
          >
            Legal notice
          </a>
          <a
            href="#"
            className="text-sm text-[#737373] transition-colors hover:text-[#D4AF37]"
            style={{ letterSpacing: '-0.01em' }}
          >
            Privacy
          </a>
          <a
            href="#"
            className="text-sm text-[#737373] transition-colors hover:text-[#D4AF37]"
            style={{ letterSpacing: '-0.01em' }}
          >
            Contact
          </a>
        </nav>
        <p className="text-xs text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
          © {new Date().getFullYear()} Quantis
        </p>
      </div>
    </footer>
  );
}
