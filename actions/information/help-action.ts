import { supabase } from '@/lib/supabase'

import type { HelpRow, HelpView } from '@/types/information/help-types'

export const fetchHelp = async (screenName: string): Promise<HelpView | null> => {
  let query = supabase
      .from('ct41_help')
      .select('*')
      .eq('screen_name', screenName)
      .maybeSingle()
  const { data: result, error } = await query
  if (error) {
    console.error('Error fetchHelp:', error)
    return null
  }
  return result
}

export const mergeHelp = async (newData: HelpView): Promise<HelpView> => {
  if (newData.help_id) {
    return await updateHelp(newData)
  } else {
    return await insertHelp(newData)
  }
}
const insertHelp = async (newData: HelpView): Promise<HelpView> => {
  const insertData = copyViewToRecord(newData, 'i')
  console.log('insertData:', insertData)
  const { data: result, error } = await supabase
      .from('ct41_help')
      .insert(insertData)
      .select()
      .single()
  if (error || !result) {
    console.error('Error insertHelp:', error)
    throw(error)
  }
  console.log('insertHelp Complete Result:', result)
  return result
}
const updateHelp = async (newData: HelpView): Promise<HelpView> => {
  const updateData = copyViewToRecord(newData, 'u')
  console.log('updateData:', updateData)
  const { data: result, error } = await supabase
      .from('ct41_help')
      .update(updateData)
      .eq('help_id', newData.help_id)
      .select()
      .single()
  if (error || !result) {
    console.error('Error updateHelp:', error)
    throw(error)
  }
  console.log("updateHelp Complete Result:", result)
  return result
}

const copyViewToRecord = (view: HelpView, processType: string): Partial<HelpRow> => {
  const nowDate = new Date()
  const {
    ...row
  } = view
  switch (processType) {
    case 'i': {
      const { help_id, ...insertData } = {
        ...row,
        created_at: nowDate,
        updated_at: nowDate,
      }
      return insertData
    }
    case 'u': {
      return {
        ...row,
        updated_at: nowDate,
        updated_count: Number(row.updated_count ?? 0) + 1
      }
    }
  }
  return row
}
