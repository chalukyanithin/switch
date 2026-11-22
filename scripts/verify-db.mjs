// ==============================================================================
// SWITCH SOCIAL PLATFORM - DATABASE & REST API HEALTH CHECK
// File: scripts/verify-db.mjs
// Verifies connection to Supabase and tests core tables (worlds, posts, profiles)
// ==============================================================================

import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// Load environment variables from .env.local if present
function loadEnv() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) {
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const [key, ...values] = trimmed.split("=");
      const val = values.join("=").trim().replace(/^['"]|['"]$/g, "");
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

console.log("--------------------------------------------------");
console.log("🔍 Switch Database & Backend Health Check");
console.log("--------------------------------------------------");
console.log(`Supabase URL: ${url ? url : "❌ Not found"}`);
console.log(`Anon Key:     ${anonKey ? `${anonKey.substring(0, 16)}...` : "❌ Not found"}`);

if (!url || !anonKey || url.includes("your-supabase")) {
  console.error("\n❌ Supabase is not properly configured in environment variables.");
  process.exit(1);
}

const headers = {
  apikey: anonKey,
  Authorization: `Bearer ${anonKey}`,
  "Content-Type": "application/json",
};

async function checkEndpoint(tableName, query = "select=*&limit=5") {
  try {
    const endpoint = `${url}/rest/v1/${tableName}?${query}`;
    const res = await fetch(endpoint, { headers });
    
    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, error: `HTTP ${res.status}: ${errText}` };
    }
    const data = await res.json();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function verify() {
  let hasErrors = false;

  // 1. Check Worlds table
  const worldsResult = await checkEndpoint("worlds", "select=id,name,slug&limit=5");
  if (!worldsResult.ok) {
    console.error(`\n❌ Worlds table query error: ${worldsResult.error}`);
    hasErrors = true;
  } else {
    console.log(`\n✅ Worlds table reachable! Found ${worldsResult.data.length} records:`);
    worldsResult.data.forEach((w) => console.log(`   - ${w.name} (slug: ${w.slug})`));
  }

  // 2. Check Posts table
  const postsResult = await checkEndpoint("posts", "select=id,content,created_at&limit=3");
  if (!postsResult.ok) {
    console.warn(`\n⚠️  Posts table query warning: ${postsResult.error}`);
  } else {
    console.log(`\n✅ Posts table reachable! Found ${postsResult.data.length} records.`);
  }

  // 3. Check Profiles table
  const profilesResult = await checkEndpoint("profiles", "select=id,username&limit=3");
  if (!profilesResult.ok) {
    console.warn(`\n⚠️  Profiles table query warning: ${profilesResult.error}`);
  } else {
    console.log(`\n✅ Profiles table reachable! Found ${profilesResult.data.length} records.`);
  }

  console.log("--------------------------------------------------");
  if (!hasErrors) {
    console.log("🎉 Database health check passed! Ready for production deploy.");
  } else {
    console.log("⚠️  Please run the migration in supabase/migrations/0001_initial_schema.sql in your Supabase SQL editor.");
  }
  console.log("--------------------------------------------------");
}

verify();
