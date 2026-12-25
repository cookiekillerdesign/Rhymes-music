/**
 * Адрес и публичный (anon) ключ Supabase. Принимаем имена переменных и наши (VITE_…),
 * и те, что создаёт интеграция Supabase в Vercel (NEXT_PUBLIC_… / SUPABASE_…).
 * В браузер попадают только эти два значения: service role ключ сюда не читается никогда.
 */
export function supabasePublicEnv(env) {
  const pick = (...names) => names.map((n) => env[n]).find(Boolean) ?? "";
  return {
    url: pick("VITE_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL").replace(/\/+$/, ""),
    anonKey: pick("VITE_SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY")
  };
}
