import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, FileText } from 'lucide-react';

interface ProjectFile {
  path: string;
  content: string;
}

export const ProjectSourceView: React.FC = () => {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('README.md');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/project-files')
      .then((res) => res.json())
      .then((data: { files: ProjectFile[] }) => {
        if (!active) return;
        setFiles(data.files ?? []);
        if (data.files?.length > 0) {
          setSelectedPath(data.files[0].path);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = () => {
    if (!currentFile) return;
    navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!currentFile) return;
    const blob = new Blob([currentFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFile.path.split('/').pop() ?? 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>FastAPI + Uvicorn + Pydantic v2</span>
          <span aria-hidden="true">·</span>
          <span>Pytest Suite</span>
          <span aria-hidden="true">·</span>
          <span>README.md Included</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          README & FastAPI Project Source
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Inspect, copy, or download the complete <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">README.md</code>{' '}
          and standalone Python FastAPI implementation included in this workspace.
        </p>
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {files.map((file) => {
              const active = file.path === currentFile?.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full px-4 py-3 text-left flex items-center gap-2.5 text-xs font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-50 text-teal-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
              <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                {currentFile?.path}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-800 bg-white overflow-x-auto max-h-[640px] leading-relaxed">
              {currentFile?.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
