import React from "react";
import { useTranslation } from "react-i18next";
import usePluginFeed from "@/hooks/usePluginFeed";
import { Button } from "./ui/button";
import HomeVideoCard from "./HomeVideoCard";
import VideoCardSkeleton from "./VideoCardSkeleton";
import VideoContainer from "./VideoContainer";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
}) => (
  <div className="mt-6 rounded-xl border border-dashed px-6 py-12 text-center">
    <p className="font-medium">{title}</p>
    <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const FeedSkeleton: React.FC = () => (
  <VideoContainer>
    {Array(8)
      .fill(true)
      .map((_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
  </VideoContainer>
);

interface FeedVideosProps {
  feed: ReturnType<typeof usePluginFeed>;
  pluginName: string;
  /**
   * What to say when the plugin answers with nothing. The home page can point
   * at another plugin; a single plugin's page has only its own details.
   */
  emptyDescription?: string;
}

/** The body of a plugin's feed: loading, failed, empty, or the videos. */
const FeedVideos: React.FC<FeedVideosProps> = ({
  feed,
  pluginName,
  emptyDescription,
}) => {
  const { t } = useTranslation();
  const { query, videos } = feed;

  if (query.isPending) {
    return <FeedSkeleton />;
  }

  if (query.isError) {
    return (
      <EmptyState
        title={t("homeFeedError")}
        description={t("homeFeedErrorDescription", { pluginName })}
        action={
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            {t("retry")}
          </Button>
        }
      />
    );
  }

  if (videos.length === 0) {
    return (
      <EmptyState
        title={t("homeFeedEmpty")}
        description={
          emptyDescription ?? t("homeFeedEmptyDescription", { pluginName })
        }
      />
    );
  }

  return (
    <VideoContainer>
      {videos.map((v) => (
        <HomeVideoCard key={v.apiId} video={v} />
      ))}
    </VideoContainer>
  );
};

export default FeedVideos;
