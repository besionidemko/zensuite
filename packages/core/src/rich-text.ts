/**
 * Cleans text written in the editor before it is stored, so it can never run code
 * in a colleague's browser, and reads the plain words and mentioned people from it.
 */
import sanitizeHtml from 'sanitize-html';
import * as z from 'zod';

const BLOCK_ENDS = /<\/(p|h[1-6]|li|blockquote|pre)>|<br\s*\/?>|<hr\s*\/?>/g;
const personIdSchema = z.uuid();

const allowedMarkup: sanitizeHtml.IOptions = {
  allowedTags: [
    ...['p', 'br', 'strong', 'em', 's', 'u', 'code', 'pre', 'blockquote', 'hr'],
    ...['h1', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'span'],
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    ol: ['start'],
    span: ['data-type', 'data-id', 'data-label'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer nofollow' }),
  },
};

function toPlainText(html: string) {
  return sanitizeHtml(html.replaceAll(BLOCK_ENDS, '$& '), {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

export type RichText = { html: string; text: string; mentionedIds: string[] };

export function readRichText(untrusted: string): RichText {
  const mentionedIds = new Set<string>();
  const html = sanitizeHtml(untrusted, {
    ...allowedMarkup,
    onOpenTag: (name, attributes) => {
      const personId = personIdSchema.safeParse(attributes['data-id']);
      if (name === 'span' && attributes['data-type'] === 'mention' && personId.success) {
        mentionedIds.add(personId.data);
      }
    },
  });
  const text = toPlainText(html);
  // The editor writes empty paragraphs for "nothing". Store that as nothing.
  return { html: text === '' ? '' : html, text, mentionedIds: [...mentionedIds] };
}
