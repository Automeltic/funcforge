'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  FunctionDTO,
  FunctionVersionDTO,
  DeploymentDTO,
  MetricsResponse,
  CloudCredentialDTO,
  PipelineDTO,
  CostSummary,
  ColdStartInsight,
  CloudProvider,
  Runtime,
  FunctionConfig,
  Environment,
} from '@funcforge/shared';

export const qk = {
  functions: ['functions'] as const,
  function: (id: string) => ['functions', id] as const,
  versions: (id: string) => ['functions', id, 'versions'] as const,
  deployments: (id: string) => ['functions', id, 'deployments'] as const,
  metrics: (id: string, hours: number) => ['functions', id, 'metrics', hours] as const,
  credentials: ['credentials'] as const,
  pipelines: ['pipelines'] as const,
  pipeline: (id: string) => ['pipelines', id] as const,
  cost: ['metrics', 'cost'] as const,
  coldStarts: ['metrics', 'cold-starts'] as const,
  templates: ['env-templates'] as const,
  projects: ['projects'] as const,
  org: ['orgs', 'me'] as const,
};

export function useFunctions() {
  return useQuery({
    queryKey: qk.functions,
    queryFn: async () => (await api.get<FunctionDTO[]>('/functions')).data,
  });
}

export function useFunction(id: string) {
  return useQuery({
    queryKey: qk.function(id),
    queryFn: async () => (await api.get<FunctionDTO & { versions: FunctionVersionDTO[] }>(`/functions/${id}`)).data,
    enabled: !!id,
  });
}

export function useCreateFunction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { name: string; runtime: Runtime; cloudTarget: CloudProvider; projectId?: string }) =>
      (await api.post<FunctionDTO>('/functions', dto)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.functions }),
  });
}

export function useDeleteFunction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/functions/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.functions }),
  });
}

export function useCreateVersion(functionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { code: string; config: FunctionConfig; versionTag?: string }) =>
      (await api.post<FunctionVersionDTO>(`/functions/${functionId}/versions`, dto)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.versions(functionId) });
      qc.invalidateQueries({ queryKey: qk.function(functionId) });
    },
  });
}

export function useInvokeFunction(functionId: string) {
  return useMutation({
    mutationFn: async (payload: unknown) =>
      (await api.post<{ statusCode: number; body: string; durationMs: number; coldStart: boolean }>(
        `/functions/${functionId}/invoke`,
        { payload },
      )).data,
  });
}

export function useDeployments(functionId: string) {
  return useQuery({
    queryKey: qk.deployments(functionId),
    queryFn: async () => (await api.get<DeploymentDTO[]>(`/functions/${functionId}/deployments`)).data,
    enabled: !!functionId,
  });
}

export function useDeploy(functionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { versionId: string; environment: Environment; rollbackOnError?: boolean }) =>
      (await api.post<{ deploymentId: string; status: string }>(`/functions/${functionId}/deploy`, dto)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.deployments(functionId) }),
  });
}

export function useRollback(functionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post<DeploymentDTO>(`/functions/${functionId}/rollback`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.deployments(functionId) });
      qc.invalidateQueries({ queryKey: qk.versions(functionId) });
      qc.invalidateQueries({ queryKey: qk.function(functionId) });
    },
  });
}

export function useMetrics(functionId: string, hours = 24) {
  return useQuery({
    queryKey: qk.metrics(functionId, hours),
    queryFn: async () => (await api.get<MetricsResponse>(`/functions/${functionId}/metrics?hours=${hours}`)).data,
    enabled: !!functionId,
    refetchInterval: 30_000,
  });
}

export function useCredentials() {
  return useQuery({
    queryKey: qk.credentials,
    queryFn: async () => (await api.get<CloudCredentialDTO[]>('/credentials')).data,
  });
}

export function useUpsertCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { provider: CloudProvider; payload: Record<string, unknown> }) =>
      (await api.post('/credentials', dto)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.credentials }),
  });
}

export function useDeleteCredential() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/credentials/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.credentials }),
  });
}

export function usePipelines() {
  return useQuery({
    queryKey: qk.pipelines,
    queryFn: async () => (await api.get<PipelineDTO[]>('/pipelines')).data,
  });
}

export function usePipeline(id: string) {
  return useQuery({
    queryKey: qk.pipeline(id),
    queryFn: async () => (await api.get<PipelineDTO>(`/pipelines/${id}`)).data,
    enabled: !!id,
  });
}

export function useCreatePipeline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { name: string; graph: { nodes: any[]; edges: any[] } }) =>
      (await api.post<PipelineDTO>('/pipelines', dto)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.pipelines }),
  });
}

export function useUpdatePipeline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...dto }: { id: string; name?: string; graph?: { nodes: any[]; edges: any[] } }) =>
      (await api.put<PipelineDTO>(`/pipelines/${id}`, dto)).data,
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: qk.pipelines });
      qc.invalidateQueries({ queryKey: qk.pipeline(p.id) });
    },
  });
}

export function useDeletePipeline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/pipelines/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.pipelines }),
  });
}

export function useCostSummary() {
  return useQuery({
    queryKey: qk.cost,
    queryFn: async () => (await api.get<CostSummary[]>('/metrics/cost')).data,
  });
}

export function useColdStartInsights() {
  return useQuery({
    queryKey: qk.coldStarts,
    queryFn: async () => (await api.get<ColdStartInsight[]>('/metrics/cold-starts')).data,
  });
}

export function useEnvTemplates() {
  return useQuery({
    queryKey: qk.templates,
    queryFn: async () => (await api.get('/env-templates')).data,
  });
}

export function useProjects() {
  return useQuery({
    queryKey: qk.projects,
    queryFn: async () => (await api.get('/projects')).data,
  });
}

export function useOrg() {
  return useQuery({
    queryKey: qk.org,
    queryFn: async () => (await api.get('/orgs/me')).data,
  });
}