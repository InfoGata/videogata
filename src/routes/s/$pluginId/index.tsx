import FeedVideos from "@/components/FeedVideos";
import PluginNotInstalled from "@/components/Plugins/PluginNotInstalled";
import { buttonVariants } from "@/components/ui/button";
import usePluginFeed from "@/hooks/usePluginFeed";
import usePlugins from "@/hooks/usePlugins";
import { canonicalizePluginUrl, pluginIdParams } from "@/lib/plugin-route";
import { cn } from "@/lib/utils";
import { Link, Navigate, createFileRoute } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";

/**
 * A plugin's own landing page: its user feed, or its top items. This is where
 * the extension sends a site url that no manifest redirect claims, so opening
 * youtube.com lands on videos rather than on the plugin's settings.
 */
const PluginFeed: React.FC = () => {
  const { pluginId } = Route.useParams();
  const { plugins, pluginsLoaded } = usePlugins();
  const { t } = useTranslation();
  const { t: tPlugins } = useTranslation("plugins");

  const plugin = plugins.find((p) => p.id === pluginId);
  const pluginName = plugin?.name ?? "";
  const feed = usePluginFeed(plugin);

  if (pluginsLoaded && !plugin) {
    return <PluginNotInstalled />;
  }

  // Nothing to list, so the details page is the most useful thing left.
  if (feed.source === "none") {
    return <Navigate to="/plugins/$pluginId" params={{ pluginId }} replace />;
  }

  // The plugin's name is the heading, so this line names which list it is.
  const description =
    feed.source === "userFeed"
      ? t("yourFeedDescription", { pluginName })
      : t("topItemsDescription", { pluginName });

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{pluginName}</h1>
          {feed.source && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <Link
          to="/plugins/$pluginId"
          params={{ pluginId }}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          {tPlugins("pluginDetails")}
        </Link>
      </div>
      <FeedVideos
        feed={feed}
        pluginName={pluginName}
        emptyDescription={t("pluginFeedEmptyDescription", { pluginName })}
      />
    </section>
  );
};

export const Route = createFileRoute("/s/$pluginId/")({
  component: PluginFeed,
  params: pluginIdParams(),
  beforeLoad: canonicalizePluginUrl,
});
