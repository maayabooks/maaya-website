> Content source: the sibling **content** repository, under `../content/content/` from the website. All JSON file names below refer to that folder. This website directory contains only code, schemas and this reference. The editor saves to the sibling repo; `.cache/content/` is a generated build snapshot.

# Editing Margin’s content

The JSON files hold most published copy, the main catalogue, and shop details. React handles layout and behavior. The homepage’s supplemental publisher picks live in the website source.

Start `npm run edit:text` for general site copy, or `npm run edit:content` for the curation workspaces below. Text mode cannot modify catalog, journal, reading-list or offer JSON, nor homepage selection references or journal teaser copy. These restrictions are also enforced by the local save API. Both modes use this same content folder; stop the editor before switching commands.

In the editor’s **Homepage** workspace, choose a scene to edit its headline and description. The hero and Bestsellers share the category order in [home-categories.ts](../home-categories.ts). Fiction opens the homepage and each hero button jumps to its matching shelf. The desktop and mobile draft previews show the scene you select in the editor.

The workspace selects the books prioritised on the shelves under `home.collection.featuredBookIds` and the featured journal under `home.journal.featuredArticleSlug`. The publisher-listed College guides, Exam books, and supplemental Travel and Nature picks are in [home-shelf-picks.ts](../home-shelf-picks.ts). Their cover files live under `public/home-covers/`. Choosing a different journal copies its title and intro into the homepage feature.

## File map

| File | What it controls |
| --- | --- |
| `site.json` | Brand name, logo accessibility label, monogram, browser metadata, navigation, footer, shared closing section |
| `home.json` | Hero scene copy, prioritised catalogue books, featured journal |
| `pages.json` | Main page headings, introductory copy, and the not-found page |
| `catalog.json` | Genres, languages, and every edition’s title, author, year, description, note, genre/language references, cover style, and cover footer |
| `reading-lists.json` | Reading-list titles, slugs, introductions, colors, and ordered book IDs |
| `journal.json` | Article slugs, titles, categories, reading times, introductions, paragraphs, artwork choice, and companion book IDs |
| `about.json` | Story paragraphs, values, and FAQ items |
| `shop.json` | Shared homepage/About contact details, social links, address, map, opening hours, courier information, and additional About story chapters |
| `ui.json` | Buttons, search prompts, accessibility labels, wishlist labels, empty states, sorting labels, notifications, and shared book/article labels |
| `offers.json` | Legacy offer records retained for compatibility |
| `inquiry.json` | Availability message template, email subject, and availability panel copy |

Each JSON file points to its schema in `schemas/`. Editors with JSON Schema support can highlight mistakes as you type. Schemas describe structure; edit the content files, not the schemas, for normal content changes.

## Shop details on the homepage and About page

Edit `shop.json` to update demo or live details on the homepage, About page, and footer. The homepage uses a static address card and an Open in Maps button. Set `visit.coordinates` to a comma-separated latitude and longitude, or set `visit.directionsUrl` to use a specific Maps link. The About page also accepts a configured `visit.mapEmbedUrl`. The phone, WhatsApp number, email, social links, address, and hours all come from this file. Book enquiries use the number in `contact.whatsapp`, with the country code and digits only.

The demo contains an example address and business hours, a +91 dummy phone and WhatsApp number, example.com contact links, and coordinates for central Chennai. Replace the values and clear `demoNotice` once the live details are ready. The newsletter signup is a front-end preview and does not collect email addresses.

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

The public homepage does not render offers or coupon codes. The content bundle retains `offers.json` for compatibility with older bundles and editor clients.

## Add or edit a book

1. Add an object to `catalog.json` → `books`, following an existing entry.
2. Give it a unique positive integer `id`. Keep existing IDs stable: saved books and editorial references depend on them.
3. Set `genreId` to an existing `genres[].id`. Add a genre record first if necessary. You can rename a genre’s display `label` without changing its ID.
4. Set `languageIds` to one or more IDs from `languages`, for example `["en"]` or `["en", "ta"]` for a bilingual edition.
5. Choose a cover `style`: `creative`, `coffee`, `disquiet`, `sweetgrass`, `architecture`, or `small`. These select existing CSS designs; the title, author, and footer come from the book’s JSON.
6. Use a four-digit string for `year`, for example `"2026"`.
7. Optionally add the new ID to a reading list or feature it on the homepage.

Catalog order is the default curated order. New books automatically appear in search and the collection and get an individual `/book/{id}` page. Additional cover designs require CSS development; selecting an existing design only requires JSON.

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
- An article needs a unique lowercase hyphenated `slug`, at least one paragraph, and a valid companion `book` ID. Choose `book`, `bookmark`, or `feather` for `artStyle`.
- Add more reading lists or articles using **New reading list** / **New journal** in the local editor, or by adding JSON entries. Their cards and detail pages are generated automatically. **Create & preview** saves locally; **Publish & exit** publishes the content updates.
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

Run `npm run edit` or `npm run edit:text`, choose **Maaya Stationery** in **Site preview**, then double-click text or use Fields (search `stationery`). Save uses the existing validation, revision checks and backups. Use Content Studio for the homepage, journals and reading lists. Arrays have fixed slots for the designed sections. Edit their existing entries. `\n` in selected headings creates a line break.

The shop-details card uses `shop.address`, `shop.hours`, `shop.phone`, `shop.email`, `shop.whatsapp`, `shop.directionsUrl` and `shop.mapEmbedUrl`. These start empty and display editable pending messages, independently of the bookstore demo details. Address and hours support newline-separated text. Add these values through Fields in the text editor; mapEmbedUrl accepts only a Google Maps embed URL, not iframe HTML. The page respects reduced-motion preferences.

The eight illustrated product cards are edited in `stationery.json` → `showcase`. They display in two rows of four on desktop and two columns on smaller screens. The illustrations show generic examples; the section does not publish invented prices or stock guarantees. The value explanation and supply-chain comparison share a desktop row. Individual headings, hero components, cards and shop details fade and rise on viewport entry using the same reveal animation as the bookstore. The ribbon loop and scroll animations respect reduced-motion preferences.
