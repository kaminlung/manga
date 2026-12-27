# Version history

Newest first. The number shows next to "Find a manga" on the home page. Every update raises it: small changes 0.0.x, bigger ones 0.x.0, and 1.0.0 when it is live for friends and family. Write why a change was made in the owner's own words, or "reason not stated".

## v0.4.5 (2026-12-27)
- In the app on the iPhone Home Screen, the background runs on to the bottom of the screen instead of stopping above a flat strip, in dark and light mode, in the drawers and in the reader. Why: the owner reported the strip in Jyugo translate, and answered "yes fix watch and manga" when offered the same fix here. Claude's note: iPhones make the page shorter than the screen (WebKit bug 313800) and paint only the page color below it, so the soft light now fades into that color. Checked with a simulated strip, not on an iPhone.

## v0.4.4 (2026-12-27)
- In the title at the top, "Manga" is now the bright word and "reader" the soft one, instead of the other way around. Why: "highlight the titles for all 3 apps to watch, manga and jyugo", then "i mean white". Claude's note: in light mode the bright word is black, because white would not show there.

## v0.4.3 (2026-12-26)
- The bottom bar hides while the keyboard is open, in search and in the page box, and comes back when the keyboard closes. Why: "In both apps the bottombar is hugged above keyboard. Is this intentional". It was not: iPhones push a bar at the bottom up above the keyboard. Claude's note: hiding it was Claude's suggestion. On a computer the bar stays.

## v0.4.2 (2026-12-26)
- MANGA MILLION manga show their chapters too. Tapping one opens that chapter on the site, and the app remembers where you are, as with the other official sites. Why: "is there a possibility to get list of chapters from outside app manga. and when clikced on it it will go to that chapter outside the app".
- Claude's notes: the other official sites already worked this way, through MangaDex. The chapters are a saved list (`public/millionchapters.js`), read once from the site's own public chapter lists; it holds only numbers and addresses. A few running series swap their newest chapters all the time, so those get one "Newest chapters" row that opens the page of the manga. New manga or chapters there need an update of that file.

## v0.4.1 (2026-12-26)
- The readlist says under each manga where it opens: "In the app", or the name of the site with an arrow. Why: "on readlist i want to show what mangas are readable in app and what outside".
- MangaDex manga with missing chapters say how many there are, for example "17 of 125 ch.": on Home, in search and on the readlist. The manga drawer also lists which ones are missing. Why: "lot of mangadex manga are not complete can this be somehow marked too?"
- Claude's notes: "not complete" was read as chapters missing in the app, not as a series that is still running. The total is the highest chapter MangaDex knows in any language. One or two missing numbers, or a running series less than 10 chapters behind, get no mark, because that is mostly a different way of counting or a translation about to follow.

## v0.4.0 (2026-12-26)
- Home has numbered pages instead of the "Show more" button, the same as Browse in Where to watch: Previous, a page box you can type in, and Next on phones and tablets; the numbers with arrows on a computer. The old page fades while the next one loads, then the list jumps back to its title. Why: "for the home page dont use the show more button. but check watch app browse page with same pagination".
- Claude's notes: 24 manga per page on a phone (8 rows, as in Where to watch), 36 on a tablet and a computer, so every row is full, also after turning a tablet. Only the very last page can end with a gap. The owner on the old version: "the grid is not filled with empty place". Manga with nothing to read are still left out, and every page is filled up to its full number. Because of that, where a far page starts on MangaDex is an estimate, so its number of pages can shift a little near the end, and a jump can repeat or skip a few titles next to it. MangaDex gives at most the first 10,000 of its list. The next page is fetched ahead, so Next is quick.

## v0.3.6 (2026-12-26)
- The close button is a rounded square instead of a circle, in the drawers and the reader. Its corners (14px) are rounder than those of other buttons (10px), close to the drawer's own (16px). Why: "make the close button on drawer square so it fits the style. add more radii to match drawer". Claude's note: 14px is Claude's choice.

## v0.3.5 (2026-12-26)
- Drag to close works as in Where to watch, in the manga drawer and the tap-and-hold menu: pull down from the upper part, or from anywhere while the content is at its top; 20% of the height or a quick flick closes it, otherwise it springs back. Before, only the thin bar at the top could be dragged. Closing always slides down now, also with the close button, a tap outside or Back. Why: "it misses the drag to close like in watch app".
- The rest of the drawer was compared with the movie drawer too: grey shimmering blocks while it loads instead of "Loading chapters…" (the same shimmer on every loading cover), the description comes right under the cover (beside it on a computer, five lines), the cover is half the width on a computer too, content fades up softly, the dimmed page and the cover's glow fade in. An opened description stays open after reading. Why: "when i said check watch app, i expected you to see behaviour and design too".
- Claude's note: both drawers now use one shared set of rules and one drag function, so a change to one reaches both. With a mouse there is no drag, as in Where to watch.

## v0.3.4 (2026-12-26)
- The manga drawer is laid out like the movie drawer in Where to watch: a round 40px close button in its own bar above the content, the cover on one half, "Readlist" as a button with a word level with the bottom of the cover (it was an icon on the cover), a two-line description, the same height, and a centred window on a computer. The close button is the same in the tap-and-hold menu and the reader, and has no white ring when a drawer opens. Why: "the close button in the detail drawer in manga is really large and overlaps content. i want it to be more consistent with movie app". Claude's note: buttons keep this app's less rounded corners; only the close button is round.
- Dark mode is darker: almost no light haze on the page, a solid near-black drawer with only a faint glow of the cover at the top, no glow around the main button, and text a touch softer than pure white. The page behind a manga in the reader was already pure black. Why: "the manga app is really light in dark mode is this good for an app for reading".

## v0.3.3 (2026-12-26)
- The iPhone blur at the top is back and the black bar is gone: the page runs under the status bar again. The title, drawers and the reader's top buttons start below the blur (`--clear`), so it no longer covers them. Why: "the black bar behind status bar looks off. sometimes to logos even goes on top of the black bar"; "visually i like the blur. but it affects the sticky bar". Claude's note: the blur was measured on the owner's screenshot. iPhones no longer get the manifest, because Where to watch had one and showed the black bar while this app had none and didn't. Remove the app from the Home Screen and add it again.
- The black/white button is a small plain icon without a box. Why: "this is not an important feature to get this much attention. maybe just a dark mode icon would suffice".

## v0.3.2 (2026-12-26)
- On the phone the title starts at the same height as in Where to watch. Why: "the app starts higher than the watch app. make this consistent".
- No more blur at the top of the app on the Home Screen. Why: "there is some weird blur on top of both apps". Claude's note: iOS adds that blur itself; it stays away when the page starts below the status bar and a solid strip sits at its top (`.topedge`). iOS reads the status bar setting only when the app is added, so remove the app from the Home Screen and add it again (copy a backup first). Not tested on an iPhone.

## v0.3.1 (2026-12-26)
- The app has a logo: an M that is also an open manga book, one solid page and one page in screentone dots. It shows on the phone's home screen and in the browser tab (there with fewer, bigger dots, Claude's choice, because the fine dots blur when tiny). `tools/icons.mjs` draws every size. Why: "i want to look into a logo similar with watch app"; "im currently thinking of an M that looks like an open manga book"; picked from four versions: "use the screentone page".

## v0.3.0 (2026-12-26)
- MANGA MILLION as a source: the free official site of the publisher of One Piece. A manga opens on that site; the app shows the cover, the description and, when known, how many chapters are free. Search finds its manga too, and uses it when a manga can't be read in the app, before the other official sites. Why: "it seems like there are not enough sources for me to look for the mangas that i want to read", then "yes add".
- Claude's notes: the titles are a saved list (`public/mangamillion.js`), because the site has no list an app can ask; new manga there need an update of that file. Its terms allow links from other sites. Manga that MangaDex marks as erotic are left out, like everywhere in the app. The app can't link to single chapters there, so it doesn't keep your place. The site is said to close at the end of 2027.

## v0.2.3 (2026-12-26)
- The cross on Continue reading is gone. Tap and hold a cover (or right-click with a mouse) opens a small drawer instead, on every cover and search result: Continue or Start reading, Start this chapter again, Chapters and info, Add to or Remove from readlist, Remove from Continue reading. Why: "i dont like an x in the list. its too prominent"; "i like to have the tap and hold approach". The options are Claude's choice ("it should be usefull ones").

## v0.2.2 (2026-12-26)
- Continue reading: a cross on each cover takes that manga off the row, with Undo. Your place and the read chapters stay, and the manga comes back once you read it again. Why: "add option for continue reading per manga that i dont want this anymore to be shown as continue reading similar to netflix and other media apps".

## v0.2.1 (2026-12-26)
- Reader: the previous and next chapter buttons moved to the top, next to the close button, with the same icons. The buttons beside the page slider now turn pages and have chevrons. Why: "the reader overlay is really confusing there is a page slider but the next and previous button goes to next chapter instead of pages".

## v0.2.0 (2026-12-26)
- Search looks in every source at once and shows a list in place of the home list, like Where to watch. Each manga says where to read it: in the app, on an official site, or nowhere. "On your sources" comes first, "Not on your sources" below. An exact title is on top, then the most followed, and fan-made comics last (Claude's choice: MangaDex's own order hid the main series behind spin-offs). Why: "i want to have a list of manga and then already show in this item if they are available for me to read in the app (and which source)"; "filter items that i can watch on top and then all items i dont have source still show them at bottom".
- Opening a found manga switches to its source, also in the dropdown on Home. Why: "once i click on it and i have the option to read it will switch to that source".

## v0.1.1 (2026-12-26)
- Fix: right after an update the app could load with an old style file. Every file now carries the version number, so a new version always loads whole. Found while checking v0.1.0 live.

## v0.1.0 (2026-12-26)
- Readlist: a bookmark on every cover (also in the manga drawer) saves a manga on this device. Why: "i want to add a readlist same as the watchlist from watch app"; "have a bookmark icon on top of the manga".
- Bottom bar with Home and For you; the readlist is on For you. Why: "this should be in a for you bottomtab bar like in watch app".
- Chapter list shows where you are and greys out chapters you finished. Why: "i want to see where im currently add and grey out chapters that i have read". A chapter counts as read once its last page was on screen. On official sites the app can't see that, so there the last chapter you opened is where you are.
- Undo after removing a manga from the readlist; Continue reading at the top of For you, which opens the page where you stopped; a tick on every chapter to mark it read or not read by hand. Why: suggested by Claude, the owner said yes.
- Copy backup and Restore backup at the bottom of For you: a code with the readlist and progress for another device. It merges and never deletes; for each manga the newest position wins. Why: "copy and pasting a code if i want to continue on different device"; "do it in same location and same style as the copy code from watch app".
- Reader: close button top right. Why: "everywhere else is on top right, make it consistent".
- Browser title is "Manga reader" (was "Manga reader test").

## v0.0.8 (2026-12-26)
- MangaDex only lists manga with chapters that open in the app. Manga that only open on an official site are under that site's own source. Why: the owner answered "yes" when asked if those should be hidden from MangaDex too (own reason not stated).

## v0.0.7 (2026-12-26)
- Manga without any English chapter are left out of the lists, in every source. MangaDex says they are in English, but the chapters were taken down. Why: "in home page i see manga with no english available. filter these".

## v0.0.6 (2026-12-26)
- Language button hidden; the app shows English. Why: "hide the language filter for now, will add this later in other location".

## v0.0.5 (2026-12-26)
- Five official sites as sources: MANGA Plus, K MANGA, Manga UP!, Alpha Manga and NamiComi. MangaDex supplies the list of what they have; chapters open on the site itself. Why: "yes add more sources for now".
- "Read on ..." button in the manga drawer when the publisher has the manga on its own site. Reason: same request.
- Sources are one dropdown instead of chips; you pick one at a time. It shows if each source answers and how much it has. Why: "layout wise it would make more sense to add the sources in the dropdown like in watch app. the difference is that the dropdown would be single select". The language button opens the same kind of dropdown.

## v0.0.4 (2026-12-26)
- Simpler home again: grid instead of sideways rows; big button, bottom bar, ratings, Browse and Saved are gone. Kept from Where to watch: the title with "Find a manga", the section title, and the glass look. Why: "dont need to follow exactly"; "no use for the cta button since there is no get inspired feature"; "no need for bottombar now".
- Black/white button back top right, version next to "Find a manga". Reason not stated.

## v0.0.3 (2026-12-26)
- Glass like Where to watch: chips, drawers, tab bar and reader controls are see-through with a blur; soft grey light in the background; a light that travels around the search bar. Black and white kept, corners unchanged. Why: "Make the ui glass like where to watch".
- Home page like the Where to watch screenshot: big button (Start or Continue reading), sideways rows (Popular, Recently updated, Top rated, Finished stories), rating and bookmark on covers, floating tab bar with Home, Browse and Saved. The black/white switch moved next to the language. Why: "make the homepage more similar to where to watch".

## v0.0.2 (2026-12-26)
- Home page follows Where to watch: small line above the title, search bar with the button inside it on the right, "Read from" with the sources as chips, section title with an icon tile. Why: "follow more the layout like from where to watch".
- Corners from 4px to 10px, drawers 16px. Why: "I want the default radii to be bit more rounded".
- Version number and this history. Why: "use version history like in where to watch".

## v0.0.1 (2026-12-26)
- First test: search, two sources (MangaDex, Pepper&Carrot), manga drawer, reader (right to left, left to right, scroll; two pages on a tablet held sideways), black with a white switch.
