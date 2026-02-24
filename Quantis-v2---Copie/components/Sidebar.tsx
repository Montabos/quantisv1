'use client';

import { useState, useRef, useMemo } from 'react';
import { 
  Folder, 
  FileText, 
  Upload, 
  ChevronRight, 
  Plus,
  X,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useFinancialData } from '@/contexts/FinancialDataContext';

interface Project {
  id: string;
  name: string;
  lastModified: string;
}

interface UploadedFile {
  id: string;
  name: string;
  type: 'balance' | 'bilan' | 'compte-resultat' | 'autre';
  uploadDate: string;
  status: 'processed' | 'processing' | 'error';
}

interface SidebarProps {
  onCollapseChange?: (collapsed: boolean) => void;
}

export function Sidebar({ onCollapseChange }: SidebarProps = {} as SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { uploadedFiles: contextFiles } = useFinancialData();
  
  const handleToggle = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    onCollapseChange?.(newState);
  };
  const [isDragging, setIsDragging] = useState(false);
  const [projects] = useState<Project[]>([
    { id: '1', name: 'New project', lastModified: 'Today' },
  ]);
  const [activeProject, setActiveProject] = useState('1');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Convert uploaded files from context to sidebar format
  const uploadedFiles: UploadedFile[] = useMemo(() => {
    return contextFiles.map((file, index) => ({
      id: `file-${index}`,
      name: file.name,
      type: 'balance' as const,
      uploadDate: 'Today',
      status: 'processed' as const,
    }));
  }, [contextFiles]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    // TODO: Traiter les fichiers uploadés
    console.log('Fichiers déposés:', files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      // TODO: Traiter les fichiers sélectionnés
      console.log('Fichiers sélectionnés:', Array.from(files));
    }
  };

  const getFileTypeIcon = (type: string) => {
    return <FileText className="w-4 h-4" strokeWidth={1.5} />;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" strokeWidth={1.5} />;
      case 'processing':
        return <Clock className="w-3.5 h-3.5 text-[#D4AF37]" strokeWidth={1.5} />;
      default:
        return null;
    }
  };

  return (
    <aside 
      className={`bg-white border-r border-[#E5E5E5] flex flex-col transition-all duration-200 fixed left-0 bottom-0 z-40 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
      style={{ top: '56px' }}
    >
      {/* Header avec bouton collapse */}
      <div className="flex items-center justify-end p-4 border-b border-[#E5E5E5]">
        <button
          onClick={handleToggle}
          className="p-1.5 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]"
        >
          <ChevronRight 
            className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? 'rotate-180' : ''}`} 
            strokeWidth={1.5} 
          />
        </button>
      </div>

      {!isCollapsed && (
        <>
          {/* Projects Section */}
          <div className="flex-1 overflow-y-auto scrollbar-subtle">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[11px] font-medium text-[#737373] uppercase tracking-wider">
                  Projects
                </h3>
                <button className="p-1 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]">
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
              
              <div className="space-y-1">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => setActiveProject(project.id)}
                    className={`w-full text-left px-3 py-2 rounded-md transition-all duration-150 flex items-center gap-2 group ${
                      activeProject === project.id
                        ? 'bg-[#FAFAFA] text-[#1A1A1A]'
                        : 'text-[#737373] hover:bg-[#FAFAFA] hover:text-[#1A1A1A]'
                    }`}
                  >
                    <Folder className={`w-4 h-4 flex-shrink-0 ${activeProject === project.id ? 'text-[#D4AF37]' : ''}`} strokeWidth={1.5} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" style={{ letterSpacing: '-0.01em' }}>
                        {project.name}
                      </div>
                      <div className="text-[11px] text-[#737373] mt-0.5">
                        {project.lastModified}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Source Files Section */}
            <div className="p-4 border-t border-[#E5E5E5]">
              <h3 className="text-[11px] font-medium text-[#737373] uppercase tracking-wider mb-3">
                Source Files
              </h3>
              
              <div className="space-y-1">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="px-3 py-2 rounded-md hover:bg-[#FAFAFA] transition-colors duration-150 group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="text-[#737373] group-hover:text-[#D4AF37] transition-colors">
                        {getFileTypeIcon(file.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-[#1A1A1A] truncate" style={{ letterSpacing: '-0.01em' }}>
                          {file.name}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-[#737373]">{file.uploadDate}</span>
                          {getStatusIcon(file.status)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div className="p-4 border-t border-[#E5E5E5]">
              <div
                ref={dropZoneRef}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 cursor-pointer ${
                  isDragging
                    ? 'border-[#D4AF37] bg-[#D4AF37]/5'
                    : 'border-[#E5E5E5] hover:border-[#D4AF37]/30 hover:bg-[#FAFAFA]'
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className={`w-6 h-6 mx-auto mb-2 transition-colors ${
                  isDragging ? 'text-[#D4AF37]' : 'text-[#737373]'
                }`} strokeWidth={1.5} />
                <p className="text-xs font-medium text-[#1A1A1A] mb-1" style={{ letterSpacing: '-0.01em' }}>
                  {isDragging ? 'Drop your files' : 'Drag and drop'}
                </p>
                <p className="text-[10px] text-[#737373]">
                  or click to browse
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.xlsx,.xls"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Version collapsed */}
      {isCollapsed && (
        <div className="flex-1 flex flex-col items-center py-4 gap-4">
          <button className="p-2 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]">
            <Folder className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button className="p-2 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]">
            <FileText className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button 
            className="p-2 rounded-md hover:bg-[#F5F5F5] transition-colors text-[#737373] hover:text-[#1A1A1A]"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.xlsx,.xls"
            onChange={handleFileInput}
            className="hidden"
          />
        </div>
      )}
    </aside>
  );
}

