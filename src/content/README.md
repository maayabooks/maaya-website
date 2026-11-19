> Edit the JSON files in the sibling content repository, under `../content/content/` or `../maaya-content/content/`. The website’s `.cache/content/` directory is a generated build snapshot.

# Editing Margin’s content

The JSON files hold most published copy, the main catalogue, and shop details. React handles layout and behavior. The homepage’s supplemental publisher picks live in the website source.

Run `npm run content:prepare` from the website after editing the source JSON to refresh and validate the local snapshot.

Edit hero slides in Studio. `home.json` stores the slide order in `scenes.featured` and the slide content, accent, and uploaded artwork references in `scenes.copy`. The first slide opens the homepage and each hero button jumps to its matching Bestsellers shelf.

Choose which books to prioritise using `collection.featuredBookIds` in `home.json`. The publisher-listed College guides, Exam books, and supplemental Travel and Nature picks are in [home-shelf-picks.json](../home-shelf-picks.json). Their cover files live under `public/home-covers/`. Set the featured journal slug and its teaser copy in the `journal` section of `home.json`.

## File map

| File | What it controls |
| --- | --- |
| `site.json` | Brand name, logo accessibility label, monogram, browser metadata, navigation, footer, shared closing section |
| `home.json` | Hero scene copy, prioritised catalogue books, featured journal |
| `pages.json` | Main page headings, introductory copy, and the not-found page |
| `catalog.json` | Genres, languages, and every edition’s title, author, year, description, note, genre/language references, cover style, and cover footer |
| `reading-lists.json` | Reading-list titles, slugs, introductions, colors, and ordered book IDs |
| `journal.json` | Article slugs, titles, categories, reading times, introductions, paragraphs, optional images, and author details |
| `about.json` | Story paragraphs, values, and FAQ items |
| `shop.json` | Shared homepage/About contact details, social links, address, map, opening hours, courier information, and additional About story chapters |
| `ui.json` | Buttons, search prompts, accessibility labels, wishlist labels, empty states, sorting labels, notifications, and shared book/article labels |
| `offers.json` | Legacy offer records retained for compatibility |
| `inquiry.json` | Availability message template, email subject, and availability panel copy |

Each JSON file points to its schema in `schemas/`. Editors with JSON Schema support can highlight mistakes as you type. Schemas describe structure; edit the content files, not the schemas, for normal content changes.

## Shop details on the homepage and About page

Edit `shop.json` to update demo or live details on the homepage, About page, and footer. The homepage uses a static address card and an Open in Maps button. Set `visit.coordinates` to a comma-separated latitude and longitude, or set `visit.directionsUrl` to use a specific Maps link. The About page also accepts a configured `visit.mapEmbedUrl`. The phone, WhatsApp number, email, social links, address, and hours all come from this file. Book enquiries use the number in `contact.whatsapp`, with the country code and digits only.

The shop configuration contains an example address and business hours, a +91 placeholder phone and WhatsApp number, example.com contact links, and coordinates for central Chennai. Replace those values when the shop details are ready.

- `contact.phone`: public number in international format, e.g. `+91 12345 67890`. Creates a phone link.
- `contact.email`: public inbox. Creates an email link.
- `contact.whatsapp`: international number, digits only. Creates a WhatsApp chat link.
- `contact.socials`: add entries like `{ "label": "Instagram", "url": "https://www.instagram.com/YOUR_HANDLE/" }`. Empty arrays show `socialPending`.
- `visit.address`: one string per address line.
- `visit.hours`: one string per opening-hours line.
- `visit.coordinates`: comma-separated latitude and longitude for Open in Maps.
- `visit.directionsUrl`: full HTTPS Google Maps share link or other directions URL.
- `visit.mapEmbedUrl`: optional Google Maps embed URL for About. In Google Maps, choose Share → Embed a map and copy the `src` URL, starting `https://www.google.com/maps/embed?`.
- `courier`: edit `badge`, `title`, `summary`, and `details` to match your actual service and coverage. The detailed paragraph appears only on About.
- `chapters`: add or edit `{ "label", "title", "text" }` entries for the shop’s origins, team, and present-day story. These appear only on About; `text` supports `{brand}`.

Empty phone, email, or WhatsApp fields hide the corresponding contact links. Run `npm run validate:content` after editing, then rebuild and redeploy.

## Change the WhatsApp recipient

Set `contact.whatsapp` in `shop.json` to the bookshop’s WhatsApp number with the country code and digits only. The current value is a placeholder.

**Enquire** opens WhatsApp with the selected bestseller’s title and author prefilled. The reader reviews the draft and sends it from WhatsApp.

An empty number disables the request action. Malformed numbers fail content validation. A syntactically valid number must also belong to an active WhatsApp account; the website cannot verify that registration.

## Email alongside WhatsApp

Catalogue titles and categories can offer email alongside WhatsApp. The email link opens a draft in the visitor’s configured email app.

Set the recipient in `shop.json` under `contact.email`. The subject lives in `inquiry.json`.

```json
"email": {
  "subject": "Book availability request — {brand}"
}
```

The subject supports `{brand}` and `{count}`. The message template and button copy remain in `inquiry.json`.

## Shared message templates

`body.greeting`, `body.introduction`, and each `body.closing` entry support:

- `{brand}` — `site.json` → `brand.name`
- `{count}` — number of books in the request

`body.bookLine` also supports `{number}`, `{title}`, `{author}`, and `{languages}`. It must include `{title}`, `{author}`, and `{languages}` so the store knows which language edition is requested. Each book gets its own numbered line. Sections are separated by blank lines, and special characters are URL-encoded automatically.

The availability panel’s `ui.description` supports `{count}`. Existing templates in `ui.json` use their named placeholders, such as `{title}`, `{author}`, `{brand}`, and `{count}`. Preserve those names when editing the surrounding words. The about-page story paragraphs and FAQ answers support `{brand}`.

## Legacy offers

The content bundle retains `offers.json` for compatibility with older bundles.

## Add or edit a book

1. Add an object to `catalog.json` → `books`, following an existing entry.
2. Give it a unique positive integer `id`. Keep existing IDs stable: saved books and editorial references depend on them.
3. Set `genreId` to an existing `genres[].id`. Add a genre record first if necessary. You can rename a genre’s display `label` without changing its ID.
4. Set `languageIds` to one or more IDs from `languages`, for example `["en"]` or `["en", "ta"]` for a bilingual edition.
5. Choose a cover `style`: `creative`, `coffee`, `disquiet`, `sweetgrass`, `architecture`, or `small`. These select existing CSS designs; the title, author, and footer come from the book’s JSON.
6. Use a four-digit string for `year`, for example `"2026"`.
7. Optionally add the new ID to a reading list or feature it on the homepage.

Catalog order is the default curated order. New books automatically appear in search and the collection and get an individual `/book/{id}` page. Additional cover designs require CSS development; selecting an existing design only requires JSON.

To set a price, add an entry under `bookPrices` in `catalog.json` keyed by book ID. Set `amountPaise` to the regular price in paise and optionally set `offerPaise` to a lower amount.

When removing a book, update any homepage, article, or reading-list references to it. Validation catches broken references. Previously saved IDs that are no longer in the catalog are excluded from the visible shelf and WhatsApp request.

## Configure book languages and editions

The `languages` array in `catalog.json` defines the available language options. Each entry has a stable language tag, a display name, its native name, and a writing direction:

```json
{
  "id": "ta",
  "label": "Tamil",
  "nativeLabel": "தமிழ்",
  "direction": "ltr"
}
```

Assign a language to a book record using:

```json
"languageIds": ["ta"]
```

- Use canonical language tags such as `en`, `ta`, `ml`, `hi`, `ar`, or `pt-BR`. IDs must be unique. New languages only require JSON changes.
- `label` is shown on cards, book previews, book pages, the bookshelf, and in WhatsApp requests. The filter also shows `nativeLabel`; both names and the language tag are searchable.
- Use `direction: "rtl"` for right-to-left languages such as Arabic. The title and cover title use the first language’s tag and writing direction; the surrounding interface stays in its configured language.
- **Separate editions need separate book records and unique book IDs.** For example, an English edition and a Tamil edition of the same work should each have their own ID and `languageIds`. This lets readers save and request both independently.
- Multiple language IDs describe **one bilingual or multilingual edition**, such as `["en", "ta"]`. They do not mean that readers are choosing between two separate editions.
- Enter native-script titles, authors, and other copy directly in UTF-8 JSON. JSON, search, display, and WhatsApp encoding preserve these characters.
- Language describes the edition being requested, not the original language in which a work was written. The existing sample titles are configured as English editions.
- English, Tamil, Malayalam, Hindi, and Arabic are starter definitions. They do not indicate stock availability. Languages with no matching books show the standard empty state.
- Collection language filters combine with genre and search; resetting filters clears all three. The WhatsApp message always includes all saved editions, along with their configured language names.
- Language-related interface copy lives in `ui.json` under `collection.languageLabel`, `collection.allLanguages`, and `book.facts.language`.

Validation rejects missing or unknown language references, duplicate IDs, invalid language tags, and unsupported writing directions.

## Featured content and editorial pages

- `home.json` → `hero.featuredBookIds` takes exactly three distinct IDs, ordered left, center, right.
- `home.json` → `journal.featuredArticleSlug` must match an article slug. Its promotional heading and description are separately editable in the same `journal` section.
- A reading list can contain any non-empty set of unique book IDs. Counts update automatically. Choose `sage`, `butter`, or `clay` for its color.
- An article needs a unique lowercase hyphenated `slug` and at least one paragraph. Images are optional. The optional `author` object can provide a name, subtext, an HTTP or HTTPS link, and a photo uploaded through Studio.
- Add articles in `journal.json`. Their cards and detail pages are generated automatically. Reading-list records live in `reading-lists.json`.
- Changing a slug changes its URL. Update any matching homepage reference too.
- Navigation items can point to the supported page routes listed in `site.schema.json`. Reorder or rename these items in `site.json`.

## Wishlist

Edit the wishlist page heading in `pages.json` → `bookshelf`, and its count, empty-state, and remove labels in `ui.json` → `shelf`. Saved book IDs persist on this device. Previously saved books remain on the wishlist; legacy reading data is no longer used.

Collection sort-option `value` fields identify behavior; edit their labels without changing these identifiers.

## Formatting

Use plain text, not HTML or JSX. Rich text is not interpreted. Arrays named `lines`, `description`, or `title` in specific page sections represent authored line breaks; `paragraphs` represent separate paragraphs. Keep valid JSON syntax: double quotes, no comments, and no trailing commas.

## Validate and publish

From the project root:

```sh
npm run validate:content
npm run build
```

Validation checks required fields, field types, duplicate IDs/slugs, supported styles, message placeholders, and references between books, lists, articles, and the homepage. It runs automatically before `npm run dev` and `npm run build`.

Content is imported at build time. The dev server updates when JSON changes. For a deployed site, rebuild and redeploy the Next.js application after editing JSON. Page metadata comes from the JSON content; set SITE_URL in the server environment before building to generate canonical URLs and enable the sitemap.

## Maaya Stationery sister site

`/stationery` has its own header, footer, navigation, colours and motion within the same application. All shop copy, category cards, shopping-list sections, navigation labels, metadata and bookstore entry-card copy live in `stationery.json`. The file is validated and included in content export, pull and publishing.

Edit the existing array entries in `stationery.json` to update the designed sections. Use `\n` for line breaks in headings that support them.

The shop-details card uses `shop.address`, `shop.hours`, `shop.phone`, `shop.email`, `shop.whatsapp`, `shop.directionsUrl` and `shop.mapEmbedUrl`. These start empty and display editable pending messages, independently of the bookstore details. Address and hours support newline-separated text. Use a Google Maps embed URL for `shop.mapEmbedUrl`. The page respects reduced-motion preferences.

The eight illustrated product cards are edited in `stationery.json` → `showcase`. They display in two rows of four on desktop and two columns on smaller screens. The illustrations show generic examples; the section does not publish invented prices or stock guarantees. The value explanation and supply-chain comparison share a desktop row. Individual headings, hero components, cards and shop details fade and rise on viewport entry using the same reveal animation as the bookstore. The ribbon loop and scroll animations respect reduced-motion preferences.
