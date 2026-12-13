import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { reviewInput, reviewDeleteInput } from "@/lib/review-validation";
import type { Database } from "@/integrations/supabase/types";

// Public submissions use the anonymous client and the explicit review INSERT policy.
// Only deletion uses elevated privileges, after validating a live barber session.
function publicClient() {
  return createClient<Database>(
    import.meta.env['VITE_SUPABASE_URL'],
    import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'],
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}

export const Route = createFileRoute("/api/public/reviews")({
  server: {
    handlers: {
      GET: async () => {
        const db = publicClient();
        const reviews = [];
        for (let offset = 0; ; offset += 1000) {
          const result = await db.from("reviews").select("id,name,rating,comment,created_at")
            .order("created_at", { ascending: false }).order("id")
            .range(offset, offset + 999);
          if (result.error) return Response.json({ error: "fail" }, { status: 503 });
          reviews.push(...result.data);
          if (result.data.length < 1000) break;
        }
        return Response.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
      },
      POST: async ({ request }) => {
        if (request.headers.get("origin") !== new URL(request.url).origin) {
          return Response.json({ error: "forbidden" }, { status: 403 });
        }
        let body: unknown;
        const raw = await request.text();
        if (raw.length > 6000) return Response.json({ error: "big" }, { status: 413 });
        try { body = JSON.parse(raw); } catch { return Response.json({ error: "bad" }, { status: 400 }); }
        if (typeof body === "object" && body !== null && "action" in body && body.action === "delete") {
          const parsed = reviewDeleteInput.safeParse(body);
          if (!parsed.success) return Response.json({ error: "bad" }, { status: 400 });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const session = await supabaseAdmin.rpc("ne_session", { _token: parsed.data.token });
          if (session.error || !session.data) return Response.json({ error: "forbidden" }, { status: 403 });
          const deleted = await supabaseAdmin.from("reviews").delete().eq("id", parsed.data.id).select("id");
          if (deleted.error) return Response.json({ error: "fail" }, { status: 503 });
          if (!deleted.data.length) return Response.json({ error: "not_found" }, { status: 404 });
          return Response.json({ ok: true });
        }
        const parsed = reviewInput.safeParse(body);
        if (!parsed.success) return Response.json({ error: "bad" }, { status: 400 });
        const inserted = await publicClient().from("reviews").insert(parsed.data).select().single();
        if (inserted.error) return Response.json({ error: "fail" }, { status: 503 });
        return Response.json({ review: inserted.data }, { status: 201 });
      },
    },
  },
});