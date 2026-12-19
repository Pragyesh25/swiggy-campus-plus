import { NextRequest } from 'next/server';
import { getDemoMode, mcpGateway } from '@campus-plus/mcp';
import { apiSuccess, checkRateLimit, extractModeOverride, simProvenance } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  const modeOverride = extractModeOverride(req);
  const diagnostics = await mcpGateway.getDiagnostics(modeOverride);

  return apiSuccess(
    {
      status: 'ok',
      mode: getDemoMode(modeOverride),
      mcpReachable: null,
      mcpConfigured: diagnostics.mcpConfigured,
      buildId: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local-dev',
      timestamp: new Date().toISOString(),
    },
    simProvenance(),
  );
}
