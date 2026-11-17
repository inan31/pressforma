# Spot UV: adding the picture and a simple step-by-step section

Section 11.9 "Spot UV and drip-off" is already in the book (the post-press finishing chapter), but the work steps aren't shown as one clear list or picture. This plan adds both.

## What will be added
1. **Your picture** goes right after the start of section 11.9.
   Caption: "Spot UV process: from positive film to UV curing (manual screen method)".
2. **A short 6-step list** in simple language, right after the picture:
   - Step 1: Positive film. Take the parts that should shine (logo, name, design) onto a separate layer, make them 100% black, and print them as a positive on clear film.
   - Step 2: Screen preparation. Expose the film onto a screen frame coated with emulsion under UV light, then wash it. Only the logo area of the mesh opens up (like screen printing).
   - Step 3: Setting the sheet in place (registration). Lay the printed, matt-laminated sheet exactly under the screen.
   - Step 4: Applying UV varnish. Pull the squeegee across. The varnish goes only through the open parts and lands on the logo.
   - Step 5: UV curing machine. Pass the sheet through the conveyor UV curing machine. The varnish hardens like glass in a few seconds.
   - Step 6: Result. Only the chosen parts shine; the rest stays matt.
3. **A small note on uses:** business cards, cosmetic cartons, medicine boxes. Also a reminder that it needs a matt lamination base, plus one positive film and one screen (cost).
4. The existing details in 11.9 (layer rules, choke/trap, dryer) stay as they are. Wherever the same thing would be said twice, I'll shorten it to one line so the page stays tidy.

## Technical details
- Make an asset pointer for the upload: `src/assets/book/spot_uv_process.png.asset.json`, then link it to the image keys in BookStudio the same way the other images are.
- Add one `fig` and the `li`/`note` blocks to `src/lib/book/content.ts` after the opening `p` of section 11.9 (around line 1658).
- The picture is a Google image, so you're the one deciding to use it as is. I won't redraw it.
