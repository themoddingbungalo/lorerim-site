# Known Issues

There are some issues which may occur thanks to good old Skyrim jank. If you've run into an issue, be sure to check here before reporting it. Or better yet, read this before you play the list to avoid running into the issue.

## General issues

#### Word Walls don't do anything

Vanilla issue. Sometimes word walls don't do anything when you walk up to them. Just leave the cell and come back.

#### A Soul Divided sometimes gets stuck

Vanilla issue. You'll have to either reload or complete the quest via console.

#### Valdar the ghost might not be in Valthume after a certain point

Vanilla (or possibly Requiem) issue. To fix, open the console and type `prid 8CE78`, then `enable`.

#### Sometimes Varona is still alive in Reluctant Steward

Vanilla issue. You can kill her and progress the quest via console.

#### Missives bug

Missives sometimes bugs out with gathering quests. I recommend not picking them up.

#### Crash on loading or changing cells

This can sometimes happen randomly due to either the DynDOLOD DLLs or Lux. Please only report these if they are repeatable. You can minimize them by setting a pagefile, updating drivers and installing the prerequisites from the [ReadMe](/read-me/#pre-installation).

#### Saints & Seducers Thoron bug

If he won't die, click on him in console, type `disable`, then `markfordelete`, then `setstage EC_SS_MQ102 89`.

#### Brawl dialogue sometimes doesn't show up

Vanilla bug. Usually playing a bit then re-entering the area will fix it.

#### Immersive Equipment Displays

You can fix anything yourself by pressing `Backspace` and navigating the menu.

#### AE quests for alternate armors not starting

These are intentionally disabled. All armor is integrated into the world instead.

#### Vampire and werewolf bugs

Growl/Sacrilege is the best we've got. Unless something is crashing, don't report it.

#### Night Eye

This is an ENB-specific issue. Some ENBs have fixed Night Eye, some haven't. Don't report these.

#### Staff of Magnus bug

Sometimes you can't equip it immediately. Storing it in the quest item storage (press `Shift` while hovering over it) and retrieving it from the MCM menu will fix this.

#### ENB "issue": odd reflections or glow on materials

Using COC commands a lot, or alt-tabbing during loading screens, can cause dynamic cubemaps to get wonky. If you start having texture oddities, just exit the game and clear your overwrite folder.

#### Potions require bottles

It might seem like your game freezes when you run out of potions. It doesn't. Just press the space bar.

#### Serving time

It might seem like your game is frozen. It isn't. Requiem just makes serving time take forever. Go grab a coffee.

#### Lighting crash

The game **can crash** when too many lights are on. Wearing too many lanterns, light backpacks, etc. makes this more common.

#### Cannot select skills when creating a character

This is an issue specific to controller users. When creating your character, use mouse and keyboard. Once you have left the room in Helgen, you are free to use a controller for the rest of your playthrough. See [Controller Support](/support/controller-support/).

## Missing manual downloads

Installing Creation Club content should be as simple as booting up Skyrim and letting it install. But you may fall victim to Bethesda's terrible system and be missing some content, and LoreRim cannot install without the Anniversary Edition Creation Club content.

### How to resolve

1. **Ensure you own the Anniversary Edition Upgrade DLC for Skyrim Special Edition.** This is a necessary requirement for LoreRim. You can confirm this by checking your Steam game properties and then the DLC tab. If your copy of Skyrim SE is shared from someone else's Steam account via family sharing, you won't be able to download the AE CC content.
2. **Make sure you've installed the Creation Club content.** This requires booting up to the Skyrim main menu, at which point you should be prompted to download the content. If you do not get this option, or nothing happens when clicking it, trigger the download yourself: select Creations from the main menu, open the options, and click "Download all owned Creation Club Creations".
3. **Run Wabbajack once more**, going through the same steps as on the initial install attempt. Before hitting run, however, tick overwrite installation. This will identify the existing files you already downloaded and continue where you left off with the install.

> Do not Alt-Tab or otherwise leave the game window while the Creation Club download is ongoing. Doing so is likely to cause the download to stop or skip files.

### Troubleshooting

#### I downloaded all of the content but it still says some files are missing

You may have the wrong version of some of the files. These can be seen in the Skyrim `Data` folder, where some of them have a capital letter instead of lowercase (for example `ccbgssse037-Curios.esi` instead of `ccbgssse037-curios.esi`).

For this, go to your `Skyrim Special Edition/Data` folder and delete all files that begin with `cc` (do not delete `skyrim.ccc`), then boot the game again. You should be prompted with the option to download everything once more.

#### I have tried everything above and am still missing some files

You may just be a victim of Bethesda's terrible system. You can try verifying the game files in Steam to reset the game, and download all the content again from in-game.

If nothing else works, but you are able to get the missing manual downloads down to a small number, you can use the UESP CK wiki to look up the corresponding creation for each missing file: [Creation Club Content by Filename](https://ck.uesp.net/wiki/Creation_Club_Content_by_Filename).
