import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Play,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { OPENAPI_SPEC } from '../data/openapiSpec.ts';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface EndpointDef {
  id: string;
  method: HttpMethod;
  path: string;
  tag: 'Books' | 'System';
  summary: string;
  description: string;
  parameters: {
    name: string;
    in: 'path' | 'query';
    required?: boolean;
    type: string;
    enum?: readonly string[];
    default?: string;
    description: string;
  }[];
  defaultBody?: string;
  responses: Record<string, string>;
}

const ENDPOINTS: EndpointDef[] = [
  {
    id: 'list-books',
    method: 'GET',
    path: '/api/books',
    tag: 'Books',
    summary: 'List and filter books',
    description:
      'Retrieve paginated books with optional keyword search, genre, author, price bounds, and stock filtering.',
    parameters: [
      { name: 'q', in: 'query', type: 'string', description: 'Search title, author, ISBN, or description' },
      {
        name: 'genre',
        in: 'query',
        type: 'string',
        enum: OPENAPI_SPEC.components.schemas.GenreEnum.enum,
        description: 'Exact genre filter',
      },
      { name: 'author', in: 'query', type: 'string', description: 'Author substring filter' },
      { name: 'min_price', in: 'query', type: 'number', description: 'Minimum price (inclusive)' },
      { name: 'max_price', in: 'query', type: 'number', description: 'Maximum price (inclusive)' },
      { name: 'in_stock', in: 'query', type: 'boolean', enum: ['true', 'false'], description: 'Filter by availability' },
      {
        name: 'sort_by',
        in: 'query',
        type: 'string',
        enum: ['id', 'title', 'author', 'price', 'published_year', 'stock'],
        default: 'id',
        description: 'Sort column',
      },
      {
        name: 'order',
        in: 'query',
        type: 'string',
        enum: ['asc', 'desc'],
        default: 'asc',
        description: 'Sort order',
      },
      { name: 'limit', in: 'query', type: 'integer', default: '20', description: 'Page size (1–100)' },
      { name: 'offset', in: 'query', type: 'integer', default: '0', description: 'Pagination offset' },
    ],
    responses: {
      '200': 'PaginatedBooksResponse — matching books array and total count',
      '422': 'HTTPValidationError — invalid query parameter or min_price > max_price',
    },
  },
  {
    id: 'create-book',
    method: 'POST',
    path: '/api/books',
    tag: 'Books',
    summary: 'Create a new book',
    description:
      'Validates payload against BookCreate schema (including ISBN-10/ISBN-13 checksum) and creates a new book record.',
    parameters: [],
    defaultBody: JSON.stringify(
      {
        title: 'Fluent Python',
        author: 'Luciano Ramalho',
        isbn: '978-1-4920-5635-5',
        genre: 'Engineering',
        published_year: 2022,
        price: 54.99,
        stock: 14,
        pages: 1014,
        rating: 4.9,
        description: 'Clear, concise, and effective Python programming.',
      },
      null,
      2
    ),
    responses: {
      '201': 'BookResponse — newly created book with Location header',
      '409': 'Conflict — a book with this ISBN already exists',
      '422': 'HTTPValidationError — Pydantic-style field validation errors',
    },
  },
  {
    id: 'get-book',
    method: 'GET',
    path: '/api/books/{book_id}',
    tag: 'Books',
    summary: 'Retrieve a book by ID',
    description: 'Fetch a single book by its positive integer identifier.',
    parameters: [
      {
        name: 'book_id',
        in: 'path',
        required: true,
        type: 'integer',
        default: '1',
        description: 'Unique integer book identifier',
      },
    ],
    responses: {
      '200': 'BookResponse — full book object',
      '404': 'Not Found — book_id does not exist',
      '422': 'HTTPValidationError — invalid integer book_id',
    },
  },
  {
    id: 'replace-book',
    method: 'PUT',
    path: '/api/books/{book_id}',
    tag: 'Books',
    summary: 'Replace an existing book',
    description: 'Full replacement of an existing book record validated against BookCreate.',
    parameters: [
      {
        name: 'book_id',
        in: 'path',
        required: true,
        type: 'integer',
        default: '1',
        description: 'Unique integer book identifier',
      },
    ],
    defaultBody: JSON.stringify(
      {
        title: 'Designing Data-Intensive Applications (2nd Ed.)',
        author: 'Martin Kleppmann',
        isbn: '978-1-4493-7332-0',
        genre: 'Engineering',
        published_year: 2017,
        price: 47.5,
        stock: 20,
        pages: 616,
        rating: 4.9,
        description: 'Updated edition details for distributed systems engineering.',
      },
      null,
      2
    ),
    responses: {
      '200': 'BookResponse — updated book object',
      '404': 'Not Found — book_id does not exist',
      '409': 'Conflict — ISBN belongs to another book',
      '422': 'HTTPValidationError — schema validation failed',
    },
  },
  {
    id: 'patch-book',
    method: 'PATCH',
    path: '/api/books/{book_id}',
    tag: 'Books',
    summary: 'Partially update an existing book',
    description: 'Update one or more fields on an existing book using BookUpdate optional schema.',
    parameters: [
      {
        name: 'book_id',
        in: 'path',
        required: true,
        type: 'integer',
        default: '1',
        description: 'Unique integer book identifier',
      },
    ],
    defaultBody: JSON.stringify(
      {
        price: 41.99,
        stock: 24,
      },
      null,
      2
    ),
    responses: {
      '200': 'BookResponse — partially updated book object',
      '404': 'Not Found — book_id does not exist',
      '409': 'Conflict — ISBN belongs to another book',
      '422': 'HTTPValidationError — schema validation failed',
    },
  },
  {
    id: 'delete-book',
    method: 'DELETE',
    path: '/api/books/{book_id}',
    tag: 'Books',
    summary: 'Delete a book by ID',
    description: 'Removes a book permanently from the catalog.',
    parameters: [
      {
        name: 'book_id',
        in: 'path',
        required: true,
        type: 'integer',
        default: '1',
        description: 'Unique integer book identifier',
      },
    ],
    responses: {
      '204': 'No Content — deleted successfully (empty body)',
      '404': 'Not Found — book_id does not exist',
      '422': 'HTTPValidationError — invalid book_id',
    },
  },
  {
    id: 'health-check',
    method: 'GET',
    path: '/api/health',
    tag: 'System',
    summary: 'Service health check',
    description: 'Returns service health and current catalog record count.',
    parameters: [],
    responses: {
      '200': 'HealthResponse — service status and timestamp',
    },
  },
];

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: 'bg-sky-700 text-white',
  POST: 'bg-emerald-700 text-white',
  PUT: 'bg-amber-600 text-white',
  PATCH: 'bg-teal-700 text-white',
  DELETE: 'bg-rose-700 text-white',
};

const ROW_BORDER_STYLES: Record<HttpMethod, string> = {
  GET: 'border-sky-200 bg-sky-50/40',
  POST: 'border-emerald-200 bg-emerald-50/40',
  PUT: 'border-amber-200 bg-amber-50/40',
  PATCH: 'border-teal-200 bg-teal-50/40',
  DELETE: 'border-rose-200 bg-rose-50/40',
};

interface ExecutionResult {
  status: number;
  statusText: string;
  durationMs: number;
  url: string;
  curl: string;
  headers: Record<string, string>;
  bodyText: string;
}

const EndpointCard: React.FC<{
  endpoint: EndpointDef;
  defaultExpanded?: boolean;
  onDataMutated: () => void;
}> = ({ endpoint, defaultExpanded = false, onDataMutated }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [tryOut, setTryOut] = useState(defaultExpanded);

  const initialParams = useMemo(() => {
    const record: Record<string, string> = {};
    endpoint.parameters.forEach((p) => {
      record[p.name] = p.default ?? '';
    });
    return record;
  }, [endpoint.parameters]);

  const [paramValues, setParamValues] = useState<Record<string, string>>(initialParams);
  const [bodyValue, setBodyValue] = useState(endpoint.defaultBody ?? '');
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const executeRequest = async () => {
    setExecuting(true);
    let resolvedPath = endpoint.path;
    const queryParts: string[] = [];

    for (const p of endpoint.parameters) {
      const val = (paramValues[p.name] ?? '').trim();
      if (p.in === 'path') {
        resolvedPath = resolvedPath.replace(`{${p.name}}`, encodeURIComponent(val || '1'));
      } else if (val !== '') {
        queryParts.push(`${encodeURIComponent(p.name)}=${encodeURIComponent(val)}`);
      }
    }

    const requestUrl = queryParts.length > 0 ? `${resolvedPath}?${queryParts.join('&')}` : resolvedPath;
    const origin = window.location.origin;

    let curl = `curl -X ${endpoint.method} "${origin}${requestUrl}"`;
    const fetchOpts: RequestInit = { method: endpoint.method };

    if (endpoint.method === 'POST' || endpoint.method === 'PUT' || endpoint.method === 'PATCH') {
      fetchOpts.headers = { 'Content-Type': 'application/json' };
      fetchOpts.body = bodyValue;
      curl += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyValue.replace(/'/g, "'\\''")}'`;
    }

    const start = performance.now();
    try {
      const response = await fetch(requestUrl, fetchOpts);
      const durationMs = Math.round(performance.now() - start);
      const rawText = await response.text();
      let formattedBody = rawText;
      if (rawText) {
        try {
          formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch {
          formattedBody = rawText;
        }
      }

      const headersObj: Record<string, string> = {};
      ['content-type', 'location'].forEach((h) => {
        const v = response.headers.get(h);
        if (v) headersObj[h] = v;
      });

      setResult({
        status: response.status,
        statusText: response.statusText,
        durationMs,
        url: requestUrl,
        curl,
        headers: headersObj,
        bodyText: formattedBody || '(empty response body)',
      });

      if (response.ok && endpoint.method !== 'GET') {
        onDataMutated();
      }
    } catch (err) {
      setResult({
        status: 0,
        statusText: 'Network Error',
        durationMs: Math.round(performance.now() - start),
        url: requestUrl,
        curl,
        headers: {},
        bodyText: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleCopyCurl = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.curl);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 1800);
  };

  return (
    <div className={`border rounded-lg overflow-hidden ${ROW_BORDER_STYLES[endpoint.method]}`}>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-white/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center justify-center w-16 py-1 text-[11px] font-mono font-semibold rounded tracking-wide shrink-0 ${METHOD_STYLES[endpoint.method]}`}
          >
            {endpoint.method}
          </span>
          <span className="font-mono text-sm font-medium text-slate-900 truncate">
            {endpoint.path}
          </span>
          <span className="hidden sm:inline text-sm text-slate-600 truncate">
            {endpoint.summary}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-slate-500">
          <span className="text-xs font-medium">{endpoint.tag}</span>
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {expanded && (
        <div className="bg-white border-t border-slate-200 p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {endpoint.description}
            </p>
            <div className="flex items-center gap-2">
              {tryOut && (
                <button
                  type="button"
                  onClick={() => {
                    setParamValues(initialParams);
                    setBodyValue(endpoint.defaultBody ?? '');
                    setResult(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setTryOut((prev) => !prev)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  tryOut
                    ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'border-teal-700 bg-white text-teal-800 hover:bg-teal-50'
                }`}
              >
                {tryOut ? 'Cancel Try Out' : 'Try it out'}
              </button>
            </div>
          </div>

          {endpoint.parameters.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-slate-900 mb-2.5">Parameters</h4>
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <th className="py-2 px-3 font-medium">Name</th>
                      <th className="py-2 px-3 font-medium">In</th>
                      <th className="py-2 px-3 font-medium">Type</th>
                      <th className="py-2 px-3 font-medium">Description / Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {endpoint.parameters.map((param) => (
                      <tr key={param.name} className="align-top">
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                          {param.name}
                          {param.required && <span className="text-rose-600 ml-1">*</span>}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {param.in}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {param.type}
                        </td>
                        <td className="py-2.5 px-3 space-y-1.5">
                          <p className="text-xs text-slate-600">{param.description}</p>
                          {tryOut && (
                            param.enum ? (
                              <select
                                value={paramValues[param.name] ?? ''}
                                onChange={(e) =>
                                  setParamValues((prev) => ({
                                    ...prev,
                                    [param.name]: e.target.value,
                                  }))
                                }
                                className="w-full max-w-xs px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-700"
                              >
                                <option value="">-- unset --</option>
                                {param.enum.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={paramValues[param.name] ?? ''}
                                onChange={(e) =>
                                  setParamValues((prev) => ({
                                    ...prev,
                                    [param.name]: e.target.value,
                                  }))
                                }
                                placeholder={param.default ? `Default: ${param.default}` : `${param.name} value`}
                                className="w-full max-w-xs px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-700"
                              />
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {endpoint.defaultBody !== undefined && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-slate-900">
                  Request Body <span className="font-mono font-normal text-slate-500 ml-1">application/json</span>
                </h4>
              </div>
              {tryOut ? (
                <textarea
                  rows={11}
                  value={bodyValue}
                  onChange={(e) => setBodyValue(e.target.value)}
                  spellCheck={false}
                  className="w-full p-3 text-xs font-mono bg-slate-900 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              ) : (
                <pre className="p-3 text-xs font-mono bg-slate-50 text-slate-800 border border-slate-200 rounded-lg overflow-x-auto">
                  {endpoint.defaultBody}
                </pre>
              )}
            </div>
          )}

          {tryOut && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={executeRequest}
                disabled={executing}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {executing ? 'Executing...' : 'Execute'}
              </button>
              <span className="text-xs text-slate-500">
                Runs live against the Express REST API server
              </span>
            </div>
          )}

          {result && (
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs">
                  <span
                    className={`px-2 py-0.5 font-mono font-semibold rounded ${
                      result.status >= 200 && result.status < 300
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    HTTP {result.status} {result.statusText}
                  </span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {result.durationMs} ms
                  </span>
                  <span className="font-mono text-slate-500 truncate max-w-md">{result.url}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCurl}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCurl ? 'Copied cURL' : 'Copy cURL'}
                </button>
              </div>

              <div className="space-y-2">
                <pre className="p-3.5 text-xs font-mono bg-slate-900 text-slate-100 rounded-lg overflow-x-auto max-h-80">
                  {result.bodyText}
                </pre>
                {Object.keys(result.headers).length > 0 && (
                  <div className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                    {Object.entries(result.headers).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-slate-900 font-medium">{k}:</span> {v}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-2">Responses</h4>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
              {Object.entries(endpoint.responses).map(([code, desc]) => (
                <div key={code} className="px-3.5 py-2.5 flex items-baseline gap-4">
                  <span
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      code.startsWith('2') ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {code}
                  </span>
                  <span className="text-slate-700">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SwaggerDocsView: React.FC<{ onDataMutated: () => void }> = ({ onDataMutated }) => {
  const [openSchema, setOpenSchema] = useState<string | null>('BookCreate');

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>OpenAPI 3.1.0</span>
            <span aria-hidden="true">·</span>
            <span>Pydantic-Style Validation</span>
            <span aria-hidden="true">·</span>
            <span>Zero API Keys or Tokens</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            BookStore REST API — Swagger /docs
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
            Interactive OpenAPI documentation for testing asynchronous BookStore CRUD operations,
            query filtering, and strict schema validation directly against the live server.
          </p>
        </div>

        <a
          href="/openapi.json"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View /openapi.json
        </a>
      </div>

      <section className="space-y-3" aria-label="API Endpoints">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Endpoints</h2>
          <span className="text-xs text-slate-500 tabular-nums">{ENDPOINTS.length} operations</span>
        </div>

        <div className="space-y-2.5">
          {ENDPOINTS.map((ep, idx) => (
            <EndpointCard
              key={ep.id}
              endpoint={ep}
              defaultExpanded={idx === 0}
              onDataMutated={onDataMutated}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3 pt-4 border-t border-slate-200" aria-label="OpenAPI Schemas">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Schemas (Pydantic Models)</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {Object.keys(OPENAPI_SPEC.components.schemas).length} models
          </span>
        </div>

        <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
          {Object.entries(OPENAPI_SPEC.components.schemas).map(([name, schema]) => {
            const isOpen = openSchema === name;
            return (
              <div key={name}>
                <button
                  type="button"
                  onClick={() => setOpenSchema(isOpen ? null : name)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="font-mono text-sm font-semibold text-slate-900">{name}</span>
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4">
                    <pre className="p-3.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg overflow-x-auto text-slate-800">
                      {JSON.stringify(schema, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
