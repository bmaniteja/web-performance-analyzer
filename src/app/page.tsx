// app/page.tsx - Add optional deployment URL field
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [deploymentUrl, setDeploymentUrl] = useState('');
  const router = useRouter();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');
    const formData = new FormData();
    formData.append('codebase', file);

    try {
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadData.success) {
        throw new Error(uploadData.error || 'Upload failed');
      }

      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          codebaseId: uploadData.codebaseId,
          deploymentUrl: deploymentUrl || undefined,
        }),
      });
      const analyzeData = await analyzeRes.json();

      if (!analyzeData.success) {
        throw new Error(analyzeData.error || 'Analysis failed');
      }

      router.push(`/analysis/${analyzeData.analysisId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Performance Analyzer
          </h1>
          <p className="text-gray-600">
            AI-powered analysis for React/Next.js projects
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          {/* Deployment URL (optional) */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Deployment URL (Optional)
            </label>
            <input
              type="url"
              placeholder="https://your-app.vercel.app"
              value={deploymentUrl}
              onChange={(e) => setDeploymentUrl(e.target.value)}
              disabled={uploading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Include for runtime performance analysis
            </p>
          </div>

          {/* File upload */}
          <label className="block">
            <input
              type="file"
              accept=".zip"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-blue-500 cursor-pointer transition">
              {uploading ? (
                <div>
                  <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
                  <div className="text-gray-900 font-medium mb-1">
                    Uploading & Analyzing...
                  </div>
                </div>
              ) : (
                <>
                  <svg
                    className="w-12 h-12 mx-auto mb-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <div className="text-gray-900 font-medium mb-1">
                    Click to upload
                  </div>
                  <div className="text-sm text-gray-500">
                    ZIP file (max 100MB)
                  </div>
                </>
              )}
            </div>
          </label>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p className="mb-2">Analysis includes:</p>
          <div className="flex justify-center gap-4">
            <span>🤖 AI Review</span>
            <span>🔍 AST Analysis</span>
            <span>⚡ Runtime Metrics</span>
          </div>
        </div>
      </div>
    </div>
  );
}