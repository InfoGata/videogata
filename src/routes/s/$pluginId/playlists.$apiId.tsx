import { createFileRoute, useRouterState } from "@tanstack/react-router";
import {
  canonicalizePluginUrl,
  pluginIdParams,
} from "@/lib/plugin-route";
import PluginNotInstalled from "@/components/Plugins/PluginNotInstalled";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import ConfirmPluginDialog from "@/components/ConfirmPluginDialog";
import Pager from "@/components/Pager";
import PlaylistInfoCard from "@/components/PlaylistInfoCard";
import PlaylistMenu from "@/components/PlaylistMenu";
import Spinner from "@/components/Spinner";
import VideoList from "@/components/VideoList";
import useFindPlugin from "@/hooks/useFindPlugin";
import usePagination from "@/hooks/usePagination";
import usePlugins from "@/hooks/usePlugins";
import useSelected from "@/hooks/useSelected";
import { PageInfo, PlaylistInfo } from "@/plugintypes";
import { usePlaylists } from "@/sync/useLibrary";
import { z } from "zod";

const PluginPlaylist: React.FC = () => {
  const { pluginId } = Route.useParams();
  const { apiId } = Route.useParams();
  const { plugins, pluginsLoaded } = usePlugins();
  const plugin = plugins.find((p) => p.id === pluginId);
  const state = useRouterState({ select: (s) => s.location.state });
  const [playlistInfo, setPlaylistInfo] = React.useState<
    PlaylistInfo | undefined
  >(state.playlistInfo);
  const { isUserPlaylist } = Route.useSearch();
  const playlists = usePlaylists();
  const [currentPage, setCurrentPage] = React.useState<PageInfo>();
  const { page, hasNextPage, hasPreviousPage, onPreviousPage, onNextPage } =
    usePagination(currentPage);

  const { isLoading, pendingPlugin, removePendingPlugin } = useFindPlugin({
    pluginsLoaded,
    pluginId,
    plugin,
  });

  const getPlaylistVideos = async () => {
    if (plugin && (await plugin.hasDefined.onGetPlaylistVideos())) {
      const t = await plugin.remote.onGetPlaylistVideos({
        apiId: apiId,
        isUserPlaylist: isUserPlaylist,
        pageInfo: page,
      });

      if (t.playlist) {
        setPlaylistInfo(t.playlist);
      }
      setCurrentPage(t.pageInfo);
      return t.items;
    }
    return [];
  };

  const query = useQuery({
    queryKey: ["pluginplaylist", pluginId, apiId, page],
    queryFn: getPlaylistVideos,
    enabled: pluginsLoaded && !!plugin,
  });
  const videoList = query.data ?? [];
  const { onSelect, onSelectAll, isSelected, selected } =
    useSelected(videoList);

  if (pluginsLoaded && !plugin && !pendingPlugin && !isLoading) {
    return <PluginNotInstalled />;
  }

  return (
    <>
      <Spinner open={query.isLoading || isLoading} />
      {playlistInfo && (
        <PlaylistInfoCard
          name={playlistInfo.name || ""}
          images={playlistInfo.images}
          originalUrl={playlistInfo.originalUrl}
        />
      )}
      <PlaylistMenu
        videoList={videoList}
        selected={selected}
        playlists={playlists}
      />
      <VideoList
        videos={query?.data || []}
        onSelect={onSelect}
        isSelected={isSelected}
        onSelectAll={onSelectAll}
        selected={selected}
        dragDisabled={true}
      />
      <Pager
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        onPreviousPage={onPreviousPage}
        onNextPage={onNextPage}
      />
      <ConfirmPluginDialog
        open={Boolean(pendingPlugin)}
        plugins={pendingPlugin ? [pendingPlugin] : []}
        handleClose={removePendingPlugin}
      />
    </>
  );
};

const pluginPlaylistSearchSchema = z.object({
  isUserPlaylist: z.boolean().catch(false),
});

export const Route = createFileRoute("/s/$pluginId/playlists/$apiId")({
  component: PluginPlaylist,
  params: pluginIdParams<{ apiId: string }>(),
  beforeLoad: canonicalizePluginUrl,
  validateSearch: pluginPlaylistSearchSchema,
});
