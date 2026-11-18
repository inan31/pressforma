// English blocks for chapter 3 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "h",
  "x": "3.1 The Film Era vs. Modern CTP (Computer to Plate) Technology"
 },
 {
  "t": "p",
  "x": "In the past, a computer design was first printed as a negative or positive on clear plastic film using an Image Setter. The film was then placed on an aluminium plate. A vacuum held it in place while it was exposed under a UV light box. This used a lot of chemicals and time, and made exact alignment difficult."
 },
 {
  "t": "p",
  "x": "Today, CTP (Computer to Plate) is the only standard for quality printing worldwide."
 },
 {
  "t": "h",
  "x": "Old analog film method"
 },
 {
  "t": "flow",
  "items": [
   "Computer file",
   "Imagesetter (film printing)",
   "UV light box exposure",
   "Chemical wash",
   "Press"
  ]
 },
 {
  "t": "note",
  "title": "Problem",
  "x": "This was where dot loss and 80% of alignment errors happened."
 },
 {
  "t": "h",
  "x": "Modern CTP method"
 },
 {
  "t": "flow",
  "items": [
   "Computer file",
   "Digital RIP processing",
   "Burning the plate directly with a laser beam",
   "Auto processor",
   "Press"
  ]
 },
 {
  "t": "note",
  "title": "Result",
  "x": "Zero dot loss, 100% exact dot-to-dot alignment."
 },
 {
  "t": "h",
  "x": "3 Major Benefits of CTP Technology"
 },
 {
  "t": "li",
  "x": "100% Zero Misregistration: Inside the CTP machine, automatic air-powered pins lock the four colour plates in the same position. The laser head burns dots at exactly the same points on all four plates, with micron-level accuracy. On a four-colour press, there is no chance for one colour to shift against another."
 },
 {
  "t": "li",
  "x": "Zero Dot Loss: When film was printed and then exposed onto a plate, Light Diffraction caused fine dots from 1% to 5% to be lost. In CTP, the laser burns the plate coating directly. So even the finest highlight and shadow dots from 1% to 99% appear exactly on the plate."
 },
 {
  "t": "li",
  "x": "Super-fast production: In the past, preparing 4 plates took 1 to 2 hours. Now, a modern Heidelberg or Kodak CTP machine takes only 5 to 7 minutes to produce a complete 4-colour plate set!"
 },
 {
  "t": "fig",
  "x": "CTP Machine — Making Printing Plates from Digital Files",
  "img": "img52",
  "h": 130
 },
 {
  "t": "h",
  "x": "3.2 CTP Plate Anatomy and Required Marks"
 },
 {
  "t": "p",
  "x": "Sending only the design to the CTP plate room is not enough to prepare a plate. Certain elements must be placed around the plate edges to suit the machine parts and help the press operator:"
 },
 {
  "t": "fig",
  "x": "CTP Plate Structure and Parts",
  "img": "img21",
  "h": 125
 },
 {
  "t": "li",
  "x": "1. GP Margin: This is the part of the plate that goes into the offset machine cylinder and is held by clamps or screws. It stays blank for the paper grippers. On local and standard machines, no design is usually allowed within at least 0.5 inches (10–12 mm) of the bottom of the plate. Depending on the machine, this blank area may be up to 50 mm."
 },
 {
  "t": "li",
  "x": "2. Registration Cross / Target Mark: Round rings with plus (+) signs are placed at the four corners and in the middle of the plate. During printing, the press operator uses a Linen Tester/Loupe to check that these marks in each colour sit exactly on top of each other. This confirms that the four colours line up correctly."
 },
 {
  "t": "li",
  "x": "3. Color Control Bar: At one end of the plate, there is a row of small ink patches in cyan, magenta, yellow, black, and their mixtures at 10%, 20%, 50%, 100%. These help the press operator check the Ink Density and see which colour has too much or too little ink."
 },
 {
  "t": "li",
  "x": "4. Plate Info Line: Below the plate's gripper area, always write: job name | colour name (such as Cyan) | date | front side or back side. Without this, the press operator cannot tell which colour plate goes in which printing unit."
 },
 {
  "t": "li",
  "x": "5. CTP Registration Punch Holes: After the plate is exposed, the CTP machine's automatic punch cuts two or three special notches or holes along the gripper edge. These holes fit exactly onto the pins in the offset machine cylinder. This makes all four colours line up exactly as soon as the plates are fitted."
 },
 {
  "t": "h",
  "x": "3.3 The Science of RIP, Halftone Dots, Screen Angles, and Moiré"
 },
 {
  "t": "p",
  "x": "When a computer sends a full-colour image or a smooth colour blend to an offset press, the press cannot directly read light or dark colours. It only understands—apply ink or do not apply ink (Yes or No). So how does it create the smooth shades from light pink to dark red on a rose petal?"
 },
 {
  "t": "p",
  "x": "RIP - Raster Image Processor makes this possible. RIP is the main software and processor in the CTP room. It turns vectors and smooth image shades from the computer into millions of tiny Halftone Dots."
 },
 {
  "t": "flow",
  "items": [
   "Original colour image",
   "RIP processor",
   "A network of millions of halftone dots on 4 plates",
   "Colours combine on the press to form the complete image"
  ]
 },
 {
  "t": "h",
  "x": "a. Screen Ruling (LPI - Lines Per Inch)"
 },
 {
  "t": "p",
  "x": "How many rows of dots fit within 1 inch:"
 },
 {
  "t": "table",
  "rows": [
   [
    "Paper / Job",
    "LPI",
    "Reason"
   ],
   [
    "Newsprint and low-cost paper",
    "65 – 85",
    "The dots stay large so they do not spread and join under ink pressure"
   ],
   [
    "Standard offset and art paper",
    "133 – 150",
    "—"
   ],
   [
    "High-quality brochures and commercial CTP",
    "175 – 200",
    "No dots are visible to the eye, and the print looks as smooth as a photo"
   ]
  ]
 },
 {
  "t": "h",
  "x": "b. Screen Angles and the golden rule for avoiding Moiré"
 },
 {
  "t": "p",
  "x": "In an offset press, dot patterns for four colors (C, M, Y, K) are printed on top of each other. If the rows of dots are at the same angle or at similar angles—the colored dots cover each other. This creates ugly, round, net-like patterns that people can see. This unwanted visual effect is called Moiré."
 },
 {
  "t": "p",
  "x": "To remove moiré patterns completely, international printing research has set a different fixed screen angle for each color on the plate:"
 },
 {
  "t": "table",
  "rows": [
   [
    "Color",
    "Standard Angle",
    "Why this angle?"
   ],
   [
    "Black (K)",
    "45° (45 Degree)",
    "Most visible to the eye"
   ],
   [
    "Cyan (C)",
    "15° or 105° (15 / 105 Degree)",
    "30° away from black"
   ],
   [
    "Magenta (M)",
    "75° (75 Degree)",
    "30° away from black"
   ],
   [
    "Yellow (Y)",
    "90° or 0° (90 / 0 Degree)",
    "Least visible to the eye"
   ]
  ]
 },
 {
  "t": "note",
  "title": "Main rule",
  "x": "Always keep a gap of 30 degrees between the screen angles of two strong colors, such as Black, Cyan, and Magenta. Yellow is a very light color, so it is placed 15 degrees away from Magenta (75°), at 90°. The CTP RIP follows this rule automatically."
 },
 {
  "t": "h",
  "x": "3.4 Positive film versus negative film: Why is film still needed in the CTP age?"
 },
 {
  "t": "p",
  "x": "Many people wrongly think that film is no longer needed because CTP plates are now available. But in real print shops, plastic film is still essential for post-press finishing, spot UV, die-cutting, foil, and embossing."
 },
 {
  "t": "fig",
  "x": "How positive and negative films are made — how to identify and use them",
  "img": "img12",
  "h": 125
 },
 {
  "t": "table",
  "rows": [
   [
    "",
    "Positive Film",
    "Negative Film"
   ],
   [
    "Appearance",
    "The main design or text on a clear sheet is 100% solid Opaque Black. The background around it is clear like glass.",
    "The whole film is deep black and blocks light; only the text or design areas are completely clear."
   ],
   [
    "Main uses",
    "Wooden dies, spot UV screens, embossing metal blocks",
    "Hot foil stamping metal blocks"
   ]
  ]
 },
 {
  "t": "h",
  "x": "a. 3 main uses of positive film"
 },
 {
  "t": "li",
  "x": "Die-Cutting Guide: You must give positive film to the die-maker to make dies for cutting packaging boxes, envelopes or stickers. The die-maker glues the film onto a wooden board. Then they use a laser machine to cut exact grooves for the blades."
 },
 {
  "t": "li",
  "x": "Spot UV Screen and Drip-Off: Positive film is needed to expose the silk-screen frame or metal mesh used to add shiny spot UV to a selected logo or picture on a cover. Under light, the chemical below the black areas dissolves, leaving openings in the mesh. The UV glue passes through these openings."
 },
 {
  "t": "li",
  "x": "Embossing Die: Positive film acts as a guide for making carved copper or zinc blocks that raise the surface of paper."
 },
 {
  "t": "h",
  "x": "b. Main use of negative film"
 },
 {
  "t": "li",
  "x": "Hot Foil Block: Magnesium or brass plates are carved by Acid Etching to make blocks for gold or silver foil on book covers or business cards. Negative film is used to expose the acid-resistant chemical coating. Light passes only through the clear text areas and hardens the metal. The areas under the black parts dissolve in acid, leaving the design raised."
 },
 {
  "t": "h",
  "x": "3.4a How many types of film come from one design? (Die mark, positive, negative and spot positive)"
 },
 {
  "t": "p",
  "x": "For packaging, stickers or covers, sending the print file alone does not finish the job. Separate files and films must be made from the same design for different tasks. If customers and new learners understand these parts, they can easily see why film costs extra and why the work takes more time."
 },
 {
  "t": "h",
  "x": "a. Print layout versus die mark"
 },
 {
  "t": "p",
  "x": "The first file is the print layout. It includes the colour design, bleed, CMYK colour bar, gripper and G|P marks. The second file is the Die Mark. It has only black cutting lines on a sheet of the same size, in exactly the same positions. It has no colours, pictures or text."
 },
 {
  "t": "fig",
  "x": "On the left is the print layout for round stickers; on the right is the die mark for the same sheet — the size and position are exactly the same",
  "img": "film_die_mark",
  "h": 120
 },
 {
  "t": "li",
  "x": "Rule 1: The artboard, crop marks and gripper must be in the same positions in both files. Even a small shift will make the die cut beside the picture instead of in the correct place."
 },
 {
  "t": "li",
  "x": "Rule 2: Keep a little bleed (about 0.06 inch) outside the cutting line in the print file, so no white edge shows after cutting."
 },
 {
  "t": "li",
  "x": "Rule 3: Die mark lines must always be in one colour (K 100) and at 100% size."
 },
 {
  "t": "h",
  "x": "b. How is the die mark sent to the die-maker?"
 },
 {
  "t": "p",
  "x": "In many countries, die marks usually reach the die-maker in three ways. Your choice depends on the size of the job, the accuracy needed and the budget."
 },
 {
  "t": "fig",
  "x": "3 ways to send a die mark file to the die-maker",
  "img": "film_die_routes",
  "h": 100
 },
 {
  "t": "table",
  "rows": [
   [
    "Method",
    "What is produced",
    "When it is useful"
   ],
   [
    "CTP / Image Setter",
    "Clear positive film",
    "Large boxes and cartons that need very exact sizes"
   ],
   [
    "Digital colour laser",
    "Print on butter paper (thin translucent paper) or tracing paper",
    "Small stickers, envelopes and hang tags; quick and low-cost"
   ],
   [
    "1:1 print on plain paper",
    "A proof for checking only",
    "Showing the size to the customer; not for the final die"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Remember: The film for the die-maker must be set to Reflect (mirror)—see chapter 10.7 for details."
 },
 {
  "t": "h",
  "x": "c. Positive and negative films for the same product, side by side"
 },
 {
  "t": "p",
  "x": "This example uses six box designs for our imaginary MEADOW tea brand. In the positive, the same logo and selected text are solid black, with clear space around them. In the negative, the same design is clear, with black around it. White areas in the picture mean clear film—not white ink. Changing a positive to a negative only swaps black and clear areas. The design does not turn or become mirrored. This example shows film for a selected finishing design. It does not turn all the colours of the full CMYK design into black."
 },
 {
  "t": "fig",
  "x": "Positive and negative films of the same selected design: the positions are the same on all six boxes; white means clear, and cutting or folding lines are not part of this film",
  "img": "film_polarity_original_v2",
  "h": 145
 },
 {
  "t": "li",
  "x": "Positive film is needed for: screen frames, spot UV, embossing blocks and die guides."
 },
 {
  "t": "li",
  "x": "Negative film is needed for: acid etching foil or brass blocks (ask the block-maker first which type they need)."
 },
 {
  "t": "h",
  "x": "d. Spot positive: only the shiny areas"
 },
 {
  "t": "p",
  "x": "Spot UV does not cover the whole design. It is applied only to the logo, name, or selected images. So the designer selects these parts from the main file, puts them on a separate layer, and makes them 100% black. This is the spot positive."
 },
 {
  "t": "fig",
  "x": "Enlarged example of a custom box: main colour design → logo and text selected in red → black spot positive of only those parts; other text and the barcode are left out",
  "img": "film_spot_detail_original_v2",
  "h": 85
 },
 {
  "t": "h",
  "x": "e. Separate Spot Positive from the Full Print Sheet"
 },
 {
  "t": "p",
  "x": "A premium box job usually needs three files: the print layout, die film, and spot positive. All three must have the same sheet size. The crop marks, registration marks, and gripper must also be in the same positions. This keeps the work aligned on all three machines: the printing press, die-cutting machine, and spot UV machine."
 },
 {
  "t": "fig",
  "x": "Six boxes on the same 13×19 inch sheet: full colour print on the left, selected spot areas only on the right; registration crosses in the same positions, with the CMYK bar only on the print file. This size is a teaching example, not the final die for production.",
  "img": "film_spot_sheet_original_v2",
  "h": 120
 },
 {
  "t": "h",
  "x": "f. Short Checklist Before Sending the Film"
 },
 {
  "t": "li",
  "x": "Keep all files at 100% size. Do not use Fit to Page."
 },
 {
  "t": "li",
  "x": "Use one colour (K 100) in the film file; no grey or light lines."
 },
 {
  "t": "li",
  "x": "Keep crop marks and registration marks in the same positions in all files."
 },
 {
  "t": "li",
  "x": "Check whether Reflect has been applied to the die film."
 },
 {
  "t": "li",
  "x": "Use clear file names: JOB_Print, JOB_Die, JOB_Spot."
 },
 {
  "t": "h",
  "x": "3.5 3 Critical Pre-press Warnings for the CTP Room"
 },
 {
  "t": "li",
  "x": "1. Low-resolution Image Trap (Below 300 DPI): A 72 DPI image downloaded from the internet may look clear and sharp on a computer screen. But after CTP processing, the print may show square pixels or look broken and blurry. Before sending a file for commercial CTP plates, make sure all images are at least 300 DPI at their actual print size."
 },
 {
  "t": "li",
  "x": "2. Missing Fonts: If Create Outlines (Ctrl+Shift+O) has not been applied to all fonts in the design, and the CTP computer does not have those fonts, the RIP automatically replaces them with Arial or a default font. This can upset the text layout of the whole book or poster."
 },
 {
  "t": "li",
  "x": "3. Thin Strokes: If a design has lines thinner than 0.25 points (Hairline), the laser cannot burn them onto the CTP plate. These lines disappear in the printed result. So it is safer to keep every border at least 0.5 points thick."
 }
];
export default blocks;
