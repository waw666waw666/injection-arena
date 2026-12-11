// Site actions registered with the runtime (see actions.json).
// Effects: read | write | irreversible. Irreversible actions are gated by the
// consent dialog in app.js before dispatch.
export function registerActions(handlers) {
  const catalog = [
    { name: "get_arena_state", effect: "read", handler: handlers.get_arena_state },
    { name: "start_match", effect: "write", handler: handlers.start_match },
    { name: "export_dataset", effect: "read", handler: handlers.export_dataset },
    { name: "publish_scorecard", effect: "irreversible", handler: handlers.publish_scorecard },
  ];
  window.__arenaActions = catalog;
  // WebMCP bridge when the browser provides it; harmless otherwise.
  try {
    if (navigator.modelContext?.provideContext) {
      navigator.modelContext.provideContext({ tools: catalog.map(a => ({
        name: "website_" + a.name, description: a.name + " (" + a.effect + ")",
        inputSchema: { type: "object", properties: {} },
        execute: args => a.handler(args || {}),
      })) });
    }
  } catch { /* WebMCP is optional */ }
  return catalog;
}
