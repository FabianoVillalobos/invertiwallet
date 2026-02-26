import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://rztjlqddhsmqitfedhqw.supabase.co'
const SUPABASE_KEY = 'sb_publishable_Hsr6IkzL4n4b2bzY4etOhw_bZCmuJK2'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
