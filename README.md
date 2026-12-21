# Keepsake | Pop-up card studio

Release 8.3 · Always distribute this project as `keepsake.zip`.
Unzip the release and upload the **contents** to the root of your GitHub repository. Keep index.html beside the css, icons, js and art directories. Under **Settings → Pages**, select **Deploy from a branch**, then **main** and **/(root)**. Save and use the published HTTPS address. No build, keys or backend needed. For local testing use `python3 -m http.server 8000` in this directory and open http://localhost:8000/. Localhost links only work on your own device.

## Make and send a card

1. Choose **Create a pop-up**. Tap the title to edit. Choose **Inside**, tap the message, then tap **Done** after writing. Check **Back** too.
2. In **Pop-up**, pick butterflies, lightning bugs, a storybook castle, hearts or a simple fold. Use **Design** to change the theme, illustrated panels and photo layouts. Tap **Preview → Open card**. The **Read** button enlarges the right page. A reduced-motion preference skips the first animation. Replay runs the effect.
3. Choose **Send**. Photo-free cards with short enough links can be opened interactively. Pick Text, Email, Share where supported or Copy link. If the messaging app opens empty, paste the copied link. Check the recipient and message before sending. Anyone with the link can read it. The link carries a snapshot, so changes require a new link. Keep the app at the same address.
4. For photos or longer messages, choose **Create animated GIF**, wait for it to finish and tap **Save or share GIF**. Attach it in Messages if needed. GIFs are 480 px square, use a limited palette and loop. They show the opening, then a close-up of the right page for folded cards. Use a PDF for fine details and the full outside back. Messaging apps may resize files, show a still frame or impose limits.
5. For paper, use **Print** to make the main card. **Extras · Paper pop-up kit** makes a separate single-sided US Letter PDF with solid cut lines, dashed folds, glue labels, a scale check and assembly directions. Pick color or outline. Dry-fit one mount first. Fit as many as your card allows. A flat postcard needs a separate folded base.

Projects and photos live in the browser on this device. Save exports before clearing browser data or changing site addresses. Opening a shared link does not import a project. The service worker caches app files after the first online visit. Some fonts need a connection on first use.

The original editor is retained. New modules are js/art.js for illustrative drawing and js/pop.js for the motion, sharing and craft tools.

## What it does
- **Photos:** pick from your library, take one with the camera, paste a copied web image, or add one from an image link. New photos fill the empty spots automatically.
- **Add more anywhere:** tap **＋ Photo** or **＋ Text** under the page to add as many pictures or text boxes as you like on any side (front, inside, back, collage page). Drag to move, use the corner dots to resize (⤡) and rotate (↻), and use explicit size controls. Added photos can have no frame, a white border, an instant-photo frame, or rounded corners.
- **Cut-outs:** transparent PNGs stay transparent (no white box). Any photo can use **✂︎ Remove background** to clear a white, plain or soft-gradient backdrop, with a strength slider and an option to also clear gaps inside the shape. The original stays in your library. On iPhone, for busy photos: long-press the subject in Photos → **Copy**, then **Paste** in Keepsake to use Apple's cut-out.
- **Clean layouts:** added photos get no frame by default and their box fits the picture's shape. Frames: none, **sticker outline**, **soft shadow** (both follow the cut-out's shape), white border, instant photo. Items snap to the page/panel centers and line up with each other while you drag (pink guide lines).
- **Edit on the page:** tap a spot to pick its photo, drag to reposition, use the zoom slider. You can also rotate it, switch between filling the spot and showing the whole photo, or add a filter (Vivid, Warm, Cool, B&W, Noir, Sepia, Fade). Tap any text to change the words, font, size, color, alignment and shadow.
- **Collage:** 14 layouts (grids, mosaics, a photo-booth strip and scattered instant photos) on Letter, A4, 4×6, 5×7, 8×10 or 8×8 paper. You can set the spacing, margin, rounded corners, photo frames, background color and a title.
- **Folded card:** half-fold (5½×8½, two pages printed double-sided) or quarter-fold (4¼×5½, one side of one sheet; the covers print upside down so they come out right after folding). Choose from multiple themes and front designs. The inside left can be illustrated, blank, a photo or a quote.
- **Flat card / postcard:** 4×6 or 5×7, with a note or postcard back (stamp box and address lines). Print it on card-size paper or on Letter with cut marks.
- **Photo prints:** fit as many 4×6, 5×7, 3½×5, wallet, 3×3 or 2×2 prints as possible on one sheet, with cut marks. The photos can be different or all the same.
- **Print / export:** print directly, save or share a PDF at the exact paper size, or save JPEGs to Photos. The preview, PDF and printout all use the same drawing code, so the print matches what you see.
- Undo, autosave, multiple projects and offline support (service worker).

## Printing from iPhone
- **Save / share PDF → Print** gives the most accurate size. In the printer options, set the paper size to match the project.
- For 4×6 or 5×7 cards on photo paper, use **Save as images → Save Image**, then print from the Photos app on 4×6 paper.
- **Double-sided (half-fold cards, postcard backs):** in the Print screen, choose **My printer prints both sides** (turn on Double-sided in Print Options) or **One side at a time** (print side 1, put the sheet back in the tray, then print side 2). If side 2 comes out upside down, flip the **Turn … upside-down** switch and print again. Quarter-fold cards need no double-sided printing.
- Copying web images: in Safari, long-press a picture, tap **Copy**, then tap **Paste** in Keepsake. Many sites block direct downloads from image links, but copy & paste always works.

## Files
```
index.html            app shell
css/app.css           styles (phone layout plus a side panel on wide screens)
js/templates.js       paper sizes, themes, layouts, how each project type is built
js/render.js          canvas renderer used for the preview, PDF and printing
js/store.js           IndexedDB storage, photo import/filters, minimal PDF writer
js/app.js             UI: home, editor, gestures, panels, print/export
sw.js                 network-first offline cache (bump CACHE after big changes)
manifest.webmanifest  icons/   PWA install
```

**Adding a theme:** add an entry to `KS.THEMES` in `js/templates.js`.
**Adding a collage layout:** add `{ id, p: [[x, y, w, h], ...] }` to `KS.LAYOUTS`, with values from 0 to 1 for a portrait page. Landscape is generated automatically.

## Traditional paper pop-ups and custom designer (4.0)
- Browse Birthday, Valentine’s Day, Christmas, or Custom. The original art includes birthday cake, balloons & gifts, birthday present, folded hearts, roses, Christmas tree, winter wonderland, Christmas village and a Christian nativity scene.
- Tap a card to create an editable project. **Pop-up → Preview** displays the hinged card and stationary paper layers. **Read** shows your message at full size.
- **Pop-up → Designer** opens the layer editor. Choose a base and Load base (replaces the draft layers), add artwork or select/upload a photo, select a layer, adjust width, horizontal position, depth along the fold and mount depth, and move layers behind or in front of each other. Up to six layers. **Use this pop-up** saves the design. The editor preserves your existing card message; use Design for the paper/color theme.
- The app stores images on the device. Photo pop-ups can be shared as animated GIFs. Short photo-free cards, including custom designs using the included shapes, can use interactive links once hosted. Links are not private storage.
- **Paper kit** for traditional cards creates a Letter/A4 multipage PDF with a 1-inch scale check, numbered artwork outlines, separate reverse-fold box strips sized for the card, and assembly directions. Outline-only mode is available. Print the actual card separately. Use cardstock; test each strip and cutout in the folded card before gluing. Custom placement is an approximation: the digital preview does not verify physical collisions or simulate the exact movement of every handmade mount. Photos can use a rectangular, oval or simplified single-piece subject outline from a transparent PNG. Custom image sharing follows the same GIF-only policy as regular photo cards.
- Original reusable paper illustrations are bundled and dedicated under CC0 1.0 (LICENSE-ART.txt). No external artwork downloads are required.

## Editable design files, reusable stencils and backups (5.0)

- **My stencils → New stencil** opens a dedicated designer. Load one of the starter designs, add artwork from the included library, choose an existing photo, upload an image, or draw your own closed shape with a finger or mouse. Select individual layers and adjust position, width and mount depth; move or remove layers. Name and save the stencil to your library. Use **Edit stencil** to change it, **Use in a new card** to create an independent card with its layers, or **Print stencil PDF** for numbered cut outlines and matching paper mount strips. The kit lets you choose Letter or A4 and a half- or quarter-fold size. Dry-fit the pieces before gluing.
- From any folded card's **Pop-up → Designer**, choose a saved stencil and **Load** (replace draft layers) or **Add layers** (append to your design). The limit remains six layers per card. **Save to stencil library** saves an independent reusable copy; the paper kit also has a save option. Hand-drawn shapes are stored as editable normalized closed contours and can be recolored, rearranged, or printed in outline-only mode. Draw one connected outline; test handmade pieces before assembly.
- **Design files (⋯)** in the editor, **Share** on the project list, or **Send → Share editable card file** creates a self-contained `*.keepsake-card.json` file containing all card text, styling, layout, pop-up data and original referenced images. The recipient imports it using Keepsake's **Backup & import → Choose file**. No account or cloud server is required. The GIF/link features still work independently.
- **My stencils → select a stencil → Share editable stencil file** exports a `*.keepsake-stencil.json` file, including its custom art and any source images. Someone with Keepsake can import and reuse the editable stencil; someone without it can use the printable PDF.
- **Backup & import → Create backup** exports a dated `keepsake-backup-*.json` file containing every saved project, stencil, and original photo in the library (including unassigned photos). Save the backup in a safe location such as Files or iCloud Drive. It is manual; there is no automatic sync. Backups are limited to 180 MB to keep mobile browser memory manageable. If a library is too large, export individual projects/stencils instead. If a source photo was intentionally deleted before exporting, the unavailable reference is omitted and the interface warns about it.
- **Choose file** previews the counts of projects, stencils and photos before import. Restore creates new copies with remapped IDs, so existing projects are never overwritten. Imported images retain the original bytes. Files are validated and saved as an atomic batch. Do not share full backups with strangers: backups and editable design files contain private photos and messages in plain JSON.
- Existing v4 data migrates automatically with an added IndexedDB stencils store. If an old tab prevents the upgrade, close it and reopen Keepsake.

## Release 6.0 — Interactive 3D cards and deluxe artwork

- Open a card, then drag to orbit the scene through a full turn. Drag up/down to tilt; pinch, scroll, or use the plus/minus buttons to zoom. Use Reset view to return to its original angle. On classic pop-ups, slide Open angle to fold and unfold the paper manually. Keyboard users can focus the canvas and use arrows, plus/minus, and Home.
- Folded pages, the central crease and each separate pop-up layer occupy a perspective 3D scene with depth-tested occlusion. The 3D viewer and layer designer run locally using WebGL and include a Canvas fallback. This is an illustrated paper model, not a physically exact paper-fold simulation.
- In the Christmas gallery, try Christmas village deluxe and Bethlehem • deluxe nativity. Eight original, detailed, individually editable illustrations are included in the art directory, with connected contour paths for cutouts. These layers are also available in the designer for other occasions.
- Wider artwork can fill more of the digital card. The printable kit caps cutouts to the available folded-card width and height, so some oversized digital pieces are reduced for printing. Dry-fit each mount and piece before gluing; paper kits are not mechanically verified prototypes.
- The interactive share link carries the viewable card design; the recipient can freely orbit it. Animated GIFs remain fixed movies. Existing projects, basic templates, custom photos, stencils, imports, exports and backup remain compatible.
- The app icon/name and output archive name remain unchanged.

## Release 7.0 — AI Prompt Studio and free stencil sources

- Open **AI Prompt Studio** from the home screen, My stencils, or Pop-up designer. Pick an occasion, scene, art style, palette, colored art / black-and-white outlines / silhouettes, cutting difficulty, and one to six cutouts. Edit each subject and choose a contact sheet or individual images. Copy the generated text, download it as a TXT, or open your preferred image generator in a separate tab. The last prompt setup is remembered locally; download it to keep a separate copy. Keepsake does not call an AI API or generate the image itself.
- **Free stencils** lists verified starting points for public-domain and openly licensed artwork, plus free personal crafting templates. Read each site's terms and the individual asset's license before redistribution. No third-party site content is bundled or fetched automatically.
- **Import artwork or sheet** supports individual PNG, JPEG, WebP, SVG and browser-readable images. It automatically detects well-separated artwork on white or transparent sheets; manually choose the prompted layout if detection is uncertain. Optional gutter alignment locates clear separation near expected lines; disable it for an exact grid. Use Slice artwork for arbitrary rectangular regions. Preview, name and select the individual cutouts before saving. A background-removal option can remove a plain, edge-connected opaque background; it is not AI subject segmentation. Keep transparent backgrounds for best results.
- Import from the home library to create a reusable stencil with individually editable layers, or import directly into the designer to add or replace layers (up to six total). Imported artwork is saved as local raster photos; the original stencil export and full backup include those photos. Printable outlines use the existing simplified subject boundary and separate folding mounts. Arbitrary PDF popup mechanisms and editable SVG paths are not imported by this tool.
- The prompt builder, external link directory and importer are all static, local, and work without a paid service; visiting an external site or generating an image there requires internet and is subject to that service's terms/costs.

### Free resources
- Openclipart ([CC0 information](https://openclipart.org/share)): public-domain clip art.
- [SVG Repo](https://www.svgrepo.com/page/licensing): vectors under varying licenses; inspect each item.
- [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia): freely licensed and public-domain artwork; attribution or share-alike may apply.
- [Canon Creative Park](https://creativepark.canon/en/special/popupcards/index.html), [Peter Dahmen](https://peterdahmen.de/en/category/tutorials/) and [Robert Sabuda](https://www.robertsabuda.com/): printable projects and folding instructions. Follow source-specific terms; commercial reuse and redistribution may be restricted.

## Release 7.1 — Artwork search & filters
- Home quick links open Openclipart, SVG Repo, and Openverse directly. Free stencil sources includes Public Domain Vectors in addition to the existing sources.
- Type a subject or tap a quick category. Pick an art style, license category and format. The directory is filtered by source-level metadata, and supported sites receive the subject/style search terms. Openclipart and SVG Repo have direct search links, including native SVG Repo outline/monocolor/multicolor paths. External results open on their own sites; Keepsake does not scrape or cache third-party results. Check the individual item's license and format.
- My stencils can search the saved stencil name and layer names and filter by layer count.
- In Import artwork or sheet, choose original, vivid, warm, cool, grayscale, sepia, high-contrast black and white, black or custom-color silhouette, or cutting outline. Effects preview before save and preserve the alpha channel. Silhouette and contour filters require transparency; remove a plain background first if needed. Filters are baked into the locally saved imported pixels (the downloaded original is not changed).
- [Public Domain Vectors license](https://publicdomainvectors.org/en/public-domain) and [Openverse](https://openverse.org/) are additional free-art starting points. Review individual licenses.

## Release 7.2 — Folding pop-ups, direct placement & crop
- Traditional paper pop-ups now use hinge-driven book-space geometry: each cutout and its support fold into the angular gap between the two card pages. Closing the card animates the same mechanism in reverse. The 3D viewer and designer use the same folding geometry; printed paper mechanisms still require dry fitting. This is a visual approximation of folded paper, not a rigid-body simulation or a physical collision check for multiple pieces.
- In **Pop-up → Designer** (or **Edit pop-up pieces** from the local preview), choose **Move pieces**, tap any visible piece, and drag it on the fully open card. Choose **Rotate view** to orbit/pinch, or adjust the opening-angle slider to inspect the fold. Position sliders and keyboard arrows also move the selected piece, Undo move reverses the most recent direct move, and the wider placement range reaches across both pages. Use this pop-up saves the changes. Stencil and interactive link validation accepts the wider range; update the hosted app before opening newly shared links.
- Tap a regular photo on a card and choose **Crop photo**, or select a photo layer in the pop-up designer and choose **Crop photo**. Drag the crop corners or the crop area, use aspect-ratio presets and fine adjustments, rotate the image if needed, and press Use crop. This saves a new photo in your library and updates only the selected spot/layer, preserving the original and transparency. Imported contact sheets can also be cropped before splitting.

## Release 7.3 — Editable template text & mixed formatting
- Tap any editable text box, including built-in titles, inside messages, quotes and back text. Drag it to reposition; drag the lower-right handle to resize the box independently of type size; drag the upper-right handle to rotate. Use the font size control to change type sizes. For precise placement and a reset to the original template geometry, open **Text box position & size**.
- Highlight words in the text field using the device's native text selection, or choose a message section from **Format**. Font, point size, color, bold, italic, underline, strikethrough, shadow and uppercase can be applied only to that selection. **Entire text box** changes inherited defaults without deleting explicit selection overrides. Reset formatting removes selection overrides (or all box and range formatting when the entire box is selected). Editing text preserves unaffected style ranges.
- The compact point-size input and slider honor exact sizes when manually changed. Auto-fit is now explicit, with a displayed fit percentage and an overfull text warning. Enlarge the box or enable Auto-fit if a chosen size does not fit. Alignment, vertical alignment and line spacing apply to the whole box.
- Mixed-font text is laid out in points and drawn by the same canvas renderer for screen, print/PDF, animated GIFs, and 3D previews. Text box positions and style runs are included in editable design files, backups and eligible interactive links. Links still have their existing length limit; long/photo cards can use editable sharing or GIF.
- Read mode shows the complete inside spread when a text box sits on or crosses onto the left page; this prevents text from being cut off in the recipient's flat reading view.

## Release 7.4 — Multi-image artwork import

- In **Designer → Import artwork / sheet**, select up to six image files at once, or use **Add images** to collect them in smaller batches. Each file may contain one or more independent cutouts with previews, inclusion checkboxes, names, and editable crop regions.
- Multiple source sheets are detected independently. Choose the pieces you want to use; if more than six pieces are detected, deselect extras or import them in a separate design. The six-layer maximum remains in effect; **Add** respects the remaining layer slots and **Replace** uses the full six slots.
- Background removal and artwork filters apply to the entire selection. Individual images are resized to a maximum of 1600 pixels on the long side when loaded as a multi-image batch, preserving 2400-pixel support for a single contact sheet. All processing remains local.
- The same importer is available when creating a new editable stencil. Imported images stay embedded in existing editable card/stencil exports and backups.

## Release 7.5 — Blank cards, editable template items, custom decorations and paper kits

- New custom pop-up cards start with blank faces and zero paper layers. Other templates retain their starter design until you hide it.
- **Design → Template elements** controls starter artwork, borders, empty photo spots and template text per face. Remove a single template text box directly from the text editor, clear starter items on all faces, or restore them. Added items and filled personal photo spots are preserved. Remove all paper pop-ups or restore the base layers separately; the designer can save zero layers. Changes support Undo.
- **Decorate / Borders & accents** adds independently editable decoration to the cover, each inside panel, and the back. Choose borders, stars, hearts, leaves, snowflakes, confetti and diamonds, with customizable placement, spacing, accent size, thickness, colors and optional paper background. Use presets or copy a style to all panels. Printed pages, interactive links, card exports and backups preserve the choices.
- **Paper kit** uses the actual card's cutouts, shape choices, mount depth, and printed face artwork for its assembly preview. Optionally include the designed card pages in the same PDF with the numbered cutting and folding templates. Subject cut lines use a simplified convex boundary, not an exact detailed contour; test fit before gluing.

## Release 7.6 — Photo assets & live placement

- **Use as pop-up** in the card photo editor, **Use photos as pop-ups** in Photos, and **Photo art assets** in the pop-up designer open a thumbnail-based library picker. Select or upload several images and add them to available layer slots or explicitly replace the existing layers; no new copy is made when using the original library photo as a layer.
- The artwork sheet importer also accepts saved library photos, so you can crop and filter them or remove plain backgrounds before making cutouts. The layer editor supports cropping, replacement, rectangular/oval/subject shapes and local plain-background removal that saves a separate PNG copy.
- The designer keeps its 3D preview and Apply action visible while the settings area scrolls. Adjust width, position and mount depth directly beneath the live preview, use +/- for small changes, or drag the art in the scene. Reset view fits oversized pieces into the preview without changing their physical dimensions.
- Photo pop-up layers use the existing six-layer limit and are included in editable designs, backups, animated GIFs and printable paper kits. Photo-bearing designs cannot use the text-only interactive share link.

## Release 7.7 — Automatic sheet detection & artwork slicing

- Import AI-generated contact sheets and preview individual detected cutouts without selecting a grid first. White or transparent gutters are required for reliable automatic detection. Manual layouts also support stacked 2/3-piece and 2×3 grids.
- **Slice artwork** opens a numbered region editor: drag regions, resize from corners, select a region with numbered buttons, draw or delete regions, undo, and fine-tune positions using sliders. Use slices to return to the import preview. Each region has its own crop, name and inclusion checkbox.
- Multiple sheets and individual photos can be imported together. The six-layer cap is enforced across all selected pieces, not the number of source files.
- Selecting a recognizable contact sheet from **Photo art assets** opens the slice importer automatically. For undetected layouts, use **Edit / slice selected artwork** from the picker. For an existing photo layer, choose **Edit / slice artwork** to replace only that layer with selected slices, subject to available layer slots.
- All cutting is local and non-destructive to the original download or existing saved photo. New selected pieces are stored as individual editable photo layers, with transparent subject outlines when background removal succeeds. Paper kits, stencils and portable card exports use those individual assets. Plain-white removal is conservative to reduce damage to pale illustration details; busy or adjoining artwork may need manual regions or an external background remover.

## Release 7.8 — Borders and free frame artwork

Decorate → Border style offers 12 new patterns and eight new presets. Free border artwork links to Openclipart and Public Domain Vectors. Download a frame, choose Import border and apply decorations. The frame stretches to the selected panel. Clearing near-white pixels is enabled by default. Disable it for artwork with white details and an already transparent center. Imported borders use the photo library and travel in editable files and backups. Use editable sharing or GIF for cards with image borders. Built-in patterns work offline.

## Release 7.9 — iPhone and iPad printing

- The primary Print button sends the prepared, correctly sized PDF to the native share sheet on iPhone and iPad. Tap Print in that sheet and choose your AirPrint printer; saving the file first is unnecessary. The browser cannot choose your printer or automatically start a print job.
- If native sharing is unavailable, Print opens the PDF viewer. Open printable PDF also works as an explicit fallback. If opening a tab is blocked, a direct PDF link is displayed. Desktop printing continues to open the regular browser print dialog.
- Automatic duplex prints both pages; manual duplex sends only the selected side. The inside rotation switch, page size and chosen quality are applied to the same rendered pages in printing, PDF sharing, and image saving. Preparation cancels obsolete render jobs when settings change. Existing projects are unaffected.


## Release 8.0 — Stencil packs and named assets

- **My stencils → Import artwork**: import sheets or individual images, detect clean gutters automatically, choose grids of up to 24 pieces, or draw up to 24 manual slice rectangles on a source image.
- Select the desired cutouts and choose a batch size (1–6). **Save selected as new pack** creates one stencil; larger selections are divided into sequentially named packs. Save additional groups without reopening the sheet. **Select next batch** selects the next unpacked pieces. The six-layer limit for an individual card or stencil remains.
- Give each piece a name. Changing a name automatically saves that cutout to My assets, even when unchecked. **Save named assets** stores the remaining named cutouts without making a stencil, and saving or importing a pack also saves all named nonempty cutouts. Saved artwork is reusable and searchable; multiple packs in one session can reference the same asset. Editing saved artwork pixels creates a new asset instead of overwriting the earlier version.
- Import more than six source files from My stencils: the first six are active; additional files wait in a queue. Save the current named assets before loading the next image batch. Clear a name if you want to skip an unwanted piece. The card designer still limits active source files to six.
- **My assets** is available on Home and in My stencils. Search by name, select transparent cutouts or photos, create a pack from existing assets without duplicating them, or edit and slice more artwork. Packs can be exported, printed, reused and backed up with the rest of the local library.
- Import processing and storage remain on-device. The browser's storage capacity still applies; use full backups regularly.


## Release 8.1 — Edge-anchored V-folds and paper springs

- In **Designer**, select any layer and choose **Mount mechanism**. The original four-panel strip remains the default for backward-compatible placement. **Edge-anchored V-fold** adds two mirrored glue tabs, one per card page, and a low two-wing backing. The artwork folds at its center and rises as the card opens. The anchored center must lie on the spine, so the left/right slider is disabled for this mechanism; move it up/down the spine with Back/front. Adjust width and glue-tab depth. **Paper spring** adds an interleaved-paper accordion beneath a light, uncreased cutout on either page; adjust its width and placement. It rises above the page rather than standing vertically. **Apply mount to all layers** changes the whole design at once.
- The artwork importer can set the mount for new cutouts and stencil packs. Slicing an existing photo layer starts with that layer's mechanism. Saved cards, stencils, backup files and supported digital sharing preserve the per-layer mechanism. Older files with no mount setting retain the original strip.
- **Paper kit** uses individual layer choices, or temporarily overrides them with one style for all pieces. The PDF contains the matching numbered cutting patterns, a measured mounting position, illustrated assembly instructions for each mechanism used, and a scale reference. V-fold guides show the center crease, 45° placement, two glue tabs and lower backing. Spring guides include two measured equal strips, alternating fold steps and glue locations. Reprint or trace spring strips on lightweight paper if the art is printed on cardstock. Printing still uses 100% / actual size.
- New mounts are fitted to the closed card's dimensions; the printable kit may further scale large art to fit the sheet. Test-fit using removable tape before permanent glue, and test spring stiffness and multiple-layer clearance. The digital V-fold uses rigid symmetric wing geometry. The spring is a visual approximation; paper stiffness, material thickness, collision clearance, adhesive strength, and assembly have not been physically tested.
- Craft references: [BMCC Makerspace — Paper Pop-Ups Workshop](https://openlab.bmcc.cuny.edu/makerspace/popups/) and [Sam Noble Museum — Make a Paper Spring](https://samnoblemuseum.ou.edu/wp-content/uploads/2021/04/sis_springs.pdf#page=3). The app uses its own templates and diagrams.


## Release 8.2 — Page-local hinges and linked lifts

- The **Mount mechanism** menu adds **Linked page lift** and **Free-angle spring hinge**, as individually selectable mounts. Unlike the V-fold, these do not require the art or hinge to sit on the central spine. The crease is part of the glue-down mounting support, not an additional fold across the whole card.
- Linked page lift: a local backing hinge on either leaf raises uncreased artwork as the opposite page pulls a second paper strip. Both pivots are parallel to the spine. The link's mathematically fixed length is calculated from the hinge position and backing height. The simulation closes flat and rises upright at 180°. Artwork is automatically fitted to stay within the closed page.
- Free-angle spring hinge: glue down a local hinge and an interleaved spring behind the artwork. Rotate the crease through 0–359°, with 90° presets. The closed cover compresses the spring; opening releases it. The physical spring's final rise and strength depend on its paper and assembly. 
- Use **Fold map** in the designer to drag individual numbered mount positions on either page and see fold axes, glue areas, approximate folded footprints and the opposite-page driver anchor (A). Optional quarter-inch grid snapping, exact fitted position/width readouts and an estimated footprint overlap warning help plan multiple layers. The overlap warning is conservative and excludes the original strip mechanism. **Test open / close** animates the design through its closing and opening range. 
- The Paper kit adds fitted supports, measured driver strip, local hinge backing, spring strips and illustrated mechanism-specific instructions. For page-local mechanisms it includes separate full-size left and right fold/anchor transfer pages by default. Print at 100%, align each guide to the top and spine of the corresponding inside page, and transfer its numbered hinge/glue locations. Do not cut these guide sheets into the main card. Legacy strip markers are approximate.
- Per-layer mounts and local crease angles persist in reusable stencils, cards and backups, and supported shared cards. Existing saved designs retain their original mechanisms. 
- Physical designs are not prototype-tested: use scrap paper and removable tape to test clearance, paper thickness, link travel and spring force before permanent assembly. Closed footprints and the spring animation are estimates, not a physical collision or force simulation. If a linked hinge binds, stop and adjust the mock-up rather than forcing the card.

## Release 8.3 — Clean card-front artwork and protected touch controls
- On the Front tab tap **Card front**, or choose **Design → Front design → Card front artwork**. Select a photo from the asset library, upload a finished image, paste one, or choose an image link. Existing layouts and source photos remain saved. You can also select a photo already on any card page and tap **Use as card front**.
- The dedicated artwork occupies the actual front dimensions, independent of the card type, paper size or added photo frames. Default **Fit whole artwork** centers the design, preserves aspect ratio and preserves the entire image. **Fill cover (crop)** fills the space without stretching, and can crop edges. Set a ⅛ or ¼ inch print margin for printers that cannot print to the edge. The panel displays the current card size and nominal artwork pixel dimensions at 300 dpi.
- Cover mode defaults to a white background, no starter title, and no additional overlay decorations. Existing added objects and decorations are hidden (not deleted); enable **Show extra front elements & borders** to display them. Adding a new front element or selecting Decorate deliberately enables overlays. Switch back to another front design to restore its template contents. The inside and back do not change.
- The cover is aligned to the physical page and uses the same drawing path for digital previews, images, PDFs and printing. Only its crop, explicit zoom slider, filters and rotation affect the artwork, not size handles or pinch gestures.
- App chrome no longer supports text selection, native long-press image callouts or double-tap/pinch page zoom gestures in the editing area. Actual input and textarea fields still support selecting, copying and editing text. One-finger dragging and resize/rotate handles remain available. The 3D viewing controls retain deliberate orbit zoom.
- Cover fit, margin, artwork source and overlay visibility are saved and travel with editable card files and full backups. Photo cards continue to use GIF or editable file sharing rather than photo-free interactive URL sharing. Actual edge-to-edge printing depends on printer support.

### Coordinated card artwork sets
- AI Prompt Studio now offers Pop-up pieces, Card front artwork, Matching borders and Coordinated set (three separate prompts) with common occasion, scene, art style and color palette plus card size, cover greeting and border count. The generator is still external; generate the three prompt sections separately.
- From **My stencils → New artwork set**, choose a full front, add up to 24 complete border variants (choose from assets or import and manually slice a sheet), assign a border to each of the four pages, and optionally add up to six pop-up cutouts. Each named border stays in My assets. Complete frames are not treated as silhouettes. Use a set with or without pop-ups; edit its pop-up mechanisms in Edit stencil.
- **Vintage Christmas border collection** imports the seven supplied border images cropped individually from the three user-created sheets, without option labels. They are preserved with their original white/parchment centers. No finished front illustration is included because the supplied front example is a screenshot rather than the source artwork. Choose your original front separately.
- **Use in a new card** creates a clean template with the matching cover and assigned borders. Assigned borders are fitted with their original proportions and sit under template text and added content. A finished cover takes priority over a front border. All border alternatives remain in the artwork set, even if not assigned. In the card editor, choose saved border under Decorate to reuse them.
- Artwork sets share/export as editable stencil files; the cover, assigned/alternate borders and pop-up images are included. Backups preserve these assets, and restores remap image references to new copies. Design files → Save card as artwork set captures a card's cover, image borders and traditional pop-up pieces.
