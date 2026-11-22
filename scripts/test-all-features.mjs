// ==============================================================================
// SWITCH SOCIAL PLATFORM - AUTOMATED FULL-FEATURE TEST RUNNER
// File: scripts/test-all-features.mjs
// Pings every API endpoint, feature sandbox, and frontend page
// ==============================================================================

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

const results = {
  passed: 0,
  failed: 0,
  total: 0,
  tests: [],
};

async function runTest(name, category, testFn) {
  results.total++;
  const startTime = Date.now();
  try {
    const detail = await testFn();
    const duration = Date.now() - startTime;
    results.passed++;
    results.tests.push({ name, category, status: "PASS", duration, detail });
    console.log(`  ✅ [PASS] ${category}: ${name} (${duration}ms)`);
  } catch (err) {
    const duration = Date.now() - startTime;
    results.failed++;
    results.tests.push({ name, category, status: "FAIL", duration, error: err.message });
    console.error(`  ❌ [FAIL] ${category}: ${name} (${duration}ms) - ${err.message}`);
  }
}

async function fetchJson(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchPage(path) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  const html = await res.text();
  if (html.length < 50) {
    throw new Error(`Returned suspiciously empty page (${html.length} bytes)`);
  }
  return { size: html.length };
}

async function main() {
  console.log("==================================================");
  console.log("🚀 STARTING SWITCH FULL-FEATURE TEST SUITE");
  console.log(`Target: ${BASE_URL}`);
  console.log("==================================================\n");

  // --------------------------------------------------------------------------
  // 1. API & Backend Services
  // --------------------------------------------------------------------------
  console.log("--- 1. Backend & REST API Endpoints ---");

  await runTest("Seed & System Status Check", "API", async () => {
    const data = await fetchJson("/api/v1/seed");
    if (!data.status) throw new Error("Missing status field");
    return `Mode: ${data.status}, Total Posts: ${data.application.totalPosts}`;
  });

  await runTest("List All Posts", "API", async () => {
    const data = await fetchJson("/api/v1/posts");
    if (!data.success || !Array.isArray(data.posts)) throw new Error("Invalid posts response");
    if (data.posts.length === 0) throw new Error("Expected at least 1 post");
    return `${data.posts.length} posts retrieved`;
  });

  await runTest("Filter Posts by World (Technology)", "API", async () => {
    const data = await fetchJson("/api/v1/posts?world=technology");
    if (!data.success) throw new Error("Failed to filter technology posts");
    return `${data.posts.length} technology posts found`;
  });

  await runTest("Filter Posts by World (Meme)", "API", async () => {
    const data = await fetchJson("/api/v1/posts?world=meme");
    if (!data.success) throw new Error("Failed to filter meme posts");
    return `${data.posts.length} meme posts found`;
  });

  await runTest("Filter Posts by World (Cricket)", "API", async () => {
    const data = await fetchJson("/api/v1/posts?world=cricket");
    if (!data.success) throw new Error("Failed to filter cricket posts");
    return `${data.posts.length} cricket posts found`;
  });

  let createdPostId = "post-tech-01";
  await runTest("Create New Post", "API", async () => {
    const payload = {
      content: "Automated test thought from Switch Test Suite",
      world: "Technology",
      authorId: "test-runner",
      author: "Test Runner",
    };
    const data = await fetchJson("/api/v1/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!data.success || !data.post) throw new Error("Post creation failed");
    createdPostId = data.post._id || data.post.id || "post-tech-01";
    return `Post created with ID: ${createdPostId}`;
  });

  await runTest("Fetch Post Comments", "API", async () => {
    const data = await fetchJson(`/api/v1/posts/${createdPostId}/comments`);
    if (!Array.isArray(data)) throw new Error("Comments not returned as array");
    return `${data.length} comments fetched`;
  });

  await runTest("Add Text Comment", "API", async () => {
    const data = await fetchJson(`/api/v1/posts/${createdPostId}/comments`, {
      method: "POST",
      body: JSON.stringify({
        text: "Automated verified comment on post",
        author: "Verifier",
      }),
    });
    if (!data.success) throw new Error("Comment creation failed");
    return "Comment added successfully";
  });

  await runTest("Add Audio Comment", "API", async () => {
    const data = await fetchJson(`/api/v1/posts/${createdPostId}/comments/audio`, {
      method: "POST",
      body: JSON.stringify({
        mediaUrl: "https://example.com/audio-test.mp3",
        durationMs: 12000,
        authorId: "test-runner",
        username: "Dugout Listener",
      }),
    });
    if (!data.success) throw new Error("Audio comment addition failed");
    return "Audio comment added successfully";
  });

  await runTest("Presigned Media Upload URL", "API", async () => {
    const data = await fetchJson("/api/v1/media/upload-url", {
      method: "POST",
      body: JSON.stringify({
        fileName: "test-meme.png",
        mimeType: "image/png",
        context: "meme",
      }),
    });
    if (!data.uploadUrl || !data.publicUrl) throw new Error("Upload URL generation failed");
    return `Generated: ${data.fileKey}`;
  });

  await runTest("Meme Caption & Template Remix", "API", async () => {
    const data = await fetchJson("/api/v1/worlds/meme/remix", {
      method: "POST",
      body: JSON.stringify({
        parentMemePostId: createdPostId || "post-meme-01",
        renderedImageUrl: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119",
        caption: "When the automated test suite passes on the first try",
      }),
    });
    if (!data.success || !data.post) throw new Error("Remix failed");
    return `Remixed post ID: ${data.post._id || data.post.id}`;
  });

  await runTest("Tech World Sandboxed Code Execution (JavaScript)", "API", async () => {
    const data = await fetchJson("/api/v1/worlds/tech/execute", {
      method: "POST",
      body: JSON.stringify({
        language: "javascript",
        code: "const fib = (n) => n <= 1 ? n : fib(n-1) + fib(n-2); console.log('fib(7)=', fib(7));",
      }),
    });
    if (data.status !== "success" || !data.stdout.includes("fib(7)= 13")) {
      throw new Error(`Unexpected execution result: ${JSON.stringify(data)}`);
    }
    return `Stdout: "${data.stdout.trim()}" in ${data.executionTimeMs}ms`;
  });

  await runTest("Tech World Security Policy Guard", "API", async () => {
    const data = await fetchJson("/api/v1/worlds/tech/execute", {
      method: "POST",
      body: JSON.stringify({
        language: "javascript",
        code: "process.exit(1);",
      }),
    });
    if (data.status !== "security_violation") {
      throw new Error("Sandbox failed to block forbidden process access!");
    }
    return "Security violation blocked correctly";
  });

  // --------------------------------------------------------------------------
  // 2. Frontend Web Pages (SSR / Render)
  // --------------------------------------------------------------------------
  console.log("\n--- 2. Frontend Pages (SSR / Page Load) ---");

  const pagesToTest = [
    { path: "/", name: "Home Feed (/)" },
    { path: "/world/tech", name: "Technology World (/world/tech)" },
    { path: "/world/meme", name: "Meme World (/world/meme)" },
    { path: "/world/cricket", name: "Cricket World (/world/cricket)" },
    { path: "/explore", name: "Explore Directory (/explore)" },
    { path: "/search", name: "Universal Search (/search)" },
    { path: "/create", name: "Create Post Composer (/create)" },
    { path: "/login", name: "Login Screen (/login)" },
    { path: "/signup", name: "Signup Screen (/signup)" },
    { path: `/post/${createdPostId}`, name: `Single Post Thread (/post/${createdPostId})` },
    { path: "/profile", name: "User Profile (/profile)" },
    { path: "/profile/user-elena", name: "Creator Profile (/profile/user-elena)" },
  ];

  for (const page of pagesToTest) {
    await runTest(page.name, "PAGE", async () => {
      const res = await fetchPage(page.path);
      return `HTML rendered (${Math.round(res.size / 1024)} KB)`;
    });
  }

  // --------------------------------------------------------------------------
  // 3. Summary & Report
  // --------------------------------------------------------------------------
  console.log("\n==================================================");
  console.log("📊 TEST EXECUTION SUMMARY");
  console.log("==================================================");
  console.log(`Total Features Tested: ${results.total}`);
  console.log(`Passed:                ${results.passed}`);
  console.log(`Failed:                ${results.failed}`);
  console.log(`Success Rate:          ${Math.round((results.passed / results.total) * 100)}%`);
  console.log("==================================================");

  if (results.failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal test runner error:", err);
  process.exit(1);
});
