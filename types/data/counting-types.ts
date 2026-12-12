export type CountingRow = {
  counting_id: string | null
  user_id: string | null
  counting_group: string | null
  counting_name: string | null
  counting_date: Date | null
  latest_flag: string | null
  counting: number | null
  related_url: string | null
  created_at: Date | null
  updated_at: Date | null
  updated_count: number | null
}

export type CountingView = CountingRow & {
}
