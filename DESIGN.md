# Design System Specification: Civic Editorial

## 1. Overview & Creative North Star
**The Creative North Star: "The Digital Assembly"**

This design system rejects the "government portal" aesthetic of rigid grids and heavy borders. Instead, it adopts a **High-End Editorial** approach to Civic Tech. We treat public discourse and data not as a database, but as a prestigious publication. The goal is to foster "Atmospheric Trust"—a feeling of reliability created through expansive white space, sophisticated tonal layering, and a commanding typographic scale. 

By using intentional asymmetry and "nested" depth, we move away from the generic Bootstrap-look and toward a custom, premium experience that feels both authoritative and human.

---

## 2. Colors & Surface Philosophy
The palette is rooted in a deep, professional teal (`primary`) balanced by a vibrant, energetic sunset orange (`secondary`).

### The "No-Line" Rule
**Borders are a design failure.** In this system, 1px solid lines for sectioning are strictly prohibited. Boundaries must be defined through background shifts. For example:
*   A `surface-container-low` section sitting on a `surface` background.
*   A `surface-container-highest` card resting on a `surface-container` page.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers, like stacked sheets of fine, heavy-stock paper.
*   **Base Layer:** `surface` (#f8f9fa) – The canvas.
*   **Structural Layer:** `surface-container-low` (#f3f4f5) – Defines large content areas.
*   **Interactive Layer:** `surface-container-lowest` (#ffffff) – Used for primary cards to create a "lifted" feel.
*   **Emphasis Layer:** `surface-container-high` (#e7e8e9) – Used for sidebars or secondary metadata containers.

### The "Glass & Gradient" Rule
To inject "soul" into the professional teal, use subtle linear gradients (135°) transitioning from `primary` (#004d64) to `primary_container` (#006684) for hero headers and main CTAs. For floating navigation or modals, utilize Glassmorphism:
*   **Background:** `surface` at 80% opacity.
*   **Backdrop-blur:** 12px to 20px.
*   **Benefit:** This allows the "Civic Assembly" colors to bleed through, making the UI feel integrated and modern.

---

## 3. Typography
We utilize a dual-typeface system to balance authority with utility.

*   **Display & Headlines (Manrope):** A geometric sans-serif with a modern, architectural feel. 
    *   *Usage:* Use `display-lg` (3.5rem) for high-impact civic data and `headline-md` (1.75rem) for discussion titles. 
    *   *Intent:* Manrope’s open apertures convey transparency and progress.
*   **Body & Labels (Inter):** A workhorse for readability.
    *   *Usage:* `body-lg` (1rem) for long-form legislative text; `label-md` (0.75rem) for metadata.
    *   *Intent:* Inter provides the "Trustworthy" anchor, ensuring accessibility in complex data tables and dense discussions.

---

## 4. Elevation & Depth
Hierarchy is achieved through **Tonal Layering** rather than structural scaffolding.

*   **The Layering Principle:** Instead of a shadow, place a `surface-container-lowest` (#ffffff) element on a `surface-container` (#edeeef) background. The 4% difference in luminance is enough to signify a new layer to the human eye without visual clutter.
*   **Ambient Shadows:** Use only for floating elements (Modals, Popovers). 
    *   *Spec:* `0px 20px 40px rgba(25, 28, 29, 0.06)`. 
    *   *Note:* The shadow is a tinted version of `on-surface`, never pure black.
*   **The Ghost Border:** If a boundary is legally or accessibly required, use `outline-variant` (#bfc8cd) at **15% opacity**. This creates a "suggestion" of a line that disappears into the background.

---

## 5. Components

### Buttons
*   **Primary:** Gradient fill (`primary` to `primary_container`), `on-primary` text, `xl` (0.75rem) roundedness.
*   **Secondary:** `secondary` (#a43d00) fill for high-priority CTAs (e.g., "Vote Now").
*   **Tertiary:** No background, `primary` text. Use for "Cancel" or "Read More" to maintain hierarchy.

### Input Fields
*   **Style:** `surface-container-highest` background, no border. 
*   **Focus State:** A 2px "Ghost Border" of `primary` at 40% opacity. 
*   **Rationale:** Standard outlined boxes feel like "work"; filled, soft-edged inputs feel like an invitation to participate.

### Civic Cards & Discussion Threads
*   **Rule:** Forbid divider lines. 
*   **Separation:** Use 32px of vertical white space (from the Spacing Scale) or a subtle shift from `surface` to `surface-container-low`.
*   **Asymmetry:** In discussion lists, align text to a 12-column grid but allow the "Comment" card to span only 8 columns, creating an editorial, asymmetrical "gutter" for metadata (Date, Author).

### Data Visualization Chips
*   **Filter Chips:** `surface-container-high` background with `on-surface-variant` text.
*   **Action Chips:** `primary-fixed` (#bee9ff) with `on-primary-fixed` text for high-contrast visibility in data-heavy views.

---

## 6. Do’s and Don'ts

### Do:
*   **Embrace the Gutter:** Use generous padding (48px+) between major content blocks to convey a sense of calm and "Officiality."
*   **Tone-on-Tone:** Place `primary-container` buttons on `primary-fixed` backgrounds for a sophisticated, monochromatic look.
*   **Accessible Hierarchy:** Ensure all `on-surface` text meets WCAG AA standards against their respective `surface-container` levels.

### Don't:
*   **No "Box-in-a-Box":** Avoid nesting a white card inside a white section. Always shift the background tone.
*   **No Pure Black:** Never use `#000000` for text; use `on-surface` (#191c1d) to keep the "Editorial" feel soft and readable.
*   **No Industrial Corners:** Avoid `none` or `sm` roundedness. Use `lg` (0.5rem) or `xl` (0.75rem) to maintain a modern, approachable civic persona.