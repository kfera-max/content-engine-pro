import { supabaseAdmin, Env } from './_supabase';

export type ActionCategory = 'auth' | 'module' | 'billing' | 'settings' | 'data' | 'api' | 'security';
export type ActionStatus = 'success' | 'failure' | 'partial' | 'pending';
export type ActorType = 'user' | 'system' | 'api' | 'admin';

export interface AuditLogEntry {
  tenant_id: string;
  user_id?: string;
  actor_type?: ActorType;
  actor_id?: string;
  actor_email?: string;
  action_type: string;
  action_category: ActionCategory;
  resource_type?: string;
  resource_id?: string;
  resource_name?: string;
  old_value?: any;
  new_value?: any;
  ip_address?: string;
  user_agent?: string;
  request_id?: string;
  session_id?: string;
  status?: ActionStatus;
  error_message?: string;
  duration_ms?: number;
  metadata?: Record<string, any>;
}

/**
 * Comprehensive audit logging class
 */
export class AuditLogger {
  private env: Env;
  private requestId: string;
  private sessionId?: string;
  private ipAddress?: string;
  private userAgent?: string;
  private startTime: number;

  constructor(env: Env, request?: Request) {
    this.env = env;
    this.requestId = this.generateRequestId();
    this.startTime = Date.now();

    if (request) {
      this.extractRequestInfo(request);
    }
  }

  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Extract information from request
   */
  private extractRequestInfo(request: Request): void {
    // Get IP address
    this.ipAddress =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0] ||
      request.headers.get('x-real-ip') ||
      undefined;

    // Get user agent
    this.userAgent = request.headers.get('user-agent') || undefined;

    // Get session ID if present
    this.sessionId = request.headers.get('x-session-id') || undefined;
  }

  /**
   * Log an audit entry
   */
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      const supabase = supabaseAdmin(this.env);

      // Calculate duration if not provided
      if (!entry.duration_ms && this.startTime) {
        entry.duration_ms = Date.now() - this.startTime;
      }

      // Add request context
      const fullEntry = {
        ...entry,
        request_id: this.requestId,
        session_id: this.sessionId || entry.session_id,
        ip_address: this.ipAddress || entry.ip_address,
        user_agent: this.userAgent || entry.user_agent,
        created_at: new Date().toISOString()
      };

      // Insert audit log
      const { error } = await supabase
        .from('audit_logs')
        .insert(fullEntry);

      if (error) {
        console.error('Failed to write audit log:', error);
      }
    } catch (error) {
      // Don't let audit logging failures break the application
      console.error('Audit logging error:', error);
    }
  }

  /**
   * Log authentication event
   */
  async logAuth(
    tenantId: string,
    action: string,
    status: ActionStatus,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `auth.${action}`,
      action_category: 'auth',
      status,
      metadata
    });
  }

  /**
   * Log module event
   */
  async logModule(
    tenantId: string,
    action: string,
    moduleId: string,
    moduleName: string,
    status: ActionStatus,
    oldValue?: any,
    newValue?: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `module.${action}`,
      action_category: 'module',
      resource_type: 'module',
      resource_id: moduleId,
      resource_name: moduleName,
      old_value: oldValue,
      new_value: newValue,
      status,
      metadata
    });
  }

  /**
   * Log billing event
   */
  async logBilling(
    tenantId: string,
    action: string,
    resourceId: string,
    amount?: number,
    status: ActionStatus = 'success',
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `billing.${action}`,
      action_category: 'billing',
      resource_type: 'subscription',
      resource_id: resourceId,
      status,
      metadata: {
        ...metadata,
        amount_cents: amount
      }
    });
  }

  /**
   * Log API call
   */
  async logAPI(
    tenantId: string,
    endpoint: string,
    method: string,
    status: ActionStatus,
    responseCode?: number,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `api.${method.toLowerCase()}`,
      action_category: 'api',
      resource_type: 'endpoint',
      resource_name: endpoint,
      status,
      metadata: {
        ...metadata,
        response_code: responseCode,
        method
      }
    });
  }

  /**
   * Log security event
   */
  async logSecurity(
    tenantId: string,
    action: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    status: ActionStatus,
    details?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `security.${action}`,
      action_category: 'security',
      status,
      error_message: details,
      metadata: {
        ...metadata,
        severity
      }
    });
  }

  /**
   * Log data operation
   */
  async logData(
    tenantId: string,
    operation: 'create' | 'read' | 'update' | 'delete',
    resourceType: string,
    resourceId: string,
    status: ActionStatus,
    oldValue?: any,
    newValue?: any,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      action_type: `data.${operation}`,
      action_category: 'data',
      resource_type: resourceType,
      resource_id: resourceId,
      old_value: oldValue,
      new_value: newValue,
      status,
      metadata
    });
  }

  /**
   * Log settings change
   */
  async logSettings(
    tenantId: string,
    settingName: string,
    oldValue: any,
    newValue: any,
    userId?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      tenant_id: tenantId,
      user_id: userId,
      action_type: 'settings.update',
      action_category: 'settings',
      resource_type: 'setting',
      resource_name: settingName,
      old_value: oldValue,
      new_value: newValue,
      status: 'success',
      metadata
    });
  }

  /**
   * Create batch logger for multiple operations
   */
  createBatch(): BatchAuditLogger {
    return new BatchAuditLogger(this.env, this.requestId, {
      sessionId: this.sessionId,
      ipAddress: this.ipAddress,
      userAgent: this.userAgent
    });
  }
}

/**
 * Batch audit logger for multiple related operations
 */
export class BatchAuditLogger {
  private env: Env;
  private requestId: string;
  private context: {
    sessionId?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  private entries: AuditLogEntry[] = [];

  constructor(
    env: Env,
    requestId: string,
    context: {
      sessionId?: string;
      ipAddress?: string;
      userAgent?: string;
    }
  ) {
    this.env = env;
    this.requestId = requestId;
    this.context = context;
  }

  /**
   * Add entry to batch
   */
  add(entry: AuditLogEntry): void {
    this.entries.push({
      ...entry,
      request_id: this.requestId,
      session_id: this.context.sessionId || entry.session_id,
      ip_address: this.context.ipAddress || entry.ip_address,
      user_agent: this.context.userAgent || entry.user_agent
    });
  }

  /**
   * Flush all entries to database
   */
  async flush(): Promise<void> {
    if (this.entries.length === 0) return;

    try {
      const supabase = supabaseAdmin(this.env);

      const { error } = await supabase
        .from('audit_logs')
        .insert(this.entries);

      if (error) {
        console.error('Failed to write batch audit logs:', error);
      }

      // Clear entries after successful flush
      this.entries = [];
    } catch (error) {
      console.error('Batch audit logging error:', error);
    }
  }

  /**
   * Get number of pending entries
   */
  get pendingCount(): number {
    return this.entries.length;
  }
}

/**
 * Middleware for automatic audit logging
 */
export function withAuditLogging<T extends { env: Env }>(
  handler: (context: T & { audit: AuditLogger }) => Promise<Response>
): (context: T) => Promise<Response> {
  return async (context: T) => {
    const audit = new AuditLogger(context.env, (context as any).request);

    try {
      // Add audit logger to context
      const enhancedContext = {
        ...context,
        audit
      };

      // Call handler
      const response = await handler(enhancedContext);

      // Log successful API call
      const tenantId = await getTenantIdFromContext(context);
      if (tenantId) {
        await audit.logAPI(
          tenantId,
          (context as any).request?.url || 'unknown',
          (context as any).request?.method || 'unknown',
          'success',
          response.status
        );
      }

      return response;
    } catch (error) {
      // Log failed API call
      const tenantId = await getTenantIdFromContext(context);
      if (tenantId) {
        await audit.logAPI(
          tenantId,
          (context as any).request?.url || 'unknown',
          (context as any).request?.method || 'unknown',
          'failure',
          500,
          { error: error.message }
        );
      }

      throw error;
    }
  };
}

/**
 * Helper to get tenant ID from context
 */
async function getTenantIdFromContext(context: any): Promise<string | null> {
  if (context.request) {
    const { getTenantId } = await import('./_supabase');
    return getTenantId(context.request, context.env);
  }
  return null;
}

/**
 * Query audit logs
 */
export async function queryAuditLogs(
  env: Env,
  filters: {
    tenantId?: string;
    userId?: string;
    actionType?: string;
    actionCategory?: ActionCategory;
    resourceType?: string;
    resourceId?: string;
    status?: ActionStatus;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
  }
): Promise<AuditLogEntry[]> {
  const supabase = supabaseAdmin(env);

  let query = supabase
    .from('audit_logs')
    .select('*');

  // Apply filters
  if (filters.tenantId) {
    query = query.eq('tenant_id', filters.tenantId);
  }
  if (filters.userId) {
    query = query.eq('user_id', filters.userId);
  }
  if (filters.actionType) {
    query = query.eq('action_type', filters.actionType);
  }
  if (filters.actionCategory) {
    query = query.eq('action_category', filters.actionCategory);
  }
  if (filters.resourceType) {
    query = query.eq('resource_type', filters.resourceType);
  }
  if (filters.resourceId) {
    query = query.eq('resource_id', filters.resourceId);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  }
  if (filters.startDate) {
    query = query.gte('created_at', filters.startDate);
  }
  if (filters.endDate) {
    query = query.lte('created_at', filters.endDate);
  }

  // Apply pagination
  query = query
    .order('created_at', { ascending: false })
    .limit(filters.limit || 100)
    .range(
      filters.offset || 0,
      (filters.offset || 0) + (filters.limit || 100) - 1
    );

  const { data, error } = await query;

  if (error) {
    console.error('Failed to query audit logs:', error);
    return [];
  }

  return data || [];
}

/**
 * Generate audit report
 */
export async function generateAuditReport(
  env: Env,
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<{
  summary: Record<string, any>;
  details: AuditLogEntry[];
}> {
  const logs = await queryAuditLogs(env, {
    tenantId,
    startDate,
    endDate,
    limit: 1000
  });

  // Generate summary statistics
  const summary = {
    total_events: logs.length,
    by_category: {},
    by_status: {},
    by_user: {},
    top_actions: [],
    error_rate: 0
  };

  // Calculate statistics
  const categoryCount: Record<string, number> = {};
  const statusCount: Record<string, number> = {};
  const userCount: Record<string, number> = {};
  const actionCount: Record<string, number> = {};

  for (const log of logs) {
    // Count by category
    categoryCount[log.action_category] = (categoryCount[log.action_category] || 0) + 1;

    // Count by status
    statusCount[log.status || 'unknown'] = (statusCount[log.status || 'unknown'] || 0) + 1;

    // Count by user
    if (log.user_id) {
      userCount[log.user_id] = (userCount[log.user_id] || 0) + 1;
    }

    // Count by action
    actionCount[log.action_type] = (actionCount[log.action_type] || 0) + 1;
  }

  summary.by_category = categoryCount;
  summary.by_status = statusCount;
  summary.by_user = userCount;
  summary.top_actions = Object.entries(actionCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([action, count]) => ({ action, count }));

  // Calculate error rate
  const errorCount = statusCount['failure'] || 0;
  summary.error_rate = logs.length > 0 ? (errorCount / logs.length) * 100 : 0;

  return {
    summary,
    details: logs
  };
}