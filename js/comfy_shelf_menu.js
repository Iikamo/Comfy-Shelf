// Adds a "Comfy Shelf" entry to the ComfyUI menu that opens the gallery in a new tab.
import { app } from "../../scripts/app.js";

const URL_PATH = "comfy-shelf/";

app.registerExtension({
  name: "ComfyShelf.Menu",
  commands: [
    {
      id: "ComfyShelf.Open",
      label: "Open Comfy Shelf",
      icon: "pi pi-images",
      function: () => window.open(new URL(URL_PATH, window.location.href.split("#")[0]).href, "_blank"),
    },
  ],
  menuCommands: [{ path: ["Extensions"], commands: ["ComfyShelf.Open"] }],
  async setup() {
    // Also a button in the top bar of the new frontend, when the action bar API exists.
    try {
      const { ComfyButton } = await import("../../scripts/ui/components/button.js");
      const btn = new ComfyButton({
        icon: "image-multiple",
        tooltip: "Comfy Shelf",
        content: "Shelf",
        action: () => app.extensionManager?.command?.execute?.("ComfyShelf.Open") ??
          window.open(new URL(URL_PATH, window.location.href.split("#")[0]).href, "_blank"),
      });
      app.menu?.settingsGroup?.element?.before(btn.element);
    } catch (e) {
      /* older / newer frontends without this API: the Extensions menu entry is enough */
    }
  },
});
