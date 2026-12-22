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

## Get your project advertised

Submit your ad (a square, banner or tower picture, animation up to 6 seconds, or video up to 30 seconds, plus your Bash project link) on the Ads for projects space on Bash. Approved ads are added to `ads.json` here.

## Files

- `ads.js`: the embed script
- `ads.json`: approved ads (`id`, `shape`, `image`, `link`, `title`, and for moving ads `kind`, `video`, `sound`)
- `ads/`: approved ad images and videos
