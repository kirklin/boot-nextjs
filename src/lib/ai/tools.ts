import type { AgentTool } from "@earendil-works/pi-agent-core";
import { obj, opt, str } from "@earendil-works/pi-schema";

const currentTimeParameters = obj({
  timeZone: opt(str({ description: "IANA time zone, for example Asia/Shanghai. Defaults to UTC." })),
});

/** Models do not know the current time; this tool tells them. Add your own tools next to it. */
export const currentTimeTool: AgentTool<typeof currentTimeParameters> = {
  name: "get_current_time",
  label: "Current time",
  description: "Get the current date and time in a time zone.",
  parameters: currentTimeParameters,
  execute: async (_toolCallId, params) => {
    const timeZone = params.timeZone ?? "UTC";
    // Intl throws a RangeError for an unknown time zone; the agent reports it to the model as a tool error.
    const time = new Intl.DateTimeFormat("en-US", { timeZone, dateStyle: "full", timeStyle: "long" }).format(new Date());
    return {
      content: [{ type: "text", text: time }],
      details: { timeZone, time },
    };
  },
};

export const chatTools = [currentTimeTool];
