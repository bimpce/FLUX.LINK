import React, { useState, useEffect } from 'react';
import {
  X,
  KeyRound,
  Upload,
  CheckCircle2,
  AlertCircle,
  Trash2,
  FileText,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';

interface CookieStatus {
  exists: boolean;
  size?: number;
  modifiedAt?: number;
  lineCount?: number;
}

interface CookieManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCookiesUpdated?: () => void;
}

export const CookieManagerModal: React.FC<CookieManagerModalProps> = ({
  isOpen,
  onClose,
  onCookiesUpdated,
}) => {
  const [cookieStatus, setCookieStatus] = useState<CookieStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'guide'>('upload');
  const [pastedContent, setPastedContent] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cookies/status');
      if (res.ok) {
        const data = await res.json();
        setCookieStatus(data);
      }
    } catch (e) {
      console.error('Failed to fetch cookies status:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      setErrorMsg(null);
      setSuccessMsg(null);
      setTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      await saveCookies(content);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      await saveCookies(content);
    };
    reader.readAsText(file);
  };

  const saveCookies = async (content: string) => {
    if (!content.trim()) {
      setErrorMsg('Cookies content cannot be empty.');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const res = await fetch('/api/cookies/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookiesContent: content }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg('YouTube authentication cookies imported successfully!');
        setPastedContent('');
        await fetchStatus();
        if (onCookiesUpdated) onCookiesUpdated();
      } else {
        setErrorMsg(data.error || 'Failed to save cookies.');
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Error saving cookies.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCookies = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cookies', { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg('Cookies cleared.');
        setCookieStatus({ exists: false });
        setTestResult(null);
        if (onCookiesUpdated) onCookiesUpdated();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleTestCookies = async () => {
    try {
      setTesting(true);
      setTestResult(null);
      setErrorMsg(null);

      const res = await fetch('/api/cookies/test', { method: 'POST' });
      const data = await res.json();

      if (res.ok && data.success) {
        setTestResult({
          success: true,
          message: `Authentication verified! Successfully accessed: "${data.title || 'YouTube Stream'}"`,
        });
      } else {
        setTestResult({
          success: false,
          message: data.error || 'Verification failed. Please re-export fresh cookies.',
        });
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        message: e.message || 'Failed to test YouTube connection.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#080808] border border-white/10 rounded-[28px] w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.9)] flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FF4E00]/15 border border-[#FF4E00]/30 flex items-center justify-center text-[#FF4E00] shadow-[0_0_20px_rgba(255,78,0,0.25)]">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">YouTube Authentication & Cookies</h3>
                {cookieStatus?.exists ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Active
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                    Not Configured
                  </span>
                )}
              </div>
              <p className="text-xs text-white/40 mt-0.5">Bypass YouTube cloud datacenter bot verification</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-white/10 bg-black/40 px-6 pt-3 gap-3">
          <button
            onClick={() => setActiveTab('upload')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'upload'
                ? 'border-[#FF4E00] text-white'
                : 'border-transparent text-white/40 hover:text-white/70'
            }`}
          >
            Upload File
          </button>
          <button
            onClick={() => setActiveTab('paste')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'paste'
                ? 'border-[#FF4E00] text-white'
                : 'border-transparent text-white/40 hover:text-white/70'
            }`}
          >
            Paste Text
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'guide'
                ? 'border-[#FF4E00] text-white'
                : 'border-transparent text-white/40 hover:text-white/70'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Quick Guide (1 min)
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Success / Error Alerts */}
          {successMsg && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-2xl text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Test Status Banner */}
          {testResult && (
            <div
              className={`p-4 rounded-2xl border text-xs flex items-start gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-200'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <span className="font-semibold">{testResult.success ? 'Success: ' : 'Verification Notice: '}</span>
                <span>{testResult.message}</span>
              </div>
            </div>
          )}

          {/* Tab 1: Upload */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-white/15 hover:border-[#FF4E00]/50 rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all bg-white/[0.01] hover:bg-white/[0.03] cursor-pointer relative"
              >
                <input
                  type="file"
                  accept=".txt"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/70 mb-3">
                  <Upload className="w-6 h-6 text-[#FF4E00]" />
                </div>
                <h4 className="text-sm font-bold text-white mb-1">Click to select or drop cookies.txt</h4>
                <p className="text-xs text-white/40 max-w-sm">
                  Exported Netscape format cookies file from your browser for youtube.com
                </p>
              </div>
            </div>
          )}

          {/* Tab 2: Paste */}
          {activeTab === 'paste' && (
            <div className="space-y-3">
              <label className="text-xs font-semibold text-white/70">Paste Netscape Cookies Text:</label>
              <textarea
                value={pastedContent}
                onChange={(e) => setPastedContent(e.target.value)}
                placeholder="# Netscape HTTP Cookie File&#10;.youtube.com&#9;TRUE&#9;/&#9;TRUE&#9;1780000000&#9;VISITOR_INFO1_LIVE&#9;xyz..."
                rows={7}
                className="w-full bg-black/60 border border-white/10 rounded-2xl p-4 text-xs font-mono text-white/80 placeholder:text-white/20 focus:outline-none focus:border-[#FF4E00]/50 transition-colors"
              />
              <button
                type="button"
                onClick={() => saveCookies(pastedContent)}
                disabled={loading || !pastedContent.trim()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider disabled:opacity-50 transition-all shadow-[0_0_20px_rgba(255,78,0,0.3)]"
              >
                Save & Apply Cookies
              </button>
            </div>
          )}

          {/* Tab 3: Guide */}
          {activeTab === 'guide' && (
            <div className="space-y-4 text-xs text-white/70">
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF4E00]" />
                  How to export your YouTube cookies in 3 simple steps:
                </h4>
                <ol className="list-decimal list-inside space-y-2.5 pl-1 leading-relaxed text-white/60">
                  <li>
                    <strong className="text-white">Install Cookie Extension:</strong> Add{' '}
                    <a
                      href="https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbngbenkjcffliehddfaccca"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#FF4E00] underline inline-flex items-center gap-1"
                    >
                      "Get cookies.txt LOCALLY" <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    or "Cookie-Editor" in Chrome/Edge/Firefox.
                  </li>
                  <li>
                    <strong className="text-white">Open YouTube:</strong> Navigate to{' '}
                    <span className="text-white font-mono bg-white/10 px-1 py-0.5 rounded">youtube.com</span> in your browser.
                  </li>
                  <li>
                    <strong className="text-white">Export & Upload:</strong> Click the extension icon, click <strong>"Export As TXT"</strong>, and upload the downloaded file here.
                  </li>
                </ol>
              </div>

              <p className="text-[11px] text-white/40 leading-relaxed italic">
                * Note: Other platforms such as <strong>SoundCloud</strong>, <strong>Vimeo</strong>, <strong>TikTok</strong>, and <strong>direct video/audio URLs</strong> work instantly without cookies.
              </p>
            </div>
          )}

          {/* Current Status Overview */}
          {cookieStatus?.exists && (
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-[#FF4E00]" />
                <div>
                  <div className="text-xs font-bold text-white">Active Cookie Configuration</div>
                  <div className="text-[11px] text-white/40">
                    {cookieStatus.lineCount || 0} session entries • {(cookieStatus.size! / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleTestCookies}
                  disabled={testing}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/10 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                  <span>{testing ? 'Testing...' : 'Test YouTube'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteCookies}
                  disabled={loading}
                  className="p-2 rounded-xl text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Remove cookies"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between">
          <span className="text-[11px] text-white/40">FLUX Engine Session Manager</span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white text-xs font-semibold uppercase tracking-wider border border-white/10 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
