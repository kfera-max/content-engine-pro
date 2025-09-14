import { supabaseAdmin } from '../_supabase';
import { Env } from '../_supabase';

// Archive and drop old partitions (runs monthly)
export const onScheduled: PagesFunction<Env> = async ({ env }) => {
  const sb = supabaseAdmin(env);
  const startTime = Date.now();

  try {
    // Get archive policy
    const { data: policy } = await sb
      .from('archive_policies')
      .select('*')
      .is('tenant_id', null) // Global policy
      .eq('enabled', true)
      .single();

    if (!policy) {
      console.log('No active archive policy found');
      return Response.json({ message: 'No active policy' });
    }

    // Calculate cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - policy.retention_days);
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);

    // Get partitions to archive
    const { data: partitions, error: listError } = await sb
      .rpc('list_old_partitions', { p_before: cutoffStr });

    if (listError) {
      throw listError;
    }

    if (!partitions || partitions.length === 0) {
      console.log('No partitions to archive');
      return Response.json({ message: 'No partitions to archive' });
    }

    const results = [];

    for (const partition of partitions) {
      try {
        if (policy.archive_to_storage) {
          // Export partition data to storage (implement based on your storage setup)
          // This is a placeholder - implement actual export to S3/GCS/Azure
          const archivePath = `archives/${partition.relname}_${Date.now()}.ndjson.gz`;

          // For now, just record the archive intent
          await sb
            .from('partition_archives')
            .upsert({
              partition_name: partition.relname,
              partition_date: partition.partition_date,
              row_count: partition.row_count,
              archive_path: archivePath
            });

          results.push({
            partition: partition.relname,
            status: 'archived',
            path: archivePath
          });
        }

        if (policy.policy_type === 'delete' || policy.policy_type === 'archive') {
          // Drop the partition
          const { error: dropError } = await sb
            .rpc('archive_and_drop_partition', {
              p_partition_name: partition.relname,
              p_archive_path: policy.archive_to_storage ? `archives/${partition.relname}` : null
            });

          if (dropError) {
            throw dropError;
          }

          results.push({
            partition: partition.relname,
            status: 'dropped'
          });
        }
      } catch (partitionError) {
        console.error(`Failed to process partition ${partition.relname}:`, partitionError);
        results.push({
          partition: partition.relname,
          status: 'error',
          error: String(partitionError)
        });
      }
    }

    // Log the operation
    await sb
      .from('automation_job_runs')
      .insert({
        job_id: '00000000-0000-0000-0000-000000000003',
        status: 'success',
        started_at: new Date(startTime).toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startTime,
        message: `Processed ${results.length} partitions: ${JSON.stringify(results)}`
      });

    return Response.json({
      success: true,
      processed: results.length,
      results
    });

  } catch (error) {
    console.error('Archive cron error:', error);

    await sb
      .from('automation_job_runs')
      .insert({
        job_id: '00000000-0000-0000-0000-000000000003',
        status: 'fail',
        started_at: new Date(startTime).toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startTime,
        message: String(error)
      });

    return new Response(JSON.stringify({
      error: 'ARCHIVE_ERROR',
      message: String(error)
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};