// app/analysis/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { use } from 'react';

interface Finding {
  pattern: string;
  severity: string;
  category: string;
  filePath: string;
  lineNumber: number;
  description: string;
  suggestion: string;
  codeSnippet: string;
}

interface Analysis {
  id: string;
  status: string;
  findings: Finding[];
  score: {
    overall: number;
    grade: string;
    byCategory: Record<string, number>;
    bySeverity: Record<string, number>;
  };
  totalFindings: number;
}

export default function AnalysisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState<Finding | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    let pollInterval: NodeJS.Timeout;

    const fetchAnalysis = async () => {
      try {
        const res = await fetch(`/api/analyze/${id}`);
        const data = await res.json();

        if (!mounted) return;

        if (data.success) {
          setAnalysis(data.analysis);
          setLoading(false);

          if (data.analysis.status === 'COMPLETED') {
            if (data.analysis.findings?.length > 0) {
              setSelected(data.analysis.findings[0]);
            }
            clearInterval(pollInterval);
          } else if (data.analysis.status === 'FAILED') {
            setError('Analysis failed');
            clearInterval(pollInterval);
          }
        } else {
          setError(data.error || 'Failed to fetch analysis');
          setLoading(false);
          clearInterval(pollInterval);
        }
      } catch (err) {
        if (!mounted) return;
        setError('Failed to fetch analysis');
        setLoading(false);
        clearInterval(pollInterval);
      }
    };

    fetchAnalysis();
    pollInterval = setInterval(fetchAnalysis, 2000);

    return () => {
      mounted = false;
      clearInterval(pollInterval);
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <div className="text-xl font-medium text-gray-900 mb-2">
            Analyzing your codebase...
          </div>
          <div className="text-gray-600">
            Running AST analysis, AI review, and performance checks
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm p-8">
          <div className="text-red-500 text-center mb-4">
            <svg
              className="w-16 h-16 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="text-xl font-medium text-gray-900 mb-2">
              Analysis Failed
            </div>
            <div className="text-gray-600">{error}</div>
          </div>
          <a
            href="/"
            className="block w-full bg-blue-500 text-white text-center py-2 rounded-lg hover:bg-blue-600 transition"
          >
            Try Again
          </a>
        </div>
      </div>
    );
  }

  if (analysis?.status === 'RUNNING') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <div className="text-xl font-medium text-gray-900 mb-2">
            Analysis in progress...
          </div>
          <div className="text-gray-600">Please wait</div>
        </div>
      </div>
    );
  }

  if (!analysis || !analysis.findings) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">No analysis data</div>
      </div>
    );
  }

  const filtered =
    filter === 'all'
      ? analysis.findings
      : analysis.findings.filter((f) => f.severity === filter);

  const severityColor: Record<string, string> = {
    critical: 'bg-red-100 text-red-800',
    high: 'bg-orange-100 text-orange-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-blue-100 text-blue-800',
  };

  const gradeColor: Record<string, string> = {
    A: 'bg-green-100 text-green-800',
    B: 'bg-green-100 text-green-800',
    C: 'bg-yellow-100 text-yellow-800',
    D: 'bg-orange-100 text-orange-800',
    F: 'bg-red-100 text-red-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  Analysis Results
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    gradeColor[analysis.score.grade]
                  }`}
                >
                  Grade {analysis.score.grade}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>{analysis.totalFindings} issues found</span>
                <span>•</span>
                <span>Score: {analysis.score.overall}/100</span>
              </div>
            </div>
            
              <a href="/"
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium"
            >
              New Analysis
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        {/* Left: Findings List */}
        <div className="flex-1">
          {/* Filters */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {['all', 'critical', 'high', 'medium', 'low'].map((sev) => (
              <button
                key={sev}
                onClick={() => setFilter(sev)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  filter === sev
                    ? 'bg-gray-900 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {sev.charAt(0).toUpperCase() + sev.slice(1)}
                {sev === 'all' && ` (${analysis.findings.length})`}
                {sev !== 'all' &&
                  ` (${analysis.score.bySeverity[sev] || 0})`}
              </button>
            ))}
          </div>

          {/* Findings */}
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-gray-500">
                No {filter !== 'all' ? filter : ''} issues found
              </div>
            ) : (
              filtered.map((finding, i) => (
                <div
                  key={i}
                  onClick={() => setSelected(finding)}
                  className={`bg-white rounded-xl p-4 cursor-pointer transition border-2 ${
                    selected === finding
                      ? 'border-blue-500 shadow-md'
                      : 'border-transparent hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="font-medium text-gray-900">
                      {finding.pattern}
                    </div>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        severityColor[finding.severity]
                      }`}
                    >
                      {finding.severity}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    {finding.description}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      {finding.filePath.split('/').pop()}
                    </span>
                    <span>Line {finding.lineNumber}</span>
                    <span className="px-2 py-0.5 bg-gray-100 rounded">
                      {finding.category}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Detail Panel */}
        {selected && (
          <div className="w-96 sticky top-24 h-fit">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-lg font-bold text-gray-900">
                    {selected.pattern}
                  </h2>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      severityColor[selected.severity]
                    }`}
                  >
                    {selected.severity}
                  </span>
                </div>
                <div className="text-sm text-gray-600 flex items-center gap-2 mb-1">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  {selected.filePath}
                </div>
                <div className="text-xs text-gray-500">
                  Line {selected.lineNumber}
                </div>
              </div>

              <div className="mb-4">
                <div className="text-sm font-medium text-gray-900 mb-2">
                  Issue
                </div>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  {selected.description}
                </div>
              </div>

              <div className="mb-4">
                <div className="text-sm font-medium text-gray-900 mb-2">
                  💡 Suggestion
                </div>
                <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-100">
                  {selected.suggestion}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-900 mb-2">
                  Code
                </div>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-xs overflow-x-auto">
                  {selected.codeSnippet}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}