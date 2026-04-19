function getRequiredEnv(name: keyof ImportMetaEnv) {
  const value = import.meta.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  supabaseUrl: getRequiredEnv("VITE_SUPABASE_URL"),
  supabasePublishableKey: getRequiredEnv("VITE_SUPABASE_PUBLISHABLE_KEY"),
};
