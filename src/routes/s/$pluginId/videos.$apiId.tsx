import { createFileRoute } from "@tanstack/react-router";
import {
  canonicalizePluginUrl,
  pluginIdParams,
} from "@/lib/plugin-route";
import PluginNotInstalled from "@/components/Plugins/PluginNotInstalled";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import ConfirmPluginDialog from "@/components/ConfirmPluginDialog";
import PluginVideoComments from "@/components/PluginVideoComments";
import PluginVideoInfo from "@/components/PluginVideoInfo";
import PluginVideoPlaylist from "@/components/PluginVideoPlaylist";
import RecommendedVideos from "@/components/RecommendVideos";
import Spinner from "@/components/Spinner";
import useFindPlugin from "@/hooks/useFindPlugin";
import usePlugins from "@/hooks/usePlugins";
import { useAppDispatch } from "@/store/hooks";
import { setPlayerInfo } from "@/store/reducers/playerReducer";
import { usePlaylist } from "@/sync/useLibrary";
import { z } from "zod";

const PluginVideo: React.FC = () => {
  const { pluginId, apiId } = Route.useParams();
  const dispatch = useAppDispatch();
  const { videoId, playlistId } = Route.useSearch();
  const { plugins, pluginsLoaded } = usePlugins();
  const plugin = plugins.find((p) => p.id === pluginId);
  const playlistVideos = usePlaylist(playlistId ?? "")?.videos;
  const { isLoading, pendingPlugin, removePendingPlugin } = useFindPlugin({
    pluginsLoaded,
    pluginId,
    plugin,
  });

  React.useEffect(() => {
    dispatch(setPlayerInfo({ apiId, pluginId }));
  }, [dispatch, apiId, pluginId]);

  const getVideo = async () => {
    if (pluginsLoaded && plugin && apiId) {
      if (await plugin.hasDefined.onGetVideo()) {
        const video = await plugin.remote.onGetVideo({ apiId });
        return video;
      }
    }
    return null;
  };

  const query = useQuery({
    queryKey: ["pluginVideo", pluginId, apiId],
    queryFn: getVideo,
    enabled: pluginsLoaded,
  });

  if (pluginsLoaded && !plugin && !pendingPlugin && !isLoading) {
    return <PluginNotInstalled />;
  }

  return (
    <>
      {query.data && <title>{query.data.title}</title>}
      <Spinner open={isLoading} />
      {query.data && <PluginVideoInfo video={query.data} />}
      {playlistVideos && (
        <PluginVideoPlaylist
          videos={playlistVideos}
          playlistId={playlistId || ""}
          videoId={videoId}
        />
      )}
      {/*
        On a narrow screen the columns stack, and recommendations go first:
        below the comments they'd be out of reach behind every page of them.
      */}
      <div className="grid grid-cols-12 gap-x-10 gap-y-6">
        <div className="col-span-12 lg:col-span-8">
          <PluginVideoComments
            apiId={apiId || ""}
            pluginId={query.data?.pluginId || ""}
          />
        </div>
        <div className="order-first col-span-12 lg:order-none lg:col-span-4">
          <RecommendedVideos
            isLoading={query.isLoading || isLoading}
            videos={query.data?.recommendedVideos || []}
          />
        </div>
      </div>
      <ConfirmPluginDialog
        open={Boolean(pendingPlugin)}
        plugins={pendingPlugin ? [pendingPlugin] : []}
        handleClose={removePendingPlugin}
      />
    </>
  );
};

const pluginVideoSchema = z.object({
  playlistId: z.string().optional().catch(undefined),
  videoId: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/s/$pluginId/videos/$apiId")({
  component: PluginVideo,
  params: pluginIdParams<{ apiId: string }>(),
  beforeLoad: canonicalizePluginUrl,
  validateSearch: pluginVideoSchema,
});
