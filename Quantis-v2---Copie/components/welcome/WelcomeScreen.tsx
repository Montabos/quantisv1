'use client';

import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import { Upload, FileText, X, CheckCircle2 } from 'lucide-react';
import { useFinancialData } from '@/contexts/FinancialDataContext';

interface WelcomeScreenProps {
  onFilesUploaded: (files: File[]) => void;
}

export function WelcomeScreen({ onFilesUploaded }: WelcomeScreenProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setUploadedFiles: setContextFiles } = useFinancialData();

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
      file => file.name.endsWith('.xlsx') || 
              file.name.endsWith('.xls') || 
              file.name.endsWith('.csv')
    );

    if (files.length > 0) {
      setUploadedFiles(prev => [...prev, ...files]);
      setContextFiles([...uploadedFiles, ...files]);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const fileArray = Array.from(files).filter(
        file => file.name.endsWith('.xlsx') || 
                file.name.endsWith('.xls') || 
                file.name.endsWith('.csv')
      );
      if (fileArray.length > 0) {
        setUploadedFiles(prev => [...prev, ...fileArray]);
        setContextFiles([...uploadedFiles, ...fileArray]);
      }
    }
  };

  const removeFile = (index: number) => {
    const newFiles = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(newFiles);
    setContextFiles(newFiles);
  };

  const handleStartAnalysis = () => {
    if (uploadedFiles.length > 0) {
      onFilesUploaded(uploadedFiles);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-semibold text-[#1A1A1A] mb-3" style={{ letterSpacing: '-0.03em' }}>
            Quantis
          </h1>
          <p className="text-sm text-[#737373]" style={{ letterSpacing: '-0.01em' }}>
            Upload your financial files to begin analysis
          </p>
        </div>

        {/* Upload Card */}
        <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 shadow-sm">
          {/* Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              relative border-2 border-dashed rounded-lg p-8 transition-all duration-200 mb-6
              ${isDragging 
                ? 'border-[#D4AF37] bg-[#FFFBF0]' 
                : 'border-[#E0E0E0] bg-[#FAFAFA] hover:border-[#D4AF37]/40'
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls,.csv"
              onChange={handleFileInput}
              className="hidden"
            />

            <div className="flex flex-col items-center justify-center text-center">
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center mb-4 transition-all duration-200
                ${isDragging 
                  ? 'bg-[#D4AF37]/10' 
                  : 'bg-white'
                }
              `}>
                <Upload className={`w-6 h-6 transition-colors duration-200 ${isDragging ? 'text-[#D4AF37]' : 'text-[#737373]'}`} strokeWidth={1.5} />
              </div>
              
              <p className="text-sm font-medium text-[#1A1A1A] mb-1" style={{ letterSpacing: '-0.01em' }}>
                Drop files here
              </p>
              <p className="text-xs text-[#737373] mb-4" style={{ letterSpacing: '-0.01em' }}>
                or click to browse
              </p>
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-[#1A1A1A] text-white rounded-lg hover:bg-[#2A2A2A] transition-colors text-xs font-medium"
                style={{ letterSpacing: '-0.01em' }}
              >
                Browse Files
              </button>
              
              <p className="text-xs text-[#9CA3AF] mt-3" style={{ letterSpacing: '-0.01em' }}>
                Excel (.xlsx, .xls) or CSV
              </p>
            </div>
          </div>

          {/* Uploaded Files List */}
          {uploadedFiles.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-medium text-[#737373] uppercase tracking-wider">
                  Selected Files
                </label>
                <span className="text-xs text-[#737373]">
                  {uploadedFiles.length}
                </span>
              </div>
              
              <div className="space-y-2">
                {uploadedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-[#FAFAFA] border border-[#E0E0E0] rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <FileText className="w-4 h-4 text-[#737373] flex-shrink-0" strokeWidth={1.5} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[#1A1A1A] truncate" style={{ letterSpacing: '-0.01em' }}>
                          {file.name}
                        </p>
                        <p className="text-xs text-[#9CA3AF]" style={{ letterSpacing: '-0.01em' }}>
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="p-1 hover:bg-white rounded transition-colors"
                      aria-label="Remove file"
                    >
                      <X className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Start Analysis Button */}
          {uploadedFiles.length > 0 && (
            <button
              onClick={handleStartAnalysis}
              className="w-full bg-[#1A1A1A] text-white py-3 px-4 rounded-lg hover:bg-[#2A2A2A] transition-all duration-150 flex items-center justify-center gap-2 text-sm font-medium shadow-sm hover:shadow-md"
              style={{ letterSpacing: '-0.01em' }}
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
              Start Analysis
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-[#737373]">
            Secure and encrypted
          </p>
        </div>
      </div>
    </div>
  );
}
