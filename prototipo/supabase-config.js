// MeuIAgro — ligação com o Supabase.
// A chave publicável é pública de propósito: quem protege os dados são as regras
// de segurança (RLS) do banco (supabase/schema.sql). NUNCA coloque aqui a
// chave "service_role".
window.SUPA_CONFIG = {
  url: 'https://dlpbzqjbxpvmmuohlsta.supabase.co',    // ex.: https://abcdefghijkl.supabase.co
  chave: 'sb_publishable_B37r0cQ3pOnb2TAzR1JOZA_cxe7xjkm'   // Project Settings → API → publishable
};
