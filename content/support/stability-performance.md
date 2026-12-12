# Stability & Performance

LoreRim is a heavy modlist with next-gen visuals, but it has been optimized for medium-spec users. Check out this guide to further improve performance.

## The essentials

- **Default profile:** offers better performance than the Ultra profile. The main difference is the use of Happy Little Trees instead of Nature of the Wild Lands and the absence of grass LODs.
- **Pagefile:** setting a pagefile **is mandatory**. You can see how to do this [here](https://www.tomshardware.com/news/how-to-manage-virtual-memory-pagefile-windows-10,36929.html).
- **Reloading saves:** reloading saves frequently in Skyrim can negatively impact the game's stability. Skyrim's engine, known for its quirks, sometimes retains data from previous sessions even after a save is loaded. This can lead to increased memory usage, potential save file corruption and more frequent crashes. By avoiding frequent reloads and instead playing continuously from a single save point, you help ensure smoother gameplay and reduce the risk of encountering these technical issues. [Learn more](https://www.youtube.com/watch?v=PJPzMAXSprU), and see [Safe Saving](/support/safe-saving/).
- **Close background applications:** close any background applications like Chrome or Discord during gameplay to ensure your system can prioritise the list. Even on systems with ample RAM, keeping Chrome open still leads to frequent crashes.
- **Avoid minimizing the game:** avoid minimizing the game (using Alt+Tab) during gameplay. Leaving the game multiple times can cause crashes.
- **CPU affinity:** it is highly recommended that everybody sets their CPU affinity, from the tools menu in MO2.

![The MO2 tools menu with Set CPU Affinity highlighted](/img/support/cpu-affinity.webp)

## Also try

- **Lower resolution:** try running at a lower resolution. You can set the resolution in `mods\LoreRim - MCM and INI Settings\SKSE\Plugins\SSEDisplayTweaks.ini` inside your LoreRim folder.
- **VRAMR:** try running [VRAMR](https://www.nexusmods.com/skyrimspecialedition/mods/90557).
- **BethINI:** use [BethINI](https://www.nexusmods.com/site/mods/631) and choose a lower INI setting. LoreRim is based around the High setting with custom tweaks.
- **Disable TexGen and DynDOLOD outputs:** you may need to start a new game if you disable these.
- **Disable ENB completely:** disabling ENB can significantly improve performance.
