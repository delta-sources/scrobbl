"use client";

import { useTransition } from "react";
import { Refresh } from "reicon-react";
import { syncSpotifyAction } from "@/server/actions/spotify";
import { toast } from "sonner";

export function SyncSpotifyButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(async () => {
        const r = await syncSpotifyAction();
        if (r.ok) toast.success("Sync requested");
      })}
      disabled={pending}
      className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-5 gap-2"
    >
      <Refresh weight="Filled" className={`w-4 h-4 ${pending ? "animate-spin" : ""}`} />
      Sync Now
    </button>
  );
}
