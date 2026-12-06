'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Eye,
  EyeOff,
  AlertCircle,
  Trash2,
  Files,
  Plus,
  X,
  Upload,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import FileList from './FileList';
import FileDropzone from './FileDropzone';
import TransferSuccess from './TransferSuccess';
import UploadProgressBar from './UploadProgressBar';
import UpgradePromptModal from './UpgradePromptModal';
import type { FileItemMeta, ExpiryOption } from '@/lib/types';
import { formatBytes, formatExpiryLabel } from '@/lib/formatters';
import { MAX_FREE_FILE_SIZE_BYTES, validateTransferFiles } from '@/lib/file-utils';
import { copyTextToClipboard } from '@/lib/clipboard';
import type { UploadProgressState } from '@/lib/upload';
import { uploadR2Transfer } from '@/lib/r2-upload';
import { apiUrl } from '@/lib/api-url';
import type { PlanId } from '@/lib/plans';
import { PLANS } from '@/lib/plans';

// Sample demo files for instant 1-click preview
const DEMO_FILES: FileItemMeta[] = [
  {
    id: 'demo_1',
    name: 'WireTransfer_Timesheet_Export_2026-08-20_20-14-12.xlsx',
    size: 19660, // 19.2 KB
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    bufferBase64: 'U0FNUExFX0VYQ0VM',
  },
  {
    id: 'demo_2',
    name: 'WireTransfer_Timesheet_Export_2026-08-20_20-14-12.pdf',
    size: 16691, // 16.3 KB
    type: 'application/pdf',
    bufferBase64: 'U0FNUExFX1BERg==',
  },
  {
    id: 'demo_3',
    name: 'WireTransfer_Business_Plan_100_Crosses_Travel.docx',
    size: 57344, // 56.0 KB
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    bufferBase64: 'U0FNUExFX0RPQ1g=',
  },
  {
    id: 'demo_4',
    name: 'WireTransfer_5969020.svg',
    size: 572, // 572 B
    type: 'image/svg+xml',
    bufferBase64:
      'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZD0iTTEyIDJMMiA3bDEwIDUgMTAtNS0xMC01eiIvPjwvc3ZnPg==',
  },
];

const INITIAL_PROGRESS: UploadProgressState = {
  phase: 'uploading',
  percentage: 0,
  loadedBytes: 0,
  totalBytes: 0,
};

interface StagedFile extends FileItemMeta {
  sourceFile: File;
}

export default function TransferCard() {
  const [files, setFiles] = useState<StagedFile[]>([]);
  const [expiresIn, setExpiresIn] = useState<ExpiryOption>('1-week');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [isCheckingPlan, setIsCheckingPlan] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState>(INITIAL_PROGRESS);
  const [createdTransferId, setCreatedTransferId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCardDragOver, setIsCardDragOver] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [upgradePromptFile, setUpgradePromptFile] = useState<{
    name: string;
    limitType: 'file' | 'transfer';
  } | null>(null);
  const [pendingUpgradeFiles, setPendingUpgradeFiles] = useState<File[] | null>(null);
  const [planCheckMessage, setPlanCheckMessage] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<PlanId>('free');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshPlan = async (): Promise<PlanId> => {
    const response = await fetch(apiUrl('/api/billing/status'));
    const data: { plan?: PlanId; error?: string } = await response.json();
    if (!response.ok || (data.plan !== 'free' && data.plan !== 'pro')) {
      throw new Error(data.error || 'Could not verify your plan.');
    }
    setCurrentPlan(data.plan);
    if (data.plan === 'free' && (expiresIn === '2-weeks' || expiresIn === '1-month')) {
      setExpiresIn('1-week');
    }
    return data.plan;
  };

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/billing/status'))
      .then(async (response) => {
        const data: { plan?: PlanId } = await response.json();
        if (active && response.ok && (data.plan === 'free' || data.plan === 'pro')) {
          setCurrentPlan(data.plan);
          if (data.plan === 'free') {
            setExpiresIn((value) =>
              value === '2-weeks' || value === '1-month' ? '1-week' : value
            );
          }
        }
      })
      .catch((error) => {
        console.error('Unable to load current plan:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalSize = files.reduce((acc, f) => acc + f.size, 0);
  const fileCount = files.length;
  const isBusy = isTransferring || isCheckingPlan;

  const handleRemoveFile = (id: string) => {
    if (isBusy) return;
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setErrorMessage(null);
  };

  const handleClearAll = () => {
    if (isBusy) return;
    setFiles([]);
    setErrorMessage(null);
  };

  const handleLoadDemo = () => {
    if (isBusy) return;
    const sampleFiles = DEMO_FILES.map((demo) => {
      const seed = Uint8Array.from(atob(demo.bufferBase64 || ''), (character) =>
        character.charCodeAt(0)
      );
      const bytes = new Uint8Array(demo.size);
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = seed[index % seed.length];
      }
      const sourceFile = new File([bytes], demo.name, { type: demo.type });
      return { ...demo, bufferBase64: undefined, sourceFile };
    });
    setFiles(sampleFiles);
    setErrorMessage(null);
  };

  const handleFilesSelected = async (
    selectedFiles: FileList | File[],
    planOverride?: PlanId
  ) => {
    if (isTransferring || (isCheckingPlan && !planOverride)) return;
    setErrorMessage(null);

    const fileArray = Array.from(selectedFiles);
    if (fileArray.length === 0) return;
    const additions: StagedFile[] = fileArray.map((file) => ({
      id: `file_${crypto.randomUUID()}`,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      sourceFile: file,
    }));
    const combined = [...files, ...additions];

    let plan = planOverride ?? currentPlan;
    const freeValidation = validateTransferFiles(combined, 'free');
    const requiresUpgrade =
      !freeValidation.valid &&
      (combined.some((file) => file.size > MAX_FREE_FILE_SIZE_BYTES) ||
        combined.reduce((total, file) => total + file.size, 0) >
          PLANS.free.maxTransferSizeBytes);

    if (requiresUpgrade && plan === 'free') {
      setIsCheckingPlan(true);
      try {
        plan = await refreshPlan();
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Could not verify your plan.'
        );
        return;
      } finally {
        setIsCheckingPlan(false);
      }
    }

    const validation = validateTransferFiles(combined, plan);
    if (!validation.valid) {
      const oversizedFile = fileArray.find(
        (file) => file.size > MAX_FREE_FILE_SIZE_BYTES
      );
      if (plan === 'free' && requiresUpgrade) {
        setPendingUpgradeFiles(fileArray);
        setPlanCheckMessage(null);
        setUpgradePromptFile({
          name: oversizedFile?.name ?? `${fileArray.length} selected files`,
          limitType: oversizedFile ? 'file' : 'transfer',
        });
        return;
      }
      setErrorMessage(validation.error || 'Invalid file selection');
      return;
    }

    setFiles(combined);
  };

  const handleCheckPlan = async () => {
    setIsCheckingPlan(true);
    setPlanCheckMessage(null);
    try {
      const plan = await refreshPlan();
      if (plan !== 'pro') {
        setPlanCheckMessage(
          'Pro is not active yet. If checkout is complete, wait for Bachs to confirm it and check again.'
        );
        return;
      }

      const pendingFiles = pendingUpgradeFiles;
      setUpgradePromptFile(null);
      setPendingUpgradeFiles(null);
      if (pendingFiles) await handleFilesSelected(pendingFiles, plan);
    } catch (error) {
      setPlanCheckMessage(
        error instanceof Error ? error.message : 'Could not verify your plan. Please try again.'
      );
    } finally {
      setIsCheckingPlan(false);
    }
  };

  const handleCardDragOver = (e: React.DragEvent) => {
    if (files.length === 0 || createdTransferId || isBusy) return;
    e.preventDefault();
    e.stopPropagation();
    setIsCardDragOver(true);
  };

  const handleCardDragLeave = (e: React.DragEvent) => {
    if (files.length === 0 || createdTransferId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsCardDragOver(false);
  };

  const handleCardDrop = (e: React.DragEvent) => {
    if (files.length === 0 || createdTransferId || isBusy) return;
    e.preventDefault();
    e.stopPropagation();
    setIsCardDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleCancelUpload = () => {
    abortControllerRef.current?.abort();
  };

  const handleTransfer = async () => {
    setErrorMessage(null);

    if (files.length === 0) {
      fileInputRef.current?.click();
      return;
    }

    const validation = validateTransferFiles(files, currentPlan);
    if (!validation.valid) {
      setErrorMessage(validation.error || 'Please select at least one file');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsTransferring(true);
    setUploadProgress({
      phase: 'uploading',
      percentage: 0,
      loadedBytes: 0,
      totalBytes: totalSize,
    });

    try {
      const data = await uploadR2Transfer(
        files.map((file) => file.sourceFile),
        {
          expiresIn,
          password: password.trim() ? password.trim() : undefined,
          signal: controller.signal,
          onProgress: setUploadProgress,
        }
      );

      setCreatedTransferId(data.id);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setErrorMessage('Upload was cancelled.');
      } else {
        console.error('Transfer error:', err);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred during transfer.'
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsTransferring(false);
    }
  };

  const handleCopyLink = async (url: string) => {
    const ok = await copyTextToClipboard(url);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    if (ok) {
      setCopiedLink(true);
      setToastMessage('Share link copied to clipboard');
      toastTimerRef.current = setTimeout(() => {
        setCopiedLink(false);
        setToastMessage(null);
      }, 2800);
    } else {
      setErrorMessage('Could not copy link automatically. Please select and copy it manually.');
    }
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setFiles([]);
    setPassword('');
    setShowPassword(false);
    setCreatedTransferId(null);
    setErrorMessage(null);
    setCopiedLink(false);
    setToastMessage(null);
    setUploadProgress(INITIAL_PROGRESS);
  };

  const closeUpgradePrompt = () => {
    setUpgradePromptFile(null);
    setPendingUpgradeFiles(null);
    setPlanCheckMessage(null);
  };

  return (
    <div className="w-full max-w-[500px] mx-auto">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Primary Transfer Surface */}
      <section
        aria-label="File transfer"
        onDragOver={handleCardDragOver}
        onDragLeave={handleCardDragLeave}
        onDrop={handleCardDrop}
        className="relative w-full bg-white border border-[#d5d9db] rounded-3xl p-5 sm:p-7 shadow-[0_24px_64px_-32px_rgba(0,35,66,0.24)] text-[#002342] box-border"
      >
        {/* Drag-to-append overlay when files are already staged */}
        {isCardDragOver && files.length > 0 && !createdTransferId && (
          <div className="absolute inset-2 z-30 rounded-[18px] bg-white/95 border-2 border-dashed border-[#0073b9] flex flex-col items-center justify-center gap-2.5 pointer-events-none animate-subtle-in">
            <div className="w-12 h-12 rounded-xl bg-[#0073b9]/12 border border-[#0073b9]/30 flex items-center justify-center text-[#0073b9]">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#002342]">Drop to add more files</p>
            <p className="text-xs text-[#002342]">Added directly to your current transfer</p>
          </div>
        )}

        {createdTransferId ? (
          <TransferSuccess
            transferId={createdTransferId}
            fileCount={fileCount}
            totalSize={totalSize}
            expiresIn={formatExpiryLabel(expiresIn)}
            hasPassword={!!password.trim()}
            copied={copiedLink}
            onCopyLink={handleCopyLink}
            onReset={handleReset}
          />
        ) : (
          <div className="animate-subtle-in">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#d5d9db]/70">
              <div className="min-w-0">
                <h2 className="text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#002342] leading-tight truncate">
                  Transfer files
                </h2>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {files.length === 0 ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleLoadDemo}
                    className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium text-[#002342] hover:text-[#0073b9] bg-[#d5d9db] hover:bg-[#e1d7ca] border border-[#d5d9db] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60 whitespace-nowrap disabled:opacity-50"
                  >
                    <Files className="w-3.5 h-3.5 text-[#0073b9]" />
                    <span>Sample files</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleClearAll}
                    className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium text-[#002342] hover:text-[#002342] hover:bg-[#e1d7ca] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60 whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear all</span>
                  </button>
                )}
              </div>
            </div>

            {/* Inline error banner */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 bg-[#e1d7ca] border border-[#d5d9db] rounded-xl flex items-start gap-2.5 text-xs text-[#002342] animate-subtle-in"
              >
                <AlertCircle className="w-4 h-4 text-[#0073b9] flex-shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  aria-label="Dismiss error"
                  className="w-6 h-6 -mr-1 -mt-0.5 flex items-center justify-center rounded-md text-[#0073b9] hover:text-[#002342] hover:bg-[#d5d9db] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* File Staging Area */}
            <div className="mb-5">
              {files.length > 0 ? (
                <FileList
                  files={files}
                  onRemoveFile={handleRemoveFile}
                  onAddMoreFiles={() => fileInputRef.current?.click()}
                  disabled={isBusy}
                />
              ) : (
                <FileDropzone onFilesSelected={handleFilesSelected} />
              )}
            </div>

            {/* Transfer Settings */}
            <div className="pt-4 mb-5 border-t border-[#d5d9db]/70">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Expiration */}
                <div className="flex flex-col min-w-0">
                  <label
                    htmlFor="expires-select"
                    className="text-xs font-medium text-[#002342] mb-1.5"
                  >
                    Expires in
                  </label>
                  <div className="relative">
                    <select
                      id="expires-select"
                      disabled={isBusy}
                      value={expiresIn}
                      onChange={(e) => setExpiresIn(e.target.value as ExpiryOption)}
                      className="w-full h-11 bg-[#d5d9db] hover:bg-white focus:bg-white border border-[#d5d9db] hover:border-[#d5d9db] focus:border-[#0073b9] focus:ring-2 focus:ring-[#0073b9]/20 rounded-xl px-3.5 pr-9 text-[13.5px] font-medium text-[#002342] appearance-none focus:outline-none transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      <option value="1-day" className="bg-white text-[#002342]">
                        1 Day
                      </option>
                      <option value="3-days" className="bg-white text-[#002342]">
                        3 Days
                      </option>
                      <option value="1-week" className="bg-white text-[#002342]">
                        1 Week
                      </option>
                      <option
                        value="2-weeks"
                        disabled={currentPlan === 'free'}
                        className="bg-white text-[#002342]"
                      >
                        2 Weeks · Pro
                      </option>
                      <option
                        value="1-month"
                        disabled={currentPlan === 'free'}
                        className="bg-white text-[#002342]"
                      >
                        1 Month · Pro
                      </option>
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="w-4 h-4 text-[#002342] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none stroke-[2]"
                    />
                  </div>
                </div>

                {/* Optional Password */}
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="password-input"
                      className="text-xs font-medium text-[#002342] inline-flex items-center gap-1.5"
                    >
                      <span>Password</span>
                      {password.trim().length > 0 && (
                        <Lock className="w-3 h-3 text-[#0073b9]" aria-hidden="true" />
                      )}
                    </label>
                    <span className="text-[11px] text-[#002342]">Optional</span>
                  </div>
                  <div className="relative">
                    <input
                      id="password-input"
                      disabled={isBusy}
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Add protection"
                      autoComplete="new-password"
                      className="w-full h-11 bg-[#d5d9db] hover:bg-white focus:bg-white border border-[#d5d9db] hover:border-[#d5d9db] focus:border-[#0073b9] focus:ring-2 focus:ring-[#0073b9]/20 rounded-xl px-3.5 pr-10 text-[13.5px] text-[#002342] placeholder:text-[#002342] focus:outline-none transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed"
                    />
                    {password.length > 0 && !isBusy && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 text-[#002342] hover:text-[#002342] hover:bg-[#d5d9db] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4 stroke-[1.9]" />
                        ) : (
                          <Eye className="w-4 h-4 stroke-[1.9]" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Real-time Browser API Upload / File-Read Progress Bar */}
            {isTransferring && (
              <div className="mb-4">
                <UploadProgressBar
                  percentage={uploadProgress.percentage}
                  phase={uploadProgress.phase}
                  loadedBytes={uploadProgress.loadedBytes}
                  totalBytes={uploadProgress.totalBytes}
                  onCancel={isTransferring ? handleCancelUpload : undefined}
                />
              </div>
            )}

            {/* Primary Action Button */}
            <button
              type="button"
              disabled={isBusy}
              onClick={handleTransfer}
              className={`w-full h-12 px-5 rounded-xl font-semibold text-[14.5px] tracking-tight flex items-center justify-center gap-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9] focus-visible:ring-offset-2 focus-visible:ring-offset-white whitespace-nowrap ${
                files.length === 0
                  ? 'bg-[#0073b9] hover:bg-[#002342] active:scale-[0.99] text-white shadow-cta cursor-pointer disabled:opacity-60'
                  : isBusy
                  ? 'bg-[#0073b9]/85 text-white cursor-wait'
                  : 'bg-[#0073b9] hover:bg-[#002342] active:scale-[0.99] text-white shadow-cta cursor-pointer'
              }`}
            >
              {isTransferring ? (
                <span>Transfer in progress...</span>
              ) : isCheckingPlan ? (
                <span>Checking your plan...</span>
              ) : files.length === 0 ? (
                <>
                  <Plus className="w-4 h-4 stroke-[2.4] shrink-0" />
                  <span>Select files to transfer</span>
                </>
              ) : (
                <span className="truncate tabular-nums">
                  Transfer {fileCount} {fileCount === 1 ? 'file' : 'files'} ·{' '}
                  {formatBytes(totalSize)}
                </span>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Clipboard Copy Toast Notification */}
      {upgradePromptFile && (
        <UpgradePromptModal
          fileName={upgradePromptFile.name}
          limitType={upgradePromptFile.limitType}
          isCheckingPlan={isCheckingPlan}
          planCheckMessage={planCheckMessage}
          onCheckPlan={handleCheckPlan}
          onClose={closeUpgradePrompt}
        />
      )}

      {toastMessage && (
        <div className="fixed bottom-12 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex items-center gap-2.5 pl-3.5 pr-2.5 py-2.5 bg-white border border-[#d5d9db] rounded-xl shadow-[0_12px_32px_rgba(0,35,66,0.16)] text-xs font-medium text-[#002342] whitespace-nowrap animate-subtle-in"
          >
            <CheckCircle2 className="w-4 h-4 text-[#0073b9] shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => {
                if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
                setToastMessage(null);
              }}
              aria-label="Dismiss notification"
              className="w-6 h-6 flex items-center justify-center rounded-md text-[#002342] hover:text-[#002342] hover:bg-[#d5d9db] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
