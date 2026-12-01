import React, { useState } from 'react';
import { Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { PydanticValidationDetail } from '../types/bookstore.ts';

interface ValidationPreset {
  id: string;
  label: string;
  expectedStatus: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'GET';
  path: string;
  payload: string;
  notes: string;
}

const PRESETS: ValidationPreset[] = [
  {
    id: 'valid-create',
    label: 'Valid BookCreate (ISBN-13)',
    expectedStatus: '201 Created',
    method: 'POST',
    path: '/api/books',
    notes: 'Passes all Pydantic checks including ISBN-13 checksum validation.',
    payload: JSON.stringify(
      {
        title: 'Operating Systems: Three Easy Pieces',
        author: 'Remzi H. Arpaci-Dusseau',
        isbn: '978-1-985086-59-3',
        genre: 'Engineering',
        published_year: 2018,
        price: 34.0,
        stock: 15,
        pages: 710,
        rating: 4.9,
        description: 'Foundational systems textbook covering virtualization, concurrency, and persistence.',
      },
      null,
      2
    ),
  },
  {
    id: 'bad-isbn',
    label: 'Invalid ISBN-13 Checksum',
    expectedStatus: '422 Unprocessable Entity',
    method: 'POST',
    path: '/api/books',
    notes: 'Triggers custom ISBN checksum validator returning field-level 422 error.',
    payload: JSON.stringify(
      {
        title: 'Checksum Test Book',
        author: 'Jane Doe',
        isbn: '978-0-00-000000-1',
        genre: 'Engineering',
        published_year: 2023,
        price: 29.99,
        stock: 5,
        pages: 220,
      },
      null,
      2
    ),
  },
  {
    id: 'bounds-violation',
    label: 'Negative Price & Future Year',
    expectedStatus: '422 Unprocessable Entity',
    method: 'POST',
    path: '/api/books',
    notes: 'Violates price > 0, stock >= 0, pages >= 1, and published_year <= current year.',
    payload: JSON.stringify(
      {
        title: '   ',
        author: 'Test Author',
        isbn: '978-1-4920-5635-5',
        genre: 'Sci-Fi Classics',
        published_year: 2099,
        price: -12.5,
        stock: -3,
        pages: 0,
        rating: 6.4,
      },
      null,
      2
    ),
  },
  {
    id: 'missing-fields',
    label: 'Missing Required Fields',
    expectedStatus: '422 Unprocessable Entity',
    method: 'POST',
    path: '/api/books',
    notes: 'Omits required fields to inspect Pydantic missing-field loc/msg objects.',
    payload: JSON.stringify(
      {
        title: 'Incomplete Payload',
      },
      null,
      2
    ),
  },
  {
    id: 'not-found',
    label: 'Non-Existent Book ID',
    expectedStatus: '404 Not Found',
    method: 'GET',
    path: '/api/books/99999',
    notes: 'Requests an ID that does not exist to verify 404 error handling.',
    payload: '',
  },
];

export const ValidationLabView: React.FC<{ onDataMutated: () => void }> = ({ onDataMutated }) => {
  const [selectedId, setSelectedId] = useState(PRESETS[1].id);
  const [method, setMethod] = useState<'POST' | 'PUT' | 'PATCH' | 'GET'>(PRESETS[1].method);
  const [path, setPath] = useState(PRESETS[1].path);
  const [payloadText, setPayloadText] = useState(PRESETS[1].payload);
  const [notes, setNotes] = useState(PRESETS[1].notes);

  const [running, setRunning] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseStatusText, setResponseStatusText] = useState('');
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<PydanticValidationDetail[]>([]);

  const applyPreset = (preset: ValidationPreset) => {
    setSelectedId(preset.id);
    setMethod(preset.method);
    setPath(preset.path);
    setPayloadText(preset.payload);
    setNotes(preset.notes);
    setResponseStatus(null);
    setValidationErrors([]);
    setResponseJson('');
  };

  const runTest = async () => {
    setRunning(true);
    setValidationErrors([]);
    const start = performance.now();
    try {
      const opts: RequestInit = { method };
      if (method !== 'GET') {
        opts.headers = { 'Content-Type': 'application/json' };
        opts.body = payloadText;
      }
      const res = await fetch(path, opts);
      const elapsed = Math.round(performance.now() - start);
      const text = await res.text();
      setResponseStatus(res.status);
      setResponseStatusText(res.statusText);
      setDurationMs(elapsed);

      if (text) {
        try {
          const parsed = JSON.parse(text);
          setResponseJson(JSON.stringify(parsed, null, 2));
          if (res.status === 422 && Array.isArray(parsed.detail)) {
            setValidationErrors(parsed.detail);
          }
        } catch {
          setResponseJson(text);
        }
      } else {
        setResponseJson('(empty body)');
      }

      if (res.ok && method !== 'GET') {
        onDataMutated();
      }
    } catch (err) {
      setResponseStatus(0);
      setResponseStatusText('Network Error');
      setResponseJson(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Pydantic Schema Validation</span>
          <span aria-hidden="true">·</span>
          <span>HTTP 422 Diagnostics</span>
          <span aria-hidden="true">·</span>
          <span>ISBN Checksum Verification</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Validation & Error Handling Lab
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Test valid payloads alongside malformed inputs to inspect field-level{' '}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">422 Unprocessable Entity</code>{' '}
          responses and HTTP error handling.
        </p>
      </div>

      {/* Preset selector */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedId === preset.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Request Editor */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">Request Builder</h2>
            <span className="text-xs text-slate-500">{notes}</span>
          </div>

          <div className="flex gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as 'POST' | 'PUT' | 'PATCH' | 'GET')}
              aria-label="HTTP Method"
              className="px-3 py-2 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="GET">GET</option>
            </select>
            <input
              type="text"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              aria-label="Request path"
              className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <button
              type="button"
              onClick={runTest}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Sending...' : 'Send Request'}
            </button>
          </div>

          {method !== 'GET' && (
            <div>
              <label htmlFor="validation-json-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                JSON Request Body
              </label>
              <textarea
                id="validation-json-input"
                rows={14}
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                spellCheck={false}
                className="w-full p-3.5 text-xs font-mono bg-slate-900 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          )}
        </div>

        {/* Response Inspector */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Server Response</h2>
            {responseStatus !== null && (
              <div className="flex items-center gap-2.5 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-mono font-semibold ${
                    responseStatus >= 200 && responseStatus < 300
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {responseStatus >= 200 && responseStatus < 300 ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  HTTP {responseStatus} {responseStatusText}
                </span>
                {durationMs !== null && (
                  <span className="font-mono tabular-nums text-slate-500">{durationMs} ms</span>
                )}
              </div>
            )}
          </div>

          {responseStatus === null ? (
            <div className="py-16 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Click <span className="font-semibold text-slate-700">Send Request</span> to execute
              the selected payload against the live validation engine.
            </div>
          ) : (
            <div className="space-y-4">
              {validationErrors.length > 0 && (
                <div className="border border-rose-200 rounded-lg overflow-hidden">
                  <div className="bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900 border-b border-rose-200">
                    Validation Failures ({validationErrors.length})
                  </div>
                  <div className="divide-y divide-rose-100">
                    {validationErrors.map((err, index) => (
                      <div key={index} className="px-3.5 py-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900">
                            {err.loc.join('.')}
                          </span>
                          <span className="font-mono text-rose-700">{err.type}</span>
                        </div>
                        <p className="text-slate-700">{err.msg}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">Raw JSON Body</div>
                <pre className="p-3.5 text-xs font-mono bg-slate-900 text-slate-100 rounded-lg overflow-x-auto max-h-96">
                  {responseJson}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
