/**
 * Configuration de Kavet (base de données partagée & analyse IA optionnelle).
 *
 * - Laissez ces champs vides pour utiliser le mode démonstration local (localStorage).
 * - Pour activer la base de données partagée entre tous les utilisateurs :
 *   1. Créez un projet gratuit sur https://supabase.com
 *   2. Exécutez supabase/schema.sql dans l'éditeur SQL de Supabase
 *   3. Collez ci-dessous votre Project URL et votre clé "anon public"
 * - aiDescribeEndpoint (optionnel) : URL d'une fonction serveur (ex. Supabase Edge Function)
 *   qui analyse la photo via une IA de vision sans exposer de clé API dans le navigateur.
 */
window.KAVET_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  aiDescribeEndpoint: ""
};
