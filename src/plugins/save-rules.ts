import { ContentSaveRejectedError, definePlugin } from "emdash";

import { rejectSave } from "../lib/save-rules";

/** Refuses saves the site can't show, with a message for the editor. */
export function createPlugin() {
  return definePlugin({
    id: "save-rules",
    version: "0.1.0",
    capabilities: ["content:write", "content:read"],
    hooks: {
      "content:beforeSave": {
        errorPolicy: "abort",
        handler: async (event, ctx) => {
          const reason = await rejectSave(event, async () => {
            const site = await ctx.content?.list("settings", { limit: 1 });
            return !!site?.items.length;
          });
          if (reason) throw new ContentSaveRejectedError(reason);
        },
      },
    },
  });
}
