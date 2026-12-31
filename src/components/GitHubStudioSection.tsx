import React, { useMemo, useState } from 'react';
import { Download, Copy, Check, FileCode, FolderGit2 } from 'lucide-react';
import { PopkyConfig } from '../data/popkyData';
import { buildRepoFiles, downloadTextFile } from '../utils/repoGenerator';

interface GitHubStudioSectionProps {
  config: PopkyConfig;
  onDownloadZip: () => void;
  exportingZip: boolean;
}

export const GitHubStudioSection: React.FC<GitHubStudioSectionProps> = ({
  config,
  onDownloadZip,
  exportingZip,
}) => {
  const files = useMemo(() => buildRepoFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState(files[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  return (
    <section className="max-w-[1360px] mx-auto px-5 md:px-8 py-8 md:py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-zinc-400 mb-1.5">
            GitHub Repository & ISO Compiling
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
            Ready-to-push GitHub Actions build studio
          </h1>
          <p className="text-sm md:text-base text-zinc-400 mt-2">
            Every tweak you enable flows straight into these real archiso manifests, systemd-boot
            entries, GitHub Actions workflows, and the open issue template for Automated Backups.
          </p>
        </div>

        <button
          type="button"
          disabled={exportingZip}
          onClick={onDownloadZip}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 self-start lg:self-auto"
        >
          <Download className="w-4 h-4" />
          {exportingZip ? 'Packing ZIP...' : 'Download Repository ZIP'}
        </button>
      </div>

      {/* Repository Browser */}
      <div className="rounded-xl border border-white/[0.1] bg-[#111317] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* File Tree */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0D0F13] p-4 space-y-4">
          <div className="flex items-center gap-2 px-2 text-xs font-semibold text-zinc-200">
            <FolderGit2 className="w-4 h-4 text-[#FF5A1F]" />
            <span>popkyos-iso/</span>
          </div>

          <nav className="space-y-1" aria-label="Generated repository files">
            {files.map((file) => {
              const isSelected = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-md flex items-start gap-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.09] text-white'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <FileCode
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isSelected ? 'text-[#FF5A1F]' : 'text-zinc-500'
                    }`}
                  />
                  <span className="font-mono text-xs break-all leading-snug">{file.path}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#13161C]">
            <span className="font-mono text-xs text-zinc-200 truncate">{activeFile.path}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white border border-white/[0.12] rounded-md cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#FF5A1F]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Copied' : 'Copy File'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFile.label, activeFile.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white border border-white/[0.12] rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>

          <pre className="flex-1 p-5 font-mono text-xs leading-relaxed text-zinc-200 bg-[#0A0C0F] overflow-auto max-h-[540px] whitespace-pre">
            {activeFile.content}
          </pre>
        </div>
      </div>

      {/* Quick Start Steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-2">
          <p className="text-xs text-zinc-400">01. Create Repository</p>
          <p className="text-sm text-zinc-200 font-medium">Extract the ZIP and push to main</p>
          <p className="text-xs font-mono text-zinc-500 pt-1">
            git init && git add . && git commit -m &quot;Initial PopkyOS&quot;
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-2">
          <p className="text-xs text-zinc-400">02. Compile ISO on GitHub</p>
          <p className="text-sm text-zinc-200 font-medium">
            GitHub Actions runs mkarchiso automatically
          </p>
          <p className="text-xs font-mono text-zinc-500 pt-1">
            Actions → Build PopkyOS ISO → Artifacts
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 space-y-2">
          <p className="text-xs text-zinc-400">03. Track Missing Backup Feature</p>
          <p className="text-sm text-zinc-200 font-medium">
            Open the included GitHub Issue template
          </p>
          <p className="text-xs font-mono text-zinc-500 pt-1">
            .github/ISSUE_TEMPLATE/automated-backup-system.md
          </p>
        </div>
      </div>
    </section>
  );
};
