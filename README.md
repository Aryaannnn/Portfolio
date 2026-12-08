# Aryan Shrivastava – Portfolio

My personal portfolio website: a dark-themed, animated site with about, skills, experience, the products I work on (LocateOS), projects, a Meta Ads case study, education, certificates and a working contact form.

Plain HTML, CSS and JavaScript, plus one Vercel serverless function for the contact form. No build step and no npm dependencies.

## Structure

```
index.html                  home page
projects/
  eduvora.html              case study: EDUVORA
  weather.html              case study: Weather Forecasting App
  resume-maker.html         case study: Resume Maker
  meta-ads.html             case study: Meta Ads – TopTrendX
404.html                    custom "page not found" page
api/contact.js              contact form → email (Vercel function + Resend)
css/style.css               all styles
js/script.js                animations and interactions (shared by every page)
js/certificates.js          the list of certificates shown on the home page
sitemap.xml, robots.txt     SEO
.env.example                environment variables used by api/contact.js
assets/
  favicon.svg                                   "AS" favicon
  og-image.png                                  link preview image (1200×630)
  Aryan_Shrivastava_Resume.pdf                  resume            ← add this
  Aryan_Shrivastava_IBM_Internship_Certificate.pdf
  certificates/ibm.jpg                          certificate image ← add this
  projects/<project>-1.jpg … -4.jpg             screenshots       ← add these
  projects/eduvora-demo.mp4                     demo video        ← optional
```

Missing screenshots and certificate images show a neat placeholder; the EDUVORA video section stays hidden until the file exists.

### Screenshot file names

Put all screenshots in `assets/projects/`. Anything missing shows a placeholder.

| Project | Laptop frame (desktop, 16:10) | Phone frame (mobile, 9:19.5) | Case-study gallery |
| --- | --- | --- | --- |
| EDUVORA | `eduvora-1.jpg` | `eduvora-mobile.jpg` | `eduvora-1.jpg` … `eduvora-4.jpg`, `eduvora-demo.mp4` |
| Weather | `weather-1.jpg` | `weather-mobile.jpg` | `weather-1.jpg` … `weather-4.jpg` |
| Resume Maker | `resume-maker-1.jpg` | `resume-maker-mobile.jpg` | `resume-maker-1.jpg` … `resume-maker-4.jpg` |
| Meta Ads | `meta-ads-1.jpg` (done) | – | `meta-ads-1.jpg` … `meta-ads-5.jpg` (done) |
| Python Automation | `python-automation-1.jpg` | – | – |
| LocateOS (Products section) | `locateos-web.jpg` | `locateos-app.jpg` | – |

Desktop screenshots: 1280×800 works well. Phone screenshots: 390×844 (an iPhone-size screenshot). Keep each under ~300 KB.

### Accent colour

Visitors can switch the accent colour (coral, sky blue, green, purple) with the palette button at the bottom left. The colours are defined at the top of `css/style.css` (`html[data-accent="…"]`).

### Adding a certificate

Open `js/certificates.js` and add an object to the list:

```js
{ title: 'Course name', issuer: 'Who issued it', date: 'Month Year', image: 'assets/certificates/file.jpg', pdf: '' }
```

### Things marked TODO

Search the project for `TODO` to find the places that need your real details: the Results numbers (`__`), the LocateOS "View app" / "View website" links (`LOCATEOS_APP_LINK`, `LOCATEOS_WEB_LINK`), the Python project card, GitHub repo links, live demo links for the Weather and Resume Maker apps, and the feature lists on those two pages.

**Still missing (the site links to these):**

- `assets/Aryan_Shrivastava_Resume.pdf`: every Resume button opens this file, so add it first.
- Project screenshots in `assets/projects/` (see the table above) and `locateos-app.jpg` / `locateos-web.jpg`.
- The EDUVORA live demo (eduvora-counselling.vercel.app) currently shows Vercel's "Payment required / deployment disabled" page: re-enable it in Vercel or remove the Live link.

**Contact form:** it sends through `/api/contact`, which only exists on Vercel. On GitHub Pages the form falls back to opening the visitor's email app with the message filled in.


## Your domain

Link previews need absolute URLs, so the pages, `sitemap.xml` and `robots.txt` use the live GitHub Pages address `https://aryaannnn.github.io/Portfolio`. If you move to your own domain, find and replace that text across the project.

## Contact form setup (Resend)

1. Create a free account at [resend.com](https://resend.com) and open **API Keys → Create API key** (permission: *Sending access*). Copy the key (it starts with `re_`).
2. In Vercel open your project → **Settings → Environment Variables** and add `RESEND_API_KEY` with that key, for Production and Preview.
3. Redeploy (Deployments → ⋯ → Redeploy) so the function picks up the key.

Resend's test sender `onboarding@resend.dev` can only deliver to the email address your Resend account was created with. Either sign up to Resend with `aryan2004bhopal@gmail.com`, or verify your own domain in Resend and add `CONTACT_FROM` (for example `Portfolio <hello@yourdomain.com>`).

Optional variables: `CONTACT_FROM` (sender) and `CONTACT_TO` (recipient, defaults to `aryan2004bhopal@gmail.com`). See `.env.example`.

The form has a hidden honeypot field: bots that fill it get a fake "sent" reply and nothing is emailed.

## Analytics

The pages include the Vercel Web Analytics script. Turn it on in Vercel → your project → **Analytics → Enable**.

## Run locally

Serve the folder (the contact form needs `vercel dev` to work locally):

```
npx serve .
```

or, with the Vercel CLI and a `.env.local` file:

```
npx vercel dev
```

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Leave the framework preset as **Other** with no build command, then click **Deploy**.
4. Add `RESEND_API_KEY` as described above and redeploy.
