# Gineticus Graphite

The reference colors come from PoeCrafter's `UI/Theme/Palette.axaml` and PoeRedux's `App.axaml`. The two apps share a palette. The resource names differ by one level for the main surface and panels.

![Gineticus Graphite in VS Code with a C# file open](assets/preview.png)

## Workbench

| Role in VS Code | Color | Reference |
| --- | --- | --- |
| Title bar, window frame, inactive tabs, activity bar and status bar | `#121316` | Deep |
| Editor, active tabs, Explorer, bottom panel and terminal | `#18191C` | Stage |
| Widgets, current line and hover on inactive tabs and icons | `#1F2024` | Panel |
| Secondary buttons | `#25272C` | Raised |
| Active editor tab label and outline | `#DDE0E6`, `#2A2C31` | Softened Text, Hairline |
| Active icons in the vertical activity bar | `#DDE0E6` on `#2A2C31` | Softened Text, Hairline |
| Git-ignored files and folders | `#ECEEF2` at 56% opacity | Text |
| Dividers and widget borders | `#2A2C31`, `#3B3E45` | Hairline, LineHover |
| Workbench foreground and secondary text | `#DDE0E6`, `#A0A4AD` | Softened Text, SecondaryText |
| Editor and terminal text, variables, parameters and properties | `#D6D9DF` | Soft gray for reading code |
| Comments and their delimiters | `#959AA4` | Muted gray |
| Focus and cursor | `#A9C7FF` on dark surfaces | Accent |
| Keywords, links and calls | `#89AADD`, `#9BB7E3`, `#B2C6E4` | Softened accent blues |
| Primary button text | `#101828` | AccentInk |
| Explorer hover, inactive selection and focused row | `#25272C`, `#2A2C31`, `#32343A` | Raised, Hairline, intermediate graphite |
| Active menu, Quick Open and suggestion rows | `#3B3E45` | LineHover |
| Current find result | `#101828` on `#DBBD85` | AccentInk, softened Rare |
| Debug status bar | `#2B3448` | AccentDeep |
| Active and inactive editor selections | `#2B3448` at 90% and 60% | AccentDeep |
| Types, strings, numbers, errors | `#DBBD85`, `#90C29E`, `#DDA781`, `#E49590` | Softened Rare, Ok, Bad, Err |

Keep syntax colors slightly darker than the main text. Use the original accent for keyboard focus and the cursor. Reserve bright fills for primary actions and the current search result. Keep the graphite status bar when no folder is open and switch it to AccentDeep while debugging.

## Development

Edit `themes/gineticus-graphite-color-theme.json` directly. Press **F5** in this folder and select the theme in the Extension Development Host. The theme sets colors only. VS Code and language extensions choose the tokens.

Run `npm test` with Node.js 20 or newer to check the palette, selectors and contrast, including composited selections and diffs. Run `npm run package` to build a standalone VSIX. The first build fetches the packaging CLI from npm.

The graphite fish has a gold tail and a dark underside. Keep the transparent original in `assets/graphite-fish-original.png`. The extension uses the 256 × 256 export in `assets/graphite-fish.png`.
