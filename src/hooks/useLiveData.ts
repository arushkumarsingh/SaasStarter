"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseClient } from "@/lib/supabase";
import type { ActivityEntry, Feature, Pledge } from "@/lib/types";

type Table = "features" | "pledges" | "activity_log";

/**
 * Live view of the demo tables: Supabase Realtime pushes changes instantly, and a
 * 1.5s polling loop guarantees the stage demo still updates if a websocket drops.
 */
export function useLiveData(tables: Table[]) {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [pledges, setPledges] = useState<Pledge[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [realtime, setRealtime] = useState<"connecting" | "live" | "polling">("connecting");
  const key = tables.join(",");
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const want = key.split(",") as Table[];
      const [f, p, a] = await Promise.all([
        want.includes("features") ? supabaseClient.from("features").select("*") : null,
        want.includes("pledges") ? supabaseClient.from("pledges").select("*").order("created_at", { ascending: false }) : null,
        want.includes("activity_log")
          ? supabaseClient.from("activity_log").select("*").order("id", { ascending: false }).limit(40)
          : null,
      ]);
      if (f?.data) setFeatures(f.data as Feature[]);
      if (p?.data) setPledges(p.data as Pledge[]);
      if (a?.data) setActivity(a.data as ActivityEntry[]);
      setLoaded(true);
    } finally {
      inflight.current = false;
    }
  }, [key]);

  useEffect(() => {
    const initial = setTimeout(refresh, 0);
    const channel = supabaseClient.channel(`live-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of key.split(",")) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => refresh());
    }
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") setRealtime("live");
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setRealtime("polling");
    });
    const poll = setInterval(refresh, 1500);
    return () => {
      clearTimeout(initial);
      clearInterval(poll);
      supabaseClient.removeChannel(channel);
    };
  }, [key, refresh]);

  return { features, pledges, activity, loaded, realtime, refresh };
}
