import React from "react";
import { useQuery } from "@tanstack/react-query";
import { PluginFrameContainer } from "@/contexts/PluginsContext";
import { Video } from "@/plugintypes";

/**
 * Which list the videos came from. The page says so out loud: once a plugin can
 * return a personalized feed, "here are some videos" is ambiguous in a way that
 * matters — a signed-out session silently falling back to trending used to be
 * indistinguishable from a working feed.
 *
 * "none" is a plugin that offers neither list, so has no feed to show at all.
 */
export type FeedSource = "userFeed" | "topItems" | "none";

export interface FeedResult {
  source: FeedSource;
  videos: Video[];
}

const getFeed = async (plugin: PluginFrameContainer): Promise<FeedResult> => {
  // The signed-in user's own feed is what they'd see on the source site, so
  // prefer it and keep the plugin's top items as the fallback.
  if (await plugin.methodDefined("onGetUserFeed")) {
    try {
      const feed = await plugin.remote.onGetUserFeed({});
      if (feed?.items?.length) {
        return { source: "userFeed", videos: feed.items };
      }
    } catch {
      // Being signed out is the common case here, not an error worth
      // surfacing. Fall through to the top items.
    }
  }

  if (!(await plugin.methodDefined("onGetTopItems"))) {
    return { source: "none", videos: [] };
  }

  const topItems = await plugin.remote.onGetTopItems();
  return { source: "topItems", videos: topItems?.videos?.items ?? [] };
};

/**
 * A plugin's videos for a landing page: the user's feed if it has one, its top
 * items otherwise. Shared by the home page and `/s/<alias>`, under one query
 * key, so signing in (which invalidates "homeVideos") refreshes both.
 */
const usePluginFeed = (plugin: PluginFrameContainer | undefined) => {
  const pluginId = plugin?.id ?? "";
  const query = useQuery({
    queryKey: ["homeVideos", pluginId],
    queryFn: () =>
      plugin ? getFeed(plugin) : { source: "none" as const, videos: [] },
    // Keep query for 5 minutes
    staleTime: 1000 * 60 * 5,
    enabled: !!plugin,
  });

  // Plugins have returned the same video twice in one feed; that is never
  // worth showing, and the repeated key would confuse React's reconciliation.
  const videos = React.useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.videos ?? []).filter((v) => {
      if (!v.apiId) return true;
      if (seen.has(v.apiId)) return false;
      seen.add(v.apiId);
      return true;
    });
  }, [query.data]);

  return { query, videos, source: query.data?.source };
};

export default usePluginFeed;
