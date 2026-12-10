# registration: shape brief

Slug `registration-doc-school`, archetype `registration`. Prototype: `registration-doc-school-proposed.html`.

The Forminator form (module 1990: select, name, email, phone, address, PayPal and card, notes, calculated total) stays a plugin and renders its own markup. The theme owns the frame and the control styling.

## Sections
| data-section | optional | content |
|---|---|---|
| header, footer | no | shell, verbatim |
| page-head | no | `<h1>` "Register for 4 Week Documentary Film School" (captured), background carousel-4-week_.jpg |
| summary | no | Captured intro text |
| facts | no | `<dl class="facts">`: Price "$3,555 + tax" (captured); Dates and Place are dashed placeholders |
| registration-form | no | `<div class="plugin-form" data-placeholder>` labelled "Forminator registration and payment form", inside `.entry-content` |
| closing-cta | no | "Text Me" and "Contact" |

## Styling contract for `.plugin-form`
Styles labels, legends, text/email/tel inputs, select, textarea, fieldsets, radios and checkboxes (44px label rows), buttons (`button`, `input[type=submit]`, `.forminator-button`), error text (`.forminator-error-message`, `.error`, `[role=alert]`, `[aria-invalid]`) and totals (`output`, `.forminator-calculation`), all with brand tokens. The `data-prototype-only` block inside the region is a style sample with generic labels; do not port it.

## Left unsourced
Dates and place for the workshop. Sample control labels are generic.
