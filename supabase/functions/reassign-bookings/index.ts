import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Find bookings that are pending with a worker assigned for more than 5 minutes
    // OR bookings that are pending with no worker (need initial assignment)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    // Get pending bookings that need reassignment (assigned_at older than 5 min)
    const { data: timedOutBookings, error: fetchError } = await supabase
      .from("bookings")
      .select("*")
      .eq("status", "pending")
      .not("assigned_at", "is", null)
      .lt("assigned_at", fiveMinutesAgo);

    if (fetchError) throw fetchError;

    let reassignedCount = 0;

    for (const booking of timedOutBookings || []) {
      const rejectedWorkers = booking.rejected_workers || [];
      
      // Add current worker to rejected list if exists
      if (booking.worker_id && !rejectedWorkers.includes(booking.worker_id)) {
        rejectedWorkers.push(booking.worker_id);
      }

      // Find next available worker with same profession who hasn't been rejected and isn't the client
      const excludeIds = [...rejectedWorkers, booking.client_id];
      const { data: availableWorkers } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("user_type", "worker")
        .eq("profession", booking.service_type)
        .eq("is_active", true)
        .not("user_id", "in", `(${excludeIds.join(",")})`);

      if (availableWorkers && availableWorkers.length > 0) {
        const nextWorker = availableWorkers[0];
        await supabase
          .from("bookings")
          .update({
            worker_id: nextWorker.user_id,
            assigned_at: new Date().toISOString(),
            rejected_workers: rejectedWorkers,
            status: "pending",
          })
          .eq("id", booking.id);
        reassignedCount++;
      } else {
        // No more workers available, just clear worker and update rejected list
        await supabase
          .from("bookings")
          .update({
            worker_id: null,
            assigned_at: null,
            rejected_workers: rejectedWorkers,
          })
          .eq("id", booking.id);
      }
    }

    return new Response(
      JSON.stringify({ success: true, reassigned: reassignedCount }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
