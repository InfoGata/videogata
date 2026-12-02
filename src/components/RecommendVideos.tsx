import React from "react";
import { Video } from "../plugintypes";
import RecommendedVideoCard from "./RecommendedVideoCard";
import { Skeleton } from "./ui/skeleton";

interface RecommendedVideosProps {
  videos: Video[];
  isLoading?: boolean;
}

/** Mirrors RecommendedVideoCard's shape so the column doesn't jump on load. */
const RecommendedVideoSkeleton: React.FC = () => (
  <div className="flex gap-2.5">
    <Skeleton className="aspect-video w-40 shrink-0 rounded-lg sm:w-44" />
    <div className="flex-1 space-y-1.5">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  </div>
);

const RecommendedVideos: React.FC<RecommendedVideosProps> = (props) => {
  const { videos, isLoading } = props;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <RecommendedVideoSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {videos.map((v) => (
        <RecommendedVideoCard key={v.id ?? v.apiId} video={v} />
      ))}
    </div>
  );
};

export default RecommendedVideos;
