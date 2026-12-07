# DiaRon Healthcare

Static website for DiaRon Healthcare in Imphal. The repository root is the site and requires no build step. The existing deployments publish changes from `main`. The public website is [www.diaronhealthcare.com](https://www.diaronhealthcare.com/), served by Cloudflare Pages.

## Update the top announcements

1. In GitHub, open `announcements.json` and choose **Edit this file**.
2. Edit an existing announcement or add another entry to the list. Entries appear in the order listed. Each announcement has a `title` and can have one or more `links`, each with a `label` and an `href`.
3. Optionally add `"expiresAt": "2027-01-01T00:00:00+05:30"` to hide it at midnight on 1 January 2027 in Imphal. Use a full date, time and timezone. Omit `expiresAt` to keep a notice visible until edited or removed. Use `[]` to clear the announcements area.
4. Commit the change to `main` through the usual GitHub workflow. Once Cloudflare Pages finishes deploying, check the announcement text and tap each link on the live site.

Example file for a timed announcement:

```json
[
  {
    "title": "Your announcement title",
    "links": [{ "label": "Learn more", "href": "#contact" }],
    "expiresAt": "2027-01-01T00:00:00+05:30"
  }
]
```

Use a section anchor like `#home-care`, a full URL, or a `tel:` link. The current home-care number and clinic appointment number match the existing public website and are labeled separately by purpose. If either changes, update its links and displayed number in `index.html`, and any corresponding link in `announcements.json`. Verify the current home-care poster before changing home-care booking details.

To preview changes locally, run `python3 -m http.server 8000` from this directory and open `http://localhost:8000/`.
