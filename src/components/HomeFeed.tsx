import { cn } from "@/lib/utils";
import React from "react";
import { useTranslation } from "react-i18next";
import usePlugins from "../hooks/usePlugins";
import usePluginFeed from "../hooks/usePluginFeed";
import FeedVideos, { EmptyState, FeedSkeleton } from "./FeedVideos";
import SelectPlugin from "./SelectPlugin";

interface Props {
  /** Lets the page offer plugin install cards when nothing is on offer yet. */
  onFeedResolved?: (hasVideos: boolean) => void;
}

const HomeFeed: React.FC<Props> = ({ onFeedResolved }) => {
  const [pluginId, setPluginId] = React.useState("");
  const { plugins, pluginsLoaded } = usePlugins();
  const { t } = useTranslation();

  const plugin = plugins.find((p) => p.id === pluginId);
  const pluginName = plugin?.name ?? "";
  const feed = usePluginFeed(plugin);
  const { query, videos } = feed;

  // A plugin that can't be picked at all is its own kind of empty, distinct
  // from one that answered with nothing.
  const noPlugin = pluginsLoaded && !pluginId;
  const isUserFeed = feed.source === "userFeed";

  const { isSuccess } = query;
  React.useEffect(() => {
    if (noPlugin) onFeedResolved?.(false);
    else if (isSuccess) onFeedResolved?.(videos.length > 0);
  }, [noPlugin, isSuccess, videos.length, onFeedResolved]);

  const heading = isUserFeed ? t("yourFeed") : t("topItems");
  const description = isUserFeed
    ? t("yourFeedDescription", { pluginName })
    : t("topItemsDescription", { pluginName });

  const renderBody = () => {
    if (noPlugin) {
      return (
        <EmptyState
          title={t("homeFeedNoPlugins")}
          description={t("homeFeedNoPluginsDescription")}
        />
      );
    }
    if (!pluginId) return <FeedSkeleton />;
    return <FeedVideos feed={feed} pluginName={pluginName} />;
  };

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {/* h2, not h1: the top bar brand already owns the page's h1. */}
          <h2 className="text-2xl font-bold tracking-tight">{heading}</h2>
          {!!pluginName && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {/*
          Kept mounted but hidden until a plugin is chosen: this control is what
          chooses it, and an empty picker is noise on a page with nothing in it.
        */}
        <div className={cn(pluginId ? "block" : "hidden")}>
          <SelectPlugin
            pluginId={pluginId}
            setPluginId={setPluginId}
            methodName="onGetTopItems"
            compact
          />
        </div>
      </div>
      {renderBody()}
    </section>
  );
};

export default HomeFeed;
