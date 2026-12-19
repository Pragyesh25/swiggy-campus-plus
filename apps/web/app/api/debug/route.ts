import { NextRequest } from 'next/server';
import { mcpGateway } from '@campus-plus/mcp';
import { apiSuccess, checkRateLimit, extractModeOverride, simProvenance } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  const diagnostics = await mcpGateway.getDiagnostics(extractModeOverride(req));
  return apiSuccess(diagnostics, simProvenance());
}
