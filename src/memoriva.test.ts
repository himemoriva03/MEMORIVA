import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.resolve(process.cwd(), 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function stripNonVisible(markup: string): string {
  return markup
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('HTML is self-contained, under 200 KB, and only loads Google Fonts externally', () => {
  const bytes = Buffer.byteLength(html, 'utf8');
  assert.ok(bytes < 200 * 1024, `Expected HTML < 200 KB, got ${bytes} bytes`);

  const externalHrefOrSrc = Array.from(
    html.matchAll(/(?:src|href)=["'](https?:\/\/[^"']+)["']/gi),
    (m) => m[1]
  );

  for (const url of externalHrefOrSrc) {
    const isAllowed =
      url.startsWith('https://fonts.googleapis.com') ||
      url.startsWith('https://fonts.gstatic.com') ||
      url === 'https://www.instagram.com/memoriva03';
    assert.ok(isAllowed, `Unexpected external resource or link: ${url}`);
  }
});

test('Phone number never appears verbatim in HTML or JSON-LD', () => {
  assert.equal(html.includes('919836385696'), false, 'Full WhatsApp number must not appear verbatim');
  assert.equal(html.includes('9836385696'), false, '10-digit WhatsApp number must not appear verbatim');
  assert.equal(html.includes('98363 85696'), false, 'Formatted WhatsApp number must not appear');
});

test('Exact required brand copy, curly typography, and zero exclamation marks in visible text', () => {
  const visible = stripNonVisible(html);
  assert.equal(visible.includes('!'), false, 'Visible copy must contain no exclamation marks');

  const exactLines = [
    'MEMORIVA · PERSONALISED GIFT BOXES',
    'A gift box made from your memories.',
    'Build my box',
    'We turn feelings into forever memories.',
    '“Beautiful memories, from ₹199.”',
    '“We don’t sell gifts. We sell memories and feelings.”',
    'Ready when you are. We confirm every detail with you on WhatsApp before anything is made.',
    'For birthdays, anniversaries, proposals and date nights.',
    'Each step up adds more photos, more words and more surprises.',
    'You’ll hear from us on WhatsApp to confirm before anything is made.',
    '₹199',
    '₹299',
    '₹499'
  ];

  for (const phrase of exactLines) {
    assert.ok(html.includes(phrase), `Missing exact required phrase: ${phrase}`);
  }

  // Pull quote appears only once in visible page text
  const pullQuoteMatches = visible.match(/We don’t sell gifts\. We sell memories and feelings\./g) || [];
  assert.equal(pullQuoteMatches.length, 1, 'Brand pull quote should appear once in visible prose');

  // Stray footer Replay welcome removed
  assert.equal(visible.includes('Replay welcome'), false, 'Stray Replay welcome footer button should be removed');

  // No straight apostrophe inside visible prose
  assert.equal(
    /[A-Za-z]'[A-Za-z]/.test(visible),
    false,
    'Visible text should use real curly apostrophes (’)'
  );
});

test('All required CSS design tokens are defined for light, dark, and fixed boxes', () => {
  const requiredTokens = [
    '#f6ede4',
    '#fffaf5',
    '#2a1218',
    '#6f5a58',
    '#5a1222',
    '#d9c3b3',
    '#fbefe6',
    '#1c1215',
    '#261a1e',
    '#f3e6dc',
    '#bfa9a3',
    '#e7a9b4',
    '#4a3339',
    '#f7f2eb',
    '#17110f',
    '#1d1a1b',
    '#3b3436',
    '#6a1426',
    '#8c2038',
    'Cormorant Garamond',
    'Jost',
    'prefers-color-scheme: dark',
    'prefers-reduced-motion: no-preference',
    'env(safe-area-inset-bottom'
  ];

  for (const token of requiredTokens) {
    assert.ok(html.includes(token), `Missing required CSS token or media query: ${token}`);
  }
});

test('SEO title (<60 chars), meta description (<155 chars), OG, Twitter, and valid JSON-LD', () => {
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  assert.ok(titleMatch, 'Missing <title>');
  const titleText = titleMatch[1].replace(/&amp;/g, '&').trim();
  assert.ok(titleText.length > 0 && titleText.length < 60, `Title length ${titleText.length} must be < 60`);

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  assert.ok(descMatch, 'Missing meta description');
  assert.ok(
    descMatch[1].length > 50 && descMatch[1].length < 155,
    `Description length ${descMatch[1].length} must be < 155`
  );

  const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(ldMatch, 'Missing JSON-LD script');
  const parsed = JSON.parse(ldMatch[1]);
  assert.ok(Array.isArray(parsed['@graph']), 'JSON-LD should contain @graph');
  const products = parsed['@graph'].filter((item: { '@type': string }) => item['@type'] === 'Product');
  assert.equal(products.length, 3, 'JSON-LD must list exactly 3 products');
  const prices = products.map((p: { offers: { price: string; priceCurrency: string } }) => `${p.offers.priceCurrency}:${p.offers.price}`);
  assert.deepEqual(prices, ['INR:199', 'INR:299', 'INR:499']);
  assert.equal(JSON.stringify(parsed).includes('98363'), false, 'JSON-LD must not include phone number');
});

test('Zero prohibited hype badges or fabricated claims', () => {
  const lower = stripNonVisible(html).toLowerCase();
  const forbidden = ['best seller', 'most loved', 'only 3 left', 'as seen on', '5.0 stars', '1000+ orders'];
  for (const term of forbidden) {
    assert.equal(lower.includes(term), false, `Found forbidden hype/fabricated term: ${term}`);
  }
});

test('Production ready: zero unresolved placeholders, valid local image assets, favicon and theme-color', () => {
  const visible = stripNonVisible(html);
  assert.equal(/\[[^\]]*(?:Add|Customer|ADD_OPEN_GRAPH)[^\]]*\]/i.test(html), false, 'No unresolved placeholder brackets may remain');
  assert.equal(/\[PRICE:/i.test(visible), false, 'Unconfirmed price placeholder must never render in visible prose');
  assert.equal(/Add a photo of the/i.test(visible), false, 'No empty photo slot text may remain');
  assert.ok(html.includes('rel="icon"'), 'Favicon must be defined');
  assert.ok(html.includes('name="theme-color"'), 'Theme color meta must be defined');

  const assetPaths = Array.from(
    html.matchAll(/\/src\/assets\/images\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)/g),
    (m) => m[0]
  );
  assert.ok(assetPaths.length >= 4, 'Expected generated studio box and OG image assets');
  for (const rel of assetPaths) {
    const abs = path.resolve(process.cwd(), rel.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Referenced asset missing on disk: ${rel}`);
  }
});

test('Dedicated personalised box pages exist for Classic, Premium, and Luxury', () => {
  const requiredMarkers = [
    'id="storefront-view"',
    'id="box-page-view"',
    'href="#box/classic"',
    'href="#box/premium"',
    'href="#box/luxury"',
    'data-tier-fields="Classic"',
    'data-tier-fields="Premium"',
    'data-tier-fields="Luxury"',
    'class="bp-preview-card"',
    'id="bp-preview-title"',
    'id="bp-form"',
    'id="bp-summary"',
    'value="Keychain"',
    'value="Bracelet"',
    'openBoxPage('
  ];
  for (const marker of requiredMarkers) {
    assert.ok(html.includes(marker), `Missing dedicated box page marker: ${marker}`);
  }

  const storefrontEnd = html.indexOf('</div><!-- /#storefront-view -->');
  const orderSectionIdx = html.indexOf('<section id="order"');
  assert.ok(storefrontEnd > 0 && orderSectionIdx > storefrontEnd, 'Order page must sit outside #storefront-view');
  assert.ok(html.includes('<h2 id="order-heading">Place your order</h2>'), 'Order page heading must be "Place your order"');
});

test('Christmas Edition event config, compressed assets, placement, accessibility, and copy rules hold', () => {
  assert.ok(html.includes('const EVENTS = [{'), 'EVENTS config array must exist at top of main script');
  assert.ok(html.includes('popupEndsAt: "2026-12-23T00:00:00+05:30"'), 'Exact IST deadline timestamp must exist');
  assert.ok(html.includes('originalPrice: 1999'), 'EVENTS config must define originalPrice: 1999');
  assert.ok(html.includes('offerPrice: 1399'), 'EVENTS config must define offerPrice: 1399');
  assert.ok(html.includes('offerBadge: "Limited-time offer"'), 'EVENTS config must define offerBadge');
  assert.ok(html.includes('whatsappBoxLine: "Christmas Edition (Pre-booking)"'), 'Order builder must format Christmas Edition line');
  assert.equal(html.includes('[PRICE:'), false, 'Price placeholder should be replaced by real event pricing');

  // Verify no hard-coded event prices outside EVENTS config
  const htmlWithoutEvents = html.replace(/const EVENTS = \[\{[\s\S]*?\}\];/, '');
  assert.equal(htmlWithoutEvents.includes('1999'), false, '1999 must only come from EVENTS.originalPrice');
  assert.equal(htmlWithoutEvents.includes('1399'), false, '1399 must only come from EVENTS.offerPrice');

  // Verify section order: hero -> occasions -> christmas -> helper
  const heroIdx = html.indexOf('id="top"');
  const occasionsIdx = html.indexOf('class="occasions-section"');
  const christmasIdx = html.indexOf('id="christmas"');
  const helperIdx = html.indexOf('id="helper"');
  assert.ok(heroIdx > 0 && occasionsIdx > heroIdx && christmasIdx > occasionsIdx && helperIdx > christmasIdx,
    'Christmas section must sit directly after hero/occasion chips and before the box helper');

  // Verify accessible dialog & non-spammy countdown
  assert.ok(html.includes('id="event-popup-dialog"'));
  assert.ok(html.includes('id="event-popup-price"'));
  assert.ok(html.includes('aria-labelledby="event-popup-title"'));
  assert.ok(html.includes('aria-live="off" data-countdown-target="popup"'));
  assert.ok(html.includes('Closes 23 December 12 AM IST'));

  // Verify no third-party chocolate brand names in copy
  const visibleLower = stripNonVisible(html).toLowerCase();
  assert.equal(visibleLower.includes('kitkat'), false, 'Do not use third-party brand names in copy');
  assert.equal(visibleLower.includes('cadbury'), false, 'Do not use third-party brand names in copy');

  // Verify both compressed Christmas images exist and are < 250 KB each
  for (const fileName of ['christmas_box_closed.jpg', 'christmas_box_open.jpg']) {
    const abs = path.resolve(process.cwd(), 'public/assets', fileName);
    assert.ok(fs.existsSync(abs), `Missing compressed event asset: public/assets/${fileName}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size < 250 * 1024, `Expected ${fileName} < 250 KB, got ${stat.size} bytes`);
  }
});

