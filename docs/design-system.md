# KCHLK design system

Run `pnpm dev` and open [the gallery](http://127.0.0.1:5173/design-system). The gallery and camera lab load only in development. Theme and language follow the same preferences as the exercise viewer. The workout example, favorites, timer and navigation state reset on reload.

## Foundations

[theme.css](../src/theme.css) defines both themes. The gallery reads color values directly from computed styles. Change a token there and check both themes in the viewer, lab and gallery.

| Role | Use |
| --- | --- |
| Accent | Acid Yellow on primary actions and selected controls. Use `--on-accent` for lettering and `--outline` for the light theme edge. |
| Indicators | Use `--indicator` for narrow markers, `--focus` for keyboard focus and `--error` with explanatory text for invalid fields. |
| Illustration | Keep muscle, fabric, ground and movement colors independent of the brand accent. |
| Display | Use KCHLK Display for short headings, primary actions and large timers. Its lowercase characters map to capitals. |
| Body | Use Arial for instructions, fields, labels and navigation. Keep measurements upright with tabular numerals. |
| Layout | Use 4 columns on phones and 12 above 850 px. Use 16–48 px gutters, a 4 px spacing scale and 44 px minimum touch targets. |

## Component contracts

Import components from [src/ui](../src/ui). The gallery examples live in [src/design-system](../src/design-system). Keep exercise data and persistence outside the UI primitives.

| Component | Contract |
| --- | --- |
| UiButton | Native button with primary, secondary and ghost variants. Defaults to a regular button. Pass `type="submit"` for forms. Both busy and disabled block activation. Supply localized text during loading. |
| UiField | Bind a string with v-model. Choose decimal or numeric input mode. The parent validates the draft and supplies a localized error linked to the input. |
| UiSegments | Bind one value and pass a labeled list of options. Each button exposes its pressed state. An icon option uses its label as the accessible name. |
| UiNavigation | Bind the active item ID. The parent handles destination changes. The selected item exposes aria-current. |
| UiIcon | Decorative SVG from the typed icon set. Give icon-only controls a translated accessible name. |
| BrandLogo | Use the shared monogram and wordmark. The KK outline follows the active theme. |

## Interaction checks

- Test System, Light and Dark at phone and desktop widths. Change the OS theme in System mode and verify the color swatches update.
- Switch languages without resetting the active demo. Follow keyboard focus through the controls. Check reduced motion and 200% zoom.
- Scrub the exercise, switch views and pause. Try decimal weights with a point and a comma. Check blank values and zero reps, complete a set, extend rest, then edit the set.
- Verify that the production bundle excludes the gallery and the development links.

## Athlete and equipment

Use Graphite + Acid for both athletes. The waistband, sports top trim and hair tie share the brand accent. The lower shorts seam stays neutral where the motion arc crosses the leg. Skin and anatomical detail colors stay constant across themes. Hair, clothing, plates and steel use lighter values on dark surfaces.

The renderer groups visible surfaces by their color strings. Pass CSS variable references through the projection unchanged so the same geometry responds to a theme switch. Preserve separate material names for regions that need separate contours or masks.
