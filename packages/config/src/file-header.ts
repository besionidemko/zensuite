/**
 * Decides whether a source file starts with the required comment
 * describing its purpose in one to three lines.
 */
import { basename, extname } from 'node:path';

const MAXIMUM_HEADER_LINES = 3;

type CommentStyle = 'slash' | 'hash' | 'dash' | 'markup';

const STYLE_BY_EXTENSION: Record<string, CommentStyle> = {
  '.ts': 'slash',
  '.tsx': 'slash',
  '.js': 'slash',
  '.cjs': 'slash',
  '.mjs': 'slash',
  '.css': 'slash',
  '.sql': 'dash',
  '.sh': 'hash',
  '.yml': 'hash',
  '.yaml': 'hash',
  '.toml': 'hash',
  '.conf': 'hash',
  '.html': 'markup',
};

const HEADER_PATTERNS: Record<CommentStyle, RegExp> = {
  slash: /^(?:\/\*[\s\S]*?\*\/|(?:\/\/[^\n]*(?:\n|$))+)/,
  hash: /^(?:#[^\n]*(?:\n|$))+/,
  dash: /^(?:--[^\n]*(?:\n|$))+/,
  markup: /^<!--[\s\S]*?-->/,
};

/** Lines a tool requires at the very top; the header may follow them. */
const REQUIRED_FIRST_LINE = /^(?:#![^\n]*|# syntax=[^\n]*|<!doctype[^>]*>)\s*/i;

/** Comments addressed to tools say nothing about the file's purpose. */
const TOOL_DIRECTIVE = /^(?:eslint|prettier-|@ts-|yaml-language-server|statement-breakpoint)/;

const GENERATED_FILES = [/(^|\/)pnpm-lock\.yaml$/, /\.gen\.ts$/];

function commentStyleOf(path: string): CommentStyle | undefined {
  if (/^Dockerfile(\..+)?$/.test(basename(path))) return 'hash';
  return STYLE_BY_EXTENSION[extname(path)];
}

/** True when the file type holds comments and people write it by hand. */
export function requiresHeader(path: string): boolean {
  return (
    commentStyleOf(path) !== undefined && !GENERATED_FILES.some((pattern) => pattern.test(path))
  );
}

/** Returns what is wrong with a file's header, or undefined when it is fine. */
export function findHeaderProblem(path: string, content: string): string | undefined {
  const style = commentStyleOf(path);
  if (!style) return undefined;

  const body = content.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const comment = HEADER_PATTERNS[style].exec(body.replace(REQUIRED_FIRST_LINE, ''))?.[0];
  if (!comment) return 'missing header comment';

  const lines = comment
    .split('\n')
    .map((line) => line.replace(/^\s*(?:\/\*+|\*+\/|\*|\/\/|#|--+>?|<!--)/, ''))
    .map((line) => line.replace(/(?:\*+\/|-->)\s*$/, '').trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0 || lines.every((line) => TOOL_DIRECTIVE.test(line))) {
    return 'header comment does not describe the file';
  }
  if (lines.length > MAXIMUM_HEADER_LINES) {
    return `header comment has ${String(lines.length)} lines, the limit is ${String(MAXIMUM_HEADER_LINES)}`;
  }
  return undefined;
}
