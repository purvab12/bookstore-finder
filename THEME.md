# Bookloop theme

Use one set of design tokens and shared styles across the original HTML and React pages. The original directory remains the visual reference.

- **Design tokens** live in the `:root` block in [styles.css](styles.css). Reuse the paper, ink, accent, and border CSS variables. The same stylesheet loads the DM Sans and Space Grotesk fonts and contains the original wordmark, buttons, tags, and map pin styles.
- **React controls** live in [bookloop-action.tsx](app/components/bookloop-action.tsx). Use `BookloopButton` for actions and `BookloopLink` for navigation. Both use the original `.primary-link` class by default and `.header-link` with `variant="secondary"`. Pass `arrow` for the decorative ↗. Static HTML can use the same classes directly.
- **Page-specific rules** live in [bookloop.css](app/bookloop.css). Keep rules here scoped to the admin or profile layout. Use the shared palette rather than introducing a second set of color values.

For example, use `<BookloopButton type="submit" arrow>Publish</BookloopButton>` for an admin action, or `<BookloopLink href="/bookstores" variant="secondary">Browse bookshops</BookloopLink>` for navigation.
