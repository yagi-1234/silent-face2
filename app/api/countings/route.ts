import { NextResponse } from 'next/server'

import { supabase } from '@/lib/supabaseAdmin'

export async function GET() {
  console.log('start::coutings')
  await countTableRows('mt11_artists', 'Music', 'Artist Count')
  await countTableRows('mt21_albums', 'Music', 'Album Count')
  await countTableRows('mt31_tracks', 'Music', 'Track Count')
  console.log('end::coutings')
  return NextResponse.json({ ok: true })
}

async function countTableRows(tableName: string, countingGroup: string, countingName: string) {
  try {
    const counting = await fetchTableRows(tableName)
    await insetCountingRow(countingGroup, countingName, counting)
    await updateLatestFlag(countingName)
    await insertBatchResult(tableName, 100, 'countTableRows success.')
  } catch (error) {
    await insertBatchResult(tableName, -100, 'countTableRows failed...')
  }
}

async function fetchTableRows(tableName: string): Promise<number> {
  console.log('start:::countTableRows:::' + tableName)
  const query = supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true })
  const { count, error } = await query
  if (error) {
    console.log('countTableRows failed:::' + tableName + '>>', error)
    throw new Error('countTableRows failed:::' + tableName + '>>' + error.message)
  }
  return count || 0
}

async function insetCountingRow(countingGroup: string, countingName: string, countingValue: number) {
  console.log('start:::insetCountingRow:::' + countingName)
  const query = supabase
      .from('ct31_countings')
      .insert({
        counting_group: countingGroup,
        counting_name: countingName,
        counting_date: new Date(new Date().setHours(0, 0, 0, 0)),
        latest_flag: '1',
        counting: countingValue ?? 0,
        user_id: '734ea087-c597-4428-87a5-8bdff8a1068e',
        created_at: new Date(),
        updated_at: new Date(),
        updated_count: 0
      })
  const { data, error } = await query
  if (error) {
    console.error('Error countTableRows:', error)
    throw new Error('countTableRows failed:::' + countingName + '>>' + error.message)
  }
}

async function updateLatestFlag(countingName: string) {
  console.log('start:::updateLatestFlag:::' + countingName)
  const query = supabase
      .from('ct31_countings')
      .update({
        latest_flag: '0',
      })
      .eq('counting_name', countingName)
  const { data, error } = await query
  if (error) {
    console.error('Error countTableRows:', error)
    throw new Error('countTableRows failed:::' + countingName + '>>' + error.message)
  }
}

async function insertBatchResult(tableName: string, jobStatus: number, jobMessage: string) {
  const { data, error } = await supabase.from('ct02_batch_logs').insert({
    job_id: 'countings',
    job_sub_id: tableName,
    job_executed_at: new Date(),
    job_status: jobStatus,
    job_message: jobMessage,
    created_at: new Date(),
    updated_at: new Date(),
    updated_count: 0
  })
  if (error) {
    console.error('Error insertBatchResult:', error)
  }
}
