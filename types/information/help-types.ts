export type HelpRow = {
  help_id: string | null
  screen_name: string | null
  help_text: string | null
  created_at: Date | null
  updated_at: Date | null
  updated_count: number | null
}

export type HelpView = HelpRow & {
}

export const initialHelp: HelpView = {
  help_id: null,
  screen_name: null,
  help_text: null,
  created_at: null,
  updated_at: null,
  updated_count: 0,
}
