import { supabase } from '@/lib/supabase'

import type { CountingView } from '@/types/data/counting-types'

export const fetchCountings = async (): Promise<CountingView[]> => {
  let query = supabase
      .from('ct31_countings')
      .select('*')
      .eq('latest_flag', '1')
  const { data: result, error } = await query
  if (error) {
    console.error('Error fetchCountings:', error)
    return []
  }
  return result
}

export const test111 = async (): Promise<number> => {
  let query = supabase
      .from('mt11_artists')
      .select('*', { count: 'exact', head: true })
  const { count, error } = await query
  if (error) {
    console.error('Error test111:', error)
    return 0
  }
  console.log('test111 result:', count)
  return count ?? 0
}
