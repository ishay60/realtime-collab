const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface RequestOptions extends RequestInit {
  data?: unknown;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { data, headers: customHeaders, ...rest } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  const config: RequestInit = {
    ...rest,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  };

  const response = await fetch(`${API_URL}${endpoint}`, config);

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: 'An error occurred',
    }));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'POST', data }),

  patch: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'PATCH', data }),

  put: <T>(endpoint: string, data?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'PUT', data }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
};

// Document API
export const documentsApi = {
  list: () => api.get<{ success: boolean; data: Document[] }>('/api/documents'),

  get: (id: string) =>
    api.get<{ success: boolean; data: Document }>(`/api/documents/${id}`),

  create: (data: { title?: string; parentId?: string | null }) =>
    api.post<{ success: boolean; data: Document }>('/api/documents', data),

  update: (id: string, data: { title?: string; icon?: string }) =>
    api.patch<{ success: boolean; data: Document }>(`/api/documents/${id}`, data),

  delete: (id: string) => api.delete(`/api/documents/${id}`),

  getTree: () =>
    api.get<{ success: boolean; data: TreeNode[] }>('/api/documents/tree'),

  getVersions: (id: string) =>
    api.get<{ success: boolean; data: Version[] }>(`/api/documents/${id}/versions`),

  restore: (id: string, versionId: string) =>
    api.post(`/api/documents/${id}/restore/${versionId}`),

  duplicate: (id: string) =>
    api.post<{ success: boolean; data: Document }>(`/api/documents/${id}/duplicate`),

  move: (id: string, parentId: string | null) =>
    api.post(`/api/documents/${id}/move`, { parentId }),
};

// Types
interface Document {
  id: string;
  title: string;
  icon?: string;
  parentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface TreeNode {
  id: string;
  title: string;
  icon: string | null;
  children: TreeNode[];
}

interface Version {
  id: string;
  title: string | null;
  createdBy: string | null;
  createdAt: string;
}
