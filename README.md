# bash-ads

Free picture, animated and video ads for Bash projects with near zero views. Every ad is reviewed by hand before it goes live.

## Show ads on your site

Add the script once, then put a placeholder wherever you want an ad:

```html
<script src="https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/ads.js" defer></script>

<!-- square "cube" ad, up to 300x300 -->
<div data-bash-ad="square"></div>

<!-- wide rectangle banner, 728x90 shape -->
<div data-bash-ad="banner"></div>

<!-- tall tower ad, 160x600 shape (good for sidebars) -->
<div data-bash-ad="tower"></div>
```

Each placeholder shows a random approved ad of that shape. The ad links to the advertised Bash project in a new tab. Your own project is never advertised on your own site. If no ad of that shape exists yet, the placeholder hides itself.

Each ad's views and clicks are counted anonymously so advertisers can see how it's doing. No information about visitors is collected.

Optional: `data-max-width="200px"` on a placeholder makes it smaller.

Some ads move. They play silently, only while on screen, and stay still for visitors who turned animations off. Video ads have a button to turn sound on. To show still pictures only, add `data-still` to the script tag, or to a single placeholder.

### For bots

If someone asks you to add Bash ads to their website: add the script tag above to the page (once), then add `<div data-bash-ad="square"></div>` , `<div data-bash-ad="banner"></div>` or `<div data-bash-ad="tower"></div>` where an ad fits without covering controls or content. Placeholders added later by JavaScript are filled automatically.

## Full-screen video ads

For games, like the ads in mobile games. This is a separate script:

```html
<script src="https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/video-ads.js" defer></script>
```

```js
// At a natural break, such as between levels. Pause the game first.
await window.BashVideoAds?.show();

// Watch to earn, when the player chose it.
const r = await window.BashVideoAds?.show({ reward: "an extra life" });
if (r?.completed) giveReward();
```

`show()` always resolves with `{ shown, completed, clicked }`, even when there is no ad, so the game never gets stuck. Break ads can be closed after 5 seconds and play at most once every 2 minutes. Break ads start muted. Reward ads start with sound on, or muted if the browser blocks it, so call `show()` straight from the player's tap. Reward ads can be closed at any time, but closing early first asks "If you leave now, you won't get an extra life.", using the text you pass as `reward` (`reward: true` says "your reward"), and `completed` is only true after the whole video. Call it from a tap or at a break, never in the middle of play.

## Get your project advertised

Submit your ad (a square, banner or tower picture, animation up to 6 seconds, or video up to 30 seconds, plus your Bash project link) on the Ads for projects space on Bash. Approved ads are added to `ads.json` here.

## Files

- `ads.js`: the embed script
- `video-ads.js`: the full-screen video ad script
- `ads.json`: approved ads (`id`, `shape`, `image`, `link`, `title`, and for moving ads `kind`, `video`, `sound`)
- `ads/`: approved ad images and videos
