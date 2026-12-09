import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import React from "react";
import { describe, expect, test, vi } from "vitest";
import { PluginFrameContainer } from "@/contexts/PluginsContext";
import usePluginFeed from "@/hooks/usePluginFeed";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

const makePlugin = (defined: string[], remote: Record<string, unknown>) =>
  ({
    id: "plugin-1",
    name: "Test Plugin",
    methodDefined: async (name: string) => defined.includes(name),
    remote,
  }) as unknown as PluginFrameContainer;

describe("usePluginFeed", () => {
  test("reports no feed, without calling it, when the plugin has neither list", async () => {
    const onGetTopItems = vi.fn();
    const plugin = makePlugin([], { onGetTopItems });

    const { result } = renderHook(() => usePluginFeed(plugin), { wrapper });

    await waitFor(() => expect(result.current.source).toBe("none"));
    expect(onGetTopItems).not.toHaveBeenCalled();
  });

  test("drops repeated videos", async () => {
    const v = { apiId: "a", title: "A", images: [] };
    const plugin = makePlugin(["onGetTopItems"], {
      onGetTopItems: async () => ({ videos: { items: [v, v] } }),
    });

    const { result } = renderHook(() => usePluginFeed(plugin), { wrapper });

    await waitFor(() => expect(result.current.source).toBe("topItems"));
    expect(result.current.videos).toHaveLength(1);
  });
});
