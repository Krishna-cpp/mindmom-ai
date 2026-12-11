# Team UI screenshots

The five reference screenshots are in [team-reference](team-reference/). The new captures are in [app](app/). Desktop captures use a 1440 × 900 viewport. The mobile landing uses 390 × 844.

| Reference | Real app capture |
| --- | --- |
| [Arrival](team-reference/landing-arrival.png) | [Arrival](app/landing-arrival.png) |
| [Landing companion](team-reference/landing-companion.png) | [Landing companion](app/landing-companion.png) |
| [Mobile arrival](team-reference/landing-mobile.png) | [Mobile arrival](app/landing-mobile.png) |
| [Mother home](team-reference/mother-home.png) | [Mother home](app/mother-home.png) |
| [Companion orb](team-reference/mother-companion-orb.png) | [Companion orb](app/mother-companion-orb.png) |

The rest of the desktop captures cover the existing dashboard routes. The team checkout provides no matching reference screenshots for those routes.

## Visual review

1. The first run showed the lake and particle sculpture but caught the mother home during its entrance animation. The desktop dock overflowed its rail because the original horizontal translation was still active. The next revision replaced that translation, tightened the desktop hero, adopted plum glass on the mother surface and moved the primary sign-in actions into the same palette.
2. The next review caught a dark first frame on the desktop landing, skeletons in the clinic and demo captures, and weak contrast on the companion tile. The capture run now waits for the camera and loaded view. The tile uses foreground colors from the theme. The landing companion has its own visible shot with the example reply expanded.

The sample conversation is scripted. Headless Chromium uses SwiftShader for these captures, so they verify appearance and shader compatibility. The review did not measure hardware frame rate.
