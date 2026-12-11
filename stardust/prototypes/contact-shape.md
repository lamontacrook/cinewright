# contact: shape brief

Slug `contact`, archetype `contact`. Prototype: `contact-proposed.html`. Shell, tokens, header and footer copied from `index-cinematic.html`.

## Sections
| data-section | optional | content |
|---|---|---|
| header, footer | no | shell, verbatim. Nav item "Inquiries" carries `aria-current="page"`. |
| page-head | no | `<h1>` "Contact" (page title; the live page has no heading), photo background from the capture (seth-doyle-81614.jpg). |
| summary | no | Captured intro sentence, directly after the h1. |
| inquiry-and-proof > inquiry-form | no | Native form, theme-rendered (no plugin, no reCAPTCHA): name, email, optional Workshop select, message, hidden honeypot, Send. Default state, error state and sent state. |
| entry-content > testimonials | yes | Four captured testimonials as core quote blocks (Patrick Barry, Sjoujke Budde, David Jester, Erika Hemond). |
| entry-content > signoff | yes | Captured testimonial widget: "Tom Donohue / Cinewright" with the logo image. |
| form-states | prototype only | Static error and sent examples (`data-state="error"`, `data-state="sent"`); the main form is `data-state="default"`. Not ported to the template. |
| closing-cta | no | "Text Me" (`sms:`). The "Contact" link is omitted because the page is the contact page. |

## Form behaviour
- Every control has a `<label for>` and an `autocomplete` value. Honeypot field `website` is off-screen (`.hp`, `aria-hidden`, `tabindex=-1`).
- Errors: `aria-invalid="true"` plus `aria-describedby` pointing at a `.field-error` paragraph; an error summary has `role="alert"`.
- Success: confirmation inside `role="status" aria-live="polite"` (`.form-status`).
- Server-side handling (nonce, honeypot check, mail) belongs to the theme task.

## Left unsourced
Workshop select options are the five workshop names captured on the home page. Error and confirmation wording is interface copy, not captured.
