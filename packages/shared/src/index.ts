export const CLOUD_PROVIDERS = ['aws', 'azure', 'gcp'] as const;
export type CloudProvider = (typeof CLOUD_PROVIDERS)[number];

export const RUNTIMES = ['nodejs18', 'nodejs20', 'python3.9', 'python3.11'] as const;
export type Runtime = (typeof RUNTIMES)[number];

export const ENVIRONMENTS = ['dev', 'staging', 'production'] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export const DEPLOYMENT_STATUSES = [
  'queued',
  'packaging',
  'deploying',
  'succeeded',
  'failed',
  'rolled_back',
] as const;
export type DeploymentStatus = (typeof DEPLOYMENT_STATUSES)[number];

export const VERSION_STATUSES = ['active', 'inactive', 'failed'] as const;
export type VersionStatus = (typeof VERSION_STATUSES)[number];

export interface FunctionConfig {
  memory: number;
  timeout: number;
  envVars: Record<string, string>;
  concurrency?: number;
}

export interface FunctionVersionDTO {
  id: string;
  functionId: string;
  versionTag: string;
  code: string;
  config: FunctionConfig;
  status: VersionStatus;
  createdAt: string;
}

export interface FunctionDTO {
  id: string;
  orgId: string;
  name: string;
  runtime: Runtime;
  cloudTarget: CloudProvider;
  currentVersionId: string | null;
  createdAt: string;
}

export interface DeploymentDTO {
  id: string;
  functionId: string;
  versionId: string;
  environment: Environment;
  status: DeploymentStatus;
  cloudDeploymentId: string | null;
  errorMessage: string | null;
  rollbackOnError: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface CloudCredentialDTO {
  id: string;
  orgId: string;
  provider: CloudProvider;
  createdAt: string;
}

export interface PipelineDTO {
  id: string;
  orgId: string;
  name: string;
  graph: PipelineGraph;
  createdAt: string;
}

export interface PipelineGraph {
  nodes: PipelineNode[];
  edges: PipelineEdge[];
}

export interface PipelineNode {
  id: string;
  type: 'trigger' | 'function' | 'integration';
  subtype: string;
  label: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}

export interface PipelineEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface MetricsPoint {
  timestamp: string;
  value: number;
}

export interface MetricsResponse {
  functionId: string;
  window: string;
  data: {
    invocations: MetricsPoint[];
    errors: MetricsPoint[];
    coldStarts: MetricsPoint[];
    durations: MetricsPoint[];
  };
}

export interface RealtimeMetricEvent {
  functionId: string;
  timestamp: string;
  invocations: number;
  errors: number;
  coldStarts: number;
  avgDurationMs: number;
  estimatedCostUsd: number;
}

export interface CostSummary {
  functionId: string;
  totalInvocations: number;
  estimatedCostUsd: number;
  byProvider: Record<CloudProvider, number>;
}

export interface ColdStartInsight {
  functionId: string;
  coldStartRate: number;
  totalInvocations: number;
  coldStarts: number;
  recommendation: string;
}

export interface DeploymentJobPayload {
  deploymentId: string;
  functionId: string;
  versionId: string;
  provider: CloudProvider;
  environment: Environment;
  rollbackOnError: boolean;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}