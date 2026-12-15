import { createFileRoute } from "@tanstack/react-router";
import AnalyticsSetting from "@/components/Settings/AnalyticsSetting";
import OtaUpdatesSetting from "@/components/Settings/OtaUpdatesSetting";
import CloudSyncSettings from "@/components/Settings/CloudSyncSettings";
import DisableAutoUpdateSetting from "@/components/Settings/DisableAutoUpdateSetting";
import ThemeChangeSetting from "@/components/Settings/ThemeChangeSetting";
import UpdateCorsSetting from "@/components/Settings/UpdateCorsSetting";
import UseMiniPlayerSetting from "@/components/Settings/UseMiniPlayerSetting";
import React from "react";

const Settings: React.FC = () => {
  return (
    <div className="flex flex-col gap-4">
      <CloudSyncSettings />
      <DisableAutoUpdateSetting />
      <UpdateCorsSetting />
      <UseMiniPlayerSetting />
      <ThemeChangeSetting />
      <AnalyticsSetting />
      <OtaUpdatesSetting />
    </div>
  );
};

export const Route = createFileRoute("/settings")({
  component: Settings,
});
