'use client';

import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { Upload, FileText, X, CheckCircle2 } from 'lucide-react';

interface LandingScreenProps {
  onFilesUploaded: (files: File[]) => void;
}

export function LandingScreen({ onFilesUploaded }: LandingScreenProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv')
    );
    if (files.length > 0) setUploadedFiles((prev) => [...prev, ...files]);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const arr = Array.from(files).filter(
        (f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv')
      );
      if (arr.length > 0) setUploadedFiles((prev) => [...prev, ...arr]);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleStartAnalysis = () => {
    if (uploadedFiles.length > 0) onFilesUploaded(uploadedFiles);
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-[#FAFAFA]">
      <section className="relative flex flex-1 min-h-0 flex-col items-center justify-center overflow-hidden px-4 py-8 md:flex-row md:items-center md:gap-12 md:px-8">
        <div className="absolute inset-0 mesh-gradient-2 opacity-70 pointer-events-none" />
        <div className="relative mx-auto flex w-full max-w-5xl -translate-y-8 flex-col items-center gap-0 md:flex-row md:items-center md:gap-12 md:text-left">
          {/* Bloc texte — plus gros */}
          <div className="flex flex-1 flex-col text-center md:max-w-xl md:text-left">
            <h1
              className="mb-3 text-4xl font-semibold leading-tight text-[#1A1A1A] md:text-5xl md:leading-[1.15]"
              style={{ letterSpacing: '-0.03em' }}
            >
              Your financial analysis,{' '}
              <span className="text-[#D4AF37]">in seconds</span>
            </h1>
            <div className="mx-auto mb-4 h-px w-12 bg-[#D4AF37] md:mx-0" />
            <p
              className="mb-2 text-base text-[#737373] md:text-lg"
              style={{ letterSpacing: '-0.01em' }}
            >
              Drop your Excel or CSV files — we&apos;ll handle the rest.
            </p>
            <p className="text-sm text-[#737373]">
              KPI dashboard · Value creation · Working capital · Profitability
            </p>
          </div>

          {/* Zone dépôt — tout cliquable */}
          <div className="mt-8 w-full flex-shrink-0 md:mt-0 md:max-w-sm">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls,.csv"
              onChange={handleFileInput}
              className="hidden"
            />

            {/* Zone cliquable (vide ou avec fichiers) */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`
                flex cursor-pointer flex-row items-center justify-center gap-4 rounded-xl border px-5 py-4 transition-colors md:justify-start
                ${isDragging
                  ? 'border-[#D4AF37]/60 bg-white'
                  : uploadedFiles.length === 0
                    ? 'border border-[#E5E5E5] border-dashed bg-white hover:border-[#D4AF37]/40'
                    : 'border border-[#E5E5E5] bg-white'
                }
              `}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  isDragging ? 'bg-[#D4AF37]/10' : 'border border-[#E5E5E5] bg-[#FAFAFA]'
                }`}
              >
                <Upload
                  className={`w-3.5 h-3.5 ${isDragging ? 'text-[#D4AF37]' : 'text-[#737373]'}`}
                  strokeWidth={1.5}
                />
              </div>
              <div className="min-w-0 flex-1">
                {uploadedFiles.length > 0 ? (
                  <p className="truncate text-[13px] font-normal text-[#1A1A1A]" style={{ letterSpacing: '-0.02em' }}>
                    {uploadedFiles.length === 1
                      ? uploadedFiles[0].name
                      : `${uploadedFiles.length} files`}
                  </p>
                ) : (
                  <>
                    <p className="text-[13px] font-normal text-[#1A1A1A]" style={{ letterSpacing: '-0.02em' }}>
                      Drag your files here or click
                    </p>
                    <p className="mt-1 text-[11px] text-[#a3a3a3]" style={{ letterSpacing: '-0.01em' }}>
                      CSV, Excel (.xlsx, .xls)
                    </p>
                  </>
                )}
              </div>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="mt-4 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
                <ul className="max-h-32 overflow-y-auto">
                  {uploadedFiles.map((file, index) => (
                    <li
                      key={index}
                      className="group flex items-center gap-3 border-b border-[#EBEBEB] px-5 py-2.5 last:border-b-0"
                    >
                      <span className="min-w-0 flex-1 truncate text-[13px] font-normal text-[#1A1A1A]" style={{ letterSpacing: '-0.02em' }}>
                        {file.name}
                        <span className="ml-1.5 font-normal text-[#a3a3a3]">· {(file.size / 1024).toFixed(1)} KB</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(index);
                        }}
                        className="shrink-0 rounded p-1 text-[#a3a3a3] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 focus:outline-none hover:text-[#1A1A1A]"
                        aria-label="Remove file"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-[#E5E5E5] px-5 py-4">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartAnalysis();
                    }}
                    className="w-full rounded-xl bg-[#1A1A1A] py-3 text-[13px] font-medium text-white transition-colors hover:bg-[#2d2d2d]"
                    style={{ letterSpacing: '-0.01em' }}
                  >
                    Generate dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
