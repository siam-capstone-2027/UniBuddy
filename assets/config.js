// Public browser configuration. The Supabase anon key is safe to publish only with Row Level Security enabled.
// Fill these two values after creating the UniBuddy Supabase project. Never put the service_role key here.
window.UNIBUDDY_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  allowedEmailDomains: ["student.aiub.edu", "aiub.edu"]
};

window.UNIBUDDY_FREE_TIER={freeTierOnly:true,paidServicesEnabled:false,hosting:"GitHub Pages free",backend:"Supabase free tier",storage:"Supabase Storage free tier or Cloudflare R2 free allowance",email:"Supabase Auth email",ai:"Free-tier provider quota or local catalogue fallback",analytics:"Privacy-friendly free tier only"};

window.UniBuddyBackend={phase:1,aiEnabled:false,paymentsEnabled:false,payoutsEnabled:false,requireUniversityIsolation:true};
