import {
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { canonicalizePluginUrl, pluginIdParams } from "@/lib/plugin-route";
import PluginNotInstalled from "@/components/Plugins/PluginNotInstalled";
import ChannelSearchInput from "@/components/ChannelSearchInput";
import HomeVideoCard from "@/components/HomeVideoCard";
import VideoContainer from "@/components/VideoContainer";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import ConfirmPluginDialog from "@/components/ConfirmPluginDialog";
import Pager from "@/components/Pager";
import PlaylistInfoCard from "@/components/PlaylistInfoCard";
import PlaylistListItem from "@/components/PlaylistListItem";
import Spinner from "@/components/Spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import useFindPlugin from "@/hooks/useFindPlugin";
import usePagination from "@/hooks/usePagination";
import usePlugins from "@/hooks/usePlugins";
import {
  Channel,
  ChannelTab,
  PageInfo,
  PlaylistInfo,
  Video,
} from "@/plugintypes";
import { z } from "zod";

const ChannelPage: React.FC = () => {
  const { pluginId, apiId } = Route.useParams();
  const { q, tab } = Route.useSearch();
  const navigate = useNavigate();
  const { plugins, pluginsLoaded } = usePlugins();
  const plugin = plugins.find((p) => p.id === pluginId);
  const state = useRouterState({ select: (s) => s.location.state });
  const [isLive, setIsLive] = React.useState<boolean>();
  const [currentPage, setCurrentPage] = React.useState<PageInfo>();
  const {
    page,
    hasNextPage,
    hasPreviousPage,
    onPreviousPage,
    onNextPage,
    resetPage,
  } = usePagination(currentPage);
  const [channel, setChannel] = React.useState<Channel | undefined>(
    state.channel,
  );
  // Only the first page of a channel names its tabs; later pages keep these.
  const [tabs, setTabs] = React.useState<ChannelTab[]>([]);
  // The tab the plugin picked when the url names none.
  const [resultTab, setResultTab] = React.useState<string>();
  const { isLoading, pendingPlugin, removePendingPlugin } = useFindPlugin({
    pluginsLoaded,
    pluginId,
    plugin,
  });

  const [hasChannelSearch, setHasChannelSearch] = React.useState(false);
  React.useEffect(() => {
    const getHasChannelSearch = async () => {
      if (plugin) {
        setHasChannelSearch(await plugin.hasDefined.onSearchChannelVideos());
      }
    };
    getHasChannelSearch();
  }, [plugin]);

  const getChannelVideos = async (): Promise<{
    videos: Video[];
    playlists?: PlaylistInfo[];
  }> => {
    if (!plugin) return { videos: [] };

    if (q && (await plugin.hasDefined.onSearchChannelVideos())) {
      const searchResult = await plugin.remote.onSearchChannelVideos({
        apiId: apiId,
        query: q,
        pageInfo: page,
      });
      setCurrentPage(searchResult.pageInfo);
      return { videos: searchResult.items };
    }

    if (await plugin.hasDefined.onGetChannelVideos()) {
      const channelInfo = await plugin.remote.onGetChannelVideos({
        apiId: apiId,
        pageInfo: page,
        tab,
      });

      if (channelInfo.channel) {
        setChannel(channelInfo.channel);
      }
      if (channelInfo.tabs) {
        setTabs(channelInfo.tabs);
      }
      setResultTab(channelInfo.tab);
      setCurrentPage(channelInfo.pageInfo);
      setIsLive(channelInfo.isLive);
      return { videos: channelInfo.items, playlists: channelInfo.playlists };
    }
    return { videos: [] };
  };

  const query = useQuery({
    queryKey: ["channelVideos", pluginId, apiId, q, tab, page],
    queryFn: getChannelVideos,
    enabled: pluginsLoaded && !!plugin,
  });

  const onSearch = (searchQuery: string) => {
    resetPage();
    navigate({
      to: "/s/$pluginId/channels/$apiId",
      params: { pluginId, apiId },
      search: { q: searchQuery || undefined, tab },
      replace: true,
    });
  };

  const onTabChange = (tabId: string) => {
    resetPage();
    navigate({
      to: "/s/$pluginId/channels/$apiId",
      params: { pluginId, apiId },
      search: { tab: tabId },
      replace: true,
    });
  };

  const videoCards = query.data?.videos.map((v) => {
    return <HomeVideoCard key={v.apiId} video={v} />;
  });
  const playlistItems = query.data?.playlists?.map((p) => (
    <PlaylistListItem key={p.apiId} playlist={p} />
  ));
  // A search spans the whole channel, so no tab is marked while one shows.
  const selectedTab = q ? "" : (tab ?? resultTab ?? "");

  if (pluginsLoaded && !plugin && !pendingPlugin && !isLoading) {
    return <PluginNotInstalled />;
  }

  return (
    <>
      <Spinner open={query.isLoading || isLoading} />
      {channel && (
        <PlaylistInfoCard
          name={channel.name || ""}
          images={channel.images}
          isLive={isLive}
          pluginId={channel.pluginId}
          channelApiId={channel.apiId}
          originalUrl={channel.originalUrl}
        />
      )}
      {tabs.length > 1 && (
        <Tabs value={selectedTab} onValueChange={onTabChange}>
          <TabsList className="flex max-w-full justify-start overflow-x-auto">
            {tabs.map((t) => (
              <TabsTrigger key={t.id} value={t.id}>
                {t.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      {hasChannelSearch && (
        <ChannelSearchInput searchQuery={q ?? ""} onSearch={onSearch} />
      )}
      <VideoContainer>{videoCards}</VideoContainer>
      {!!playlistItems?.length && <div>{playlistItems}</div>}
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

// Optional rather than defaulted, so a channel url without a search or a tab
// stays free of an empty `?q=`. Without a tab the plugin picks its default.
const channelSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  tab: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/s/$pluginId/channels/$apiId/")({
  component: ChannelPage,
  params: pluginIdParams<{ apiId: string }>(),
  validateSearch: channelSearchSchema,
  beforeLoad: canonicalizePluginUrl,
});
