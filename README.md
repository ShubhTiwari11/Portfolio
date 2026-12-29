# Shubh Tiwari · Portfolio

This site uses static HTML, CSS, and browser JavaScript. Node 22 or later builds the deployable directory. Install with `npm ci`, then run `npm run dev` and visit http://127.0.0.1:4173. Restart after editing. Run `npm test` for the production build and link checks. Vercel serves `dist` according to `vercel.json`.

## Editing the site

- Update the copy, case studies, and dated open-source snapshot in `index.html`. Check contribution states against GitHub before publishing. The three simulations run entirely in the browser.
- Edit the grouped skills and optional project anchors in `skills.mjs`. The build inlines only the icons used on the page and copies Latin font files and licenses locally.
- The WebGL renderer loads on the first desktop pointer or focus interaction inside the visualization. Software rasterizers defer WebGL until the visitor runs the workflow. The default artwork is a transparent render of the same Three.js model. Phones, reduced-motion visitors and browsers without WebGL retain the same six HTML links. The render loop sleeps offscreen and while paused. Geometry is batched by material. Adjust lighting, geometry and paths in `scene.js`.
- The static markup provides native case-study disclosures, a complete skills list, and plain screenshot links without scripting. The client adds category controls, a modal gallery, and animation.
- Project images come from the TaskFlow, StayBook and MeetEase screenshot directories. TransitOps shows its locally built sign-in form. The Reactor avatar comes from the project's GitHub organization. Brand assets belong to their owners.
- The preview image uses the site's own hero. Refresh it and the two fallback renders after changing the scene.

Metrics refer to the linked TaskFlow benchmark and recovery notes, not live site traffic. The reservation and transcript examples illustrate the corresponding repository implementations. Check the Render versions separately before describing deployed features.
