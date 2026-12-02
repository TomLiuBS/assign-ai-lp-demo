# Third-party notices

## React Bits — https://reactbits.dev

### Code ported from React Bits

| React Bits component | Where it lives in this project |
|---|---|
| Border Glow | `js/lp.js` (`LP.borderGlow`, `paintGlow`), `css/lp.css` (`.bglow`), `css/glowfx.css` (edge-only variants of its fill) |

That code is a vanilla JS/CSS port of the React Bits component and is used here under the React Bits license below.

```
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Inspired by React Bits (visual reference only; no React Bits source code used)

These effects were written from scratch for this project, using the React Bits / React Bits Pro components only as a visual reference.

| Reference (React Bits, © David Haz) | Original implementation in this project |
|---|---|
| Laser Flow | `js/laser.js` |
| Vapor Type (React Bits Pro) | `js/fvtext.js` (W1 vapor headline) |
| Interference Ribbons (React Bits Pro) | `js/interference-ribbons.js` |
| Ribbon Type (React Bits Pro) | `js/ribbon-type.js` |

## originkit — https://www.originkit.dev

No originkit code is used in this project.

- **Striped Waves:** an earlier version of the W pages used a port of originkit's Striped Waves code. It was replaced by our own Interference Ribbons renderer (`js/interference-ribbons.js`) on 2026-12-02 and is no longer part of the site.
- **Neon Border (V4):** used only as a visual reference. `js/neon.js` is an original implementation.
