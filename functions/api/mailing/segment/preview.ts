import { supabaseAdmin } from '../../../_supabase';
import { requireUser } from '../../../_auth';
import { canModuleAction } from '../../../_rbac';
import { Env } from '../../../_supabase';

// DSL to SQL converter with whitelisted fields
const ALLOWED_FIELDS = [
  'age', 'gender', 'country', 'city', 'language',
  'subscription_tier', 'signup_date', 'last_activity',
  'email_verified', 'total_purchases', 'ltv'
];

const ALLOWED_OPERATORS = ['=', '!=', '>', '<', '>=', '<=', 'IN', 'NOT IN', 'LIKE', 'BETWEEN'];

interface DslNode {
  type: 'and' | 'or' | 'condition';
  field?: string;
  operator?: string;
  value?: any;
  children?: DslNode[];
}

function parseDsl(dsl: string): DslNode {
  // Simple DSL parser for conditions like:
  // age > 25 AND (country = 'US' OR country = 'CA') AND subscription_tier IN ('pro', 'enterprise')

  const tokens = dsl.match(/\w+|'[^']*'|"[^"]*"|\(|\)|AND|OR|>=|<=|!=|=|>|<|IN|NOT IN|LIKE|BETWEEN/gi) || [];
  let index = 0;

  function parseExpression(): DslNode {
    return parseOr();
  }

  function parseOr(): DslNode {
    let left = parseAnd();

    while (index < tokens.length && tokens[index]?.toUpperCase() === 'OR') {
      index++; // consume OR
      const right = parseAnd();
      left = {
        type: 'or',
        children: [left, right]
      };
    }

    return left;
  }

  function parseAnd(): DslNode {
    let left = parseTerm();

    while (index < tokens.length && tokens[index]?.toUpperCase() === 'AND') {
      index++; // consume AND
      const right = parseTerm();
      left = {
        type: 'and',
        children: [left, right]
      };
    }

    return left;
  }

  function parseTerm(): DslNode {
    if (tokens[index] === '(') {
      index++; // consume (
      const expr = parseExpression();
      if (tokens[index] === ')') {
        index++; // consume )
      }
      return expr;
    }

    // Parse condition: field operator value
    const field = tokens[index++];
    if (!field || !ALLOWED_FIELDS.includes(field.toLowerCase())) {
      throw new Error(`Invalid field: ${field}`);
    }

    let operator = tokens[index++]?.toUpperCase();
    if (operator === 'NOT' && tokens[index]?.toUpperCase() === 'IN') {
      operator = 'NOT IN';
      index++;
    }

    if (!operator || !ALLOWED_OPERATORS.includes(operator)) {
      throw new Error(`Invalid operator: ${operator}`);
    }

    let value: any;
    if (operator === 'IN' || operator === 'NOT IN') {
      // Parse list (value1, value2, ...)
      if (tokens[index] !== '(') {
        throw new Error('Expected ( after IN/NOT IN');
      }
      index++; // consume (
      const values = [];
      while (index < tokens.length && tokens[index] !== ')') {
        const val = tokens[index++];
        if (val !== ',') {
          values.push(val.replace(/^['"]|['"]$/g, ''));
        }
      }
      index++; // consume )
      value = values;
    } else if (operator === 'BETWEEN') {
      // Parse BETWEEN value1 AND value2
      const val1 = tokens[index++];
      if (tokens[index++]?.toUpperCase() !== 'AND') {
        throw new Error('Expected AND in BETWEEN clause');
      }
      const val2 = tokens[index++];
      value = [val1, val2].map(v => v.replace(/^['"]|['"]$/g, ''));
    } else {
      value = tokens[index++]?.replace(/^['"]|['"]$/g, '');
    }

    return {
      type: 'condition',
      field: field.toLowerCase(),
      operator,
      value
    };
  }

  return parseExpression();
}

function dslToSql(node: DslNode, params: any[]): string {
  if (node.type === 'condition') {
    const paramIndex = params.length + 1;

    if (node.operator === 'IN' || node.operator === 'NOT IN') {
      const placeholders = node.value.map((_: any, i: number) => `$${paramIndex + i}`).join(', ');
      params.push(...node.value);
      return `${node.field} ${node.operator} (${placeholders})`;
    } else if (node.operator === 'BETWEEN') {
      params.push(node.value[0], node.value[1]);
      return `${node.field} BETWEEN $${paramIndex} AND $${paramIndex + 1}`;
    } else {
      params.push(node.value);
      return `${node.field} ${node.operator} $${paramIndex}`;
    }
  }

  if (node.type === 'and') {
    const conditions = node.children!.map(child => dslToSql(child, params));
    return `(${conditions.join(' AND ')})`;
  }

  if (node.type === 'or') {
    const conditions = node.children!.map(child => dslToSql(child, params));
    return `(${conditions.join(' OR ')})`;
  }

  return '';
}

// POST /api/mailing/segment/preview - Preview segment with DSL
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    const user = await requireUser(env, request);
    const { tenant_id, dsl, limit = 100 } = await request.json();

    if (!tenant_id || !dsl) {
      return new Response(JSON.stringify({
        error: 'INVALID_REQUEST',
        message: 'tenant_id and dsl are required'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if user has mailing analyst or manager permission
    const hasPermission = await canModuleAction(
      env,
      user.id,
      tenant_id,
      'mailing',
      ['analyst', 'manager']
    );

    if (!hasPermission) {
      return new Response(JSON.stringify({
        error: 'FORBIDDEN',
        message: 'You need mailing analyst permission to preview segments'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const sb = supabaseAdmin(env);

    try {
      // Parse DSL and convert to SQL
      const ast = parseDsl(dsl);
      const params: any[] = [];
      const whereClause = dslToSql(ast, params);

      // Build preview query
      const query = `
        SELECT
          u.id,
          u.email,
          u.full_name,
          u.age,
          u.gender,
          u.country,
          u.city,
          u.language,
          u.subscription_tier,
          u.signup_date,
          u.last_activity,
          u.email_verified,
          u.total_purchases,
          u.ltv
        FROM users u
        WHERE u.tenant_id = $1
          AND ${whereClause}
        LIMIT $${params.length + 2}
      `;

      // Execute query with parameters
      const { data: users, error: queryError } = await sb
        .rpc('execute_raw_sql', {
          query_text: query,
          query_params: [tenant_id, ...params, limit]
        });

      if (queryError) {
        console.error('Query execution error:', queryError);
        return new Response(JSON.stringify({
          error: 'QUERY_ERROR',
          message: 'Failed to execute segment query',
          details: queryError.message
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM users u
        WHERE u.tenant_id = $1
          AND ${whereClause}
      `;

      const { data: countResult, error: countError } = await sb
        .rpc('execute_raw_sql', {
          query_text: countQuery,
          query_params: [tenant_id, ...params]
        });

      const totalCount = countResult?.[0]?.total || 0;

      // Log the preview
      await sb
        .from('audit_logs')
        .insert({
          tenant_id,
          performed_by_user_id: user.id,
          action_type: 'mailing.segment_preview',
          action_category: 'module',
          resource_type: 'mailing_segment',
          status: 'success',
          metadata: {
            dsl,
            where_clause: whereClause,
            preview_count: users?.length || 0,
            total_count: totalCount
          }
        });

      return Response.json({
        users: users || [],
        total_count: totalCount,
        preview_count: users?.length || 0,
        dsl,
        sql_where: whereClause
      });

    } catch (parseError: any) {
      console.error('DSL parsing error:', parseError);
      return new Response(JSON.stringify({
        error: 'PARSE_ERROR',
        message: 'Invalid DSL syntax',
        details: parseError.message
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Segment preview error:', error);
    return new Response(JSON.stringify({
      error: 'INTERNAL_ERROR',
      message: 'Failed to preview segment'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};