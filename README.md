# CBC UG Holiday Challenge, redesigned

A redesign prototype for the Claude Builders Club Holiday Challenge at the University of Ghana. Plain HTML, CSS and JavaScript, with no build step and no backend: nothing typed into the forms is sent anywhere.

- `index.html`: home. A hall with six shuttered windows, one per challenge. Today's is open.
- `sign-up.html`, `sign-in.html`: join and sign in.
- `challenges/1.html`: the brief and the entry form.
- `challenges.html`, `rankings.html`, `community.html`: the list, the leaderboard and shared entries. Sample scores and example entries are labelled as such.
- `assets/skyline.svg`: the library tower and palms behind the big CBC in the footer.
- `assets/site.js`: countdown, forms and rankings.

Pages are white, with black type and line work. Claude orange (`#d97757`) is for the CBC sign and whatever is open now. The UG balloon is University of Ghana blue and gold.

Add `?sky=day` or `?sky=night` to any address to preview the daytime or evening look. In the evening the open window glows. Without it, the page follows the time in Ghana.

## Holiday switch

To take the garland and the falling sprinkles down after the holidays, change `--holiday: 1` to `--holiday: 0` at the top of `assets/site.css`. The spacing closes up by itself. Add `?holiday=off` to any address to preview it.

The garland is `assets/garland.svg` (palm fronds, stars, baubles and lights) with `garland-glow.svg` twinkling over it. On the home page, Santa's sleigh and the settling snow use [snow-drift](https://github.com/wojciehm/snow-drift) (MIT), and the falling trees, stars, gifts and bells use [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC). Both are kept in `assets/`.

## Notes

After challenge 1 closes, the countdown stays on 27 December so the page still shows a live day.

The typeface is Afacad Flux, under the SIL Open Font License (`assets/afacad-flux-LICENSE.txt`).
