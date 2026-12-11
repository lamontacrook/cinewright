# newsletter: shape brief

Slug `newsletter`, archetype `newsletter`. Prototype: `newsletter-proposed.html`.

The live page prints the literal text `[newsletter]`: no plugin, no heading, no form. The prototype does not invent a service.

## Sections
| data-section | optional | content |
|---|---|---|
| header, footer | no | shell, verbatim |
| page-head | no | `<h1>` "Newsletter" (page title), home hero photograph (captured) as background |
| summary | yes | dashed placeholder: intro sentence, owner to write |
| signup | no | `<div class="plugin-form" data-placeholder>` labelled "Newsletter sign-up form (owner to choose a provider)". Whatever provider markup lands here inherits the `.plugin-form` control styles. |
| closing-cta | no | "Text Me" (`sms:++12022463321`) and "Contact" (`/contact/`) |

## Left unsourced
Intro copy and the sign-up provider. The literal `[newsletter]` text is not reproduced.
