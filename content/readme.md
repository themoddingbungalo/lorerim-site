# ReadMe

Everything you need to install, set up, update and remove LoreRim. Read it top to bottom before you start: most installation problems come from a skipped step.

## Preamble

LoreRim is a complete overhaul of Skyrim Anniversary Edition, designed to modernize the visuals and combat of the game while also staying true to lore and bringing back gameplay mechanics from previous games. This modlist is heavily focused on immersion, role-playing and progression.

The main gameplay overhaul in LoreRim is Requiem. Requiem completely delevels the world of Skyrim and encourages careful preparation before combat. Attack - Modern Combat Overhaul provides a basis to revamp third person combat, and new animations are included for both first and third person combined with a stance system, allowing players to choose their favorite animation style.

There are multiple EnaiRim mods included to help counter Requiem's default harshness. Growl, Sacrilege, Wintersun Faiths and Apocalypse Magic are all at your disposal.

This list is challenging, but it is up to you, the player, to overcome those challenges and become the Dragonborn of Legend. Each level, you will get stronger than the level before.

## System Requirements

### Disclaimer

Owing to the need to clean master files and certain errors with Wabbajack, LoreRim only supports **English Steam versions of Skyrim Anniversary Edition**. GOG and other languages are not supported. The specific version used is 1.7.99.

> **WARNING**
>
> LoreRim requires the full paid update to Skyrim Anniversary Edition. It is not, and will not be made, compatible with the non-paid update or older versions.

Only Windows 10 and 11 work with Wabbajack fully. LTSC, special variants, lightened editions or any other modified variant **will not work**. Your Windows version must be 21H2 or newer to run both Wabbajack and LoreRim.

Running the list from hard disk drives or external drives is **strongly advised against**. A lot of content is swapped at game run time and, as a result, fast storage and RAM are needed.

### Recommended System Requirements

LoreRim requires a mid-tier modern system to run to its fullest potential. The recommended specs given below are based on utilizing the ENB in the list. For Community Shaders, you can subtract a little bit from them. Users have reported being able to run on hardware slightly lower than this, however your mileage may vary.

Recommended for 1440p (2K non-ultrawide):

|         | Default profile                              | Ultra profile                                |
| ------- | -------------------------------------------- | -------------------------------------------- |
| CPU     | 10th generation i7 (desktop) or better       | 12th generation i7 (desktop) or better       |
| RAM     | 32GB DDR4 + 40GB pagefile                    | 32GB DDR4 + 40GB pagefile                    |
| Storage | SATA SSD or higher                           | M.2 SSD                                      |
| GPU     | RTX 3070 (desktop) or better                 | RTX 4070 (desktop) or better                 |

**Space required:** 300GB download size, ~350GB install size, ~650GB total.

> **WARNING**
>
> Setting up a pagefile is a required step. See [how to set up a pagefile](https://www.tomshardware.com/news/how-to-manage-virtual-memory-pagefile-windows-10,36929.html).

## Installation

Installing LoreRim is relatively easy and, if you have Nexus Premium, will be a simple waiting game. If you are updating the modlist, you can safely skip to [Updating the modlist](#updating-the-modlist).

### Pre-Installation

Prior to installing LoreRim, please complete the following steps.

1. Set up a 40GB pagefile (40960MB). See the warning above for how to complete this step. **Restart your PC.**
2. Install [Visual C++ x64](https://aka.ms/vs/17/release/vc_redist.x64.exe).
3. Install **both** [.NET Runtime v6 desktop x64](https://dotnet.microsoft.com/en-us/download/dotnet/thank-you/runtime-desktop-6.0.36-windows-x64-installer) and [.NET Runtime v9 desktop x64](https://dotnet.microsoft.com/en-us/download/dotnet/thank-you/runtime-desktop-9.0.6-windows-x64-installer), then **restart your PC.**
4. Change Skyrim so it does not [automatically update](https://help.steampowered.com/en/faqs/view/71AB-698D-57EB-178C#disable).
5. Fully uninstall Skyrim by deleting the folder and the `Skyrim Special Edition` folder inside `\Documents\My Games`.
6. Fully disable OneDrive and any other programs which hook into user file areas.
7. Reinstall Skyrim into a location that is not Program Files. Somewhere like `C:\Games` is a good location. If you only have one drive, look into LostDragonist's [SteamLibrary tool](https://github.com/LostDragonist/steam-library-setup-tool/wiki/Usage-Guide).
8. Start the game once and let it do the graphics check. Do not worry about the settings, as they will be replaced during installation.
9. Launch the game to the main menu and allow it to download the paid addon files. **Do not verify your game files.** If you are having trouble with installing Creation Club content, check out our [missing downloads guide](/support/known-issues/#missing-manual-downloads).
10. Remove or disable any 3rd party antivirus such as MalwareBytes or Webroot. These will mess with the installation and, in the case of the latter, cause more problems than they solve.

### Wabbajack Installation

#### Installing Wabbajack

Once you have completed pre-installation, download the [latest version of Wabbajack](https://github.com/wabbajack-tools/wabbajack/releases) and place it in a folder such as `C:\Games\Wabbajack`. Do not place it in Program Files, on your desktop or in your downloads folder. I recommend placing it on an SSD, as it will work quicker on there.

Installation video:

https://www.youtube.com/watch?v=nApuOZWp12c

#### Downloading and installing LoreRim

Downloading and installing LoreRim can take a while depending on your internet connection and computer. To install LoreRim, complete the following steps.

1. Open Wabbajack and click on browse modlists.
2. Press the download button on LoreRim and wait for it to download.
3. Set the installation folder to be somewhere like `C:\LoreRim`. Do not install it to your desktop or downloads folder.
4. The download location does not need to be on an SSD, but it makes installing a bit faster.
5. Press the play button to begin.
6. Go and pet your nearest fluffy animal whilst Wabbajack does its thing. Alternatively, read through this readme again.
7. If the installation is successful, jump for joy and move on to post-installation. If the installation is unsuccessful, follow what is below.

#### Problems with installation

It is possible that you may encounter an error with Wabbajack when installing. Some common issues are listed below.

**Could not download x**

- Big files can fail to download due to connection issues. You can either run Wabbajack again or download the file manually. If you decide to manually download it, make sure to place it in the same place as the other downloads.
- Make sure you have downloaded all the paid AE update content!

**x is not a whitelisted download**

- This will happen when I update the modlist. Please check if there is a new update or wait until you see a release ping.

**Wabbajack could not find my game folder**

- Either buy the game or go back to the Pre-Installation step.

**Antivirus reports a virus**

- You did not follow the steps in Pre-Installation. Go back and follow them.
- Again, as listed in the previous steps: I recommend temporarily disabling Windows Defender during the download process if you get a false positive for DynDOLOD. DynDOLOD is safe, it is **not** a Trojan. Either that, or add an exception to the download path.
- If you have followed it, then you can fix this by [adding an exclusion for Mod Organizer in Windows Defender](https://www.thewindowsclub.com/exclude-a-folder-from-windows-security-scan).

## Post-Installation

https://www.youtube.com/watch?v=6aRAmskgGVo

### Stock Game & Root Builder

LoreRim utilizes a Wabbajack technology called Stock Game. What this essentially does is create a copy of your Skyrim installation within the installation location of the list. This enables greater compatibility with other modlists.

LoreRim also utilizes Root Builder alongside Stock Game to enable easier management of hooks such as ENB, ReShade and Engine Fixes. Please see our guide to [Root Builder](https://github.com/The-Animonculory/Modding-Resources/blob/main/Root%20Builder%20for%20Skyrim%20AE.md) for more details.

### XMP / EXPO / RAM overclocking

Skyrim is an old game and very memory sensitive. I **do not recommend** enabling XMP/EXPO or overclocking your RAM while playing it. You can check if XMP/EXPO is enabled in your motherboard's BIOS settings.

### Optional mods: ultrawide support & performance

LoreRim comes with several list customization options. There is ultrawide support under the "Widescreen Support" section of Mod Organizer 2. There are several ENB presets to choose from. **Only click one option at a time.**

### Profiles

Using the drop-down menu at the top of MO2, you can select from one of 2 profiles.

- **Ultra:** full 3D tree LODs, grass LODs, Nature of the Wild Lands as the default tree mod, heavier ENB.
- **Default:** 2D tree LODs, no grass LODs, Happy Little Trees as the default tree mod, lighter ENB.

> Saves are **not** compatible between profiles. They each use different mods that cannot be removed mid-playthrough.

Note: screenshots save to `Overwrite\Stock Game`.

### Starting up the list

Open the installation folder and double-click on the program called `ModOrganizer.exe`.

Make sure the dropdown box on the right is set to LoreRim and press the Run button.

### In-game MCM options

LoreRim has no required MCM options to be selected; however, you can load the SmoothCam preset if you wish to do so.

You are welcome to change any others to achieve your desired setup.

### Creating your character

After creating your character, everything will be automated. You will be prompted to choose your starting skills, birthsign, traits and starting location.

- Birthsigns are permanent.
- You can pick 3 major and 6 minor skills. Major skills give +10 skill bonuses and determine your starting gear. Minor skills give a +5 skill bonus.
- You can pick up to 2 traits. There is a way to eventually unlock a 3rd trait later in the game (progress the main quest).
- You can either exit through the main door or pick a starting location by talking to the dragon. You can begin the attack on Helgen by renting the best room at Helgen's inn.

### Default hotkeys

- For INI related controls, please see the [Input Script reference](https://ck.uesp.net/wiki/Input_Script).
- Pressing `F11` opens up a controller map.
- All controls are changed either in the in-game settings, MCM menus or in the "LoreRim MCM and INI Settings" mod.

### Gameplay tips / unlocking cool mechanics

- You can unlock the ability to dodge in first and third person in the Evasion tree.
- You can unlock Dynamic Dodge Shots with bows, also in the Evasion tree.
- You can unlock use of a secondary dagger (pulling out a dagger when using your bow) in the One Handed perk tree.

### Known bugs and crashes

- "Crashing" on loading can occur on any modlist, and loading a save mid-session is not recommended for modded Skyrim. Instead, I highly encourage utilizing the built-in death alternative mod. This prevents needing to reload on death.
- Wheeler can cause crashes when assigning self-made potions/poisons/etc. and using your last one. If this happens, press `Home` to open dMenu, navigate to Wheeler and choose "reset all wheels".

## Updating the modlist

Before updating, please check the changelog and back up your saves. You may need to start a new game after certain updates.

Updating is like installing the list. Simply make sure your paths are the same and tick the overwrite existing modlist button.

> Any mods you have added will be deleted when updating.

## Removing the Modlist

Simply delete the folder, and you have uninstalled it.

## Credits and Thanks

- **You** for reading this.
- **Shazdeh** for SOOOOO many things in LoreRim. Absolute legend.
- **Patman & JPSteele** for LoreRim's Bestiary addon.
- **Althro & Ylikollikas** for answering all my questions.
- **Bingus, Curly & Aljo** for creating Ascensio, upon which the first version of LoreRim was built.
- **DiscloApproved** for revamping LoreRim's NPCs.
- **Abandoned by Arkay & Camboi** for inspiring me to create a Requiem-based modlist.
- **Halgari and everyone on the WJ Team**. Wabbajack is awesome and so are you.
