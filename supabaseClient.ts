
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://maasaecyxudeocaulloi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hYXNhZWN5eHVkZW9jYXVsbG9pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4OTMwMDksImV4cCI6MjA4NjQ2OTAwOX0.w2a93FCV5Y5vkMi2u1RGSZlQ8rfme4jy7OTKxOM4e3c';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
