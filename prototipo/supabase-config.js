// MeuIAgro — ligação com o Supabase.
// A "chave anon" é pública de propósito: quem protege os dados são as regras
// de segurança (RLS) do banco (supabase/schema.sql). NUNCA coloque aqui a
// chave "service_role".
window.SUPA_CONFIG = {
  url: '',    // ex.: https://abcdefghijkl.supabase.co
  chave: ''   // Project Settings → API → anon public
};
