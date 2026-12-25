/** Checks that the header rule accepts good headers and reports bad ones. */
import { describe, expect, it } from 'vitest';
import { findHeaderProblem, requiresHeader } from '../src/file-header.ts';

describe('findHeaderProblem', () => {
  it.each([
    ['a.ts', '/** Parses durations. */\nexport {};'],
    ['a.ts', '// Parses durations.\nexport {};'],
    ['a.ts', '/**\r\n * Line one\r\n * line two.\r\n */\r\nexport {};'],
    ['a.css', '/* Color tokens. */\n:root {}'],
    ['a.sql', '-- Creates users.\nCREATE TABLE users ();'],
    ['a.sh', '#!/bin/sh\n# Restores a backup.\nset -e'],
    ['a.yaml', '# Local services.\nservices: {}'],
    ['Dockerfile', '# syntax=docker/dockerfile:1\n# Builds the API image.\nFROM node'],
    ['index.html', '<!doctype html>\n<!-- Web app entry page. -->\n<html></html>'],
  ])('accepts a purpose header in %s', (path, content) => {
    expect(findHeaderProblem(path, content)).toBeUndefined();
  });

  it.each([
    ['a.ts', 'export {};'],
    ['a.ts', ''],
    ['a.ts', 'export {};\n/** Too late. */'],
    ['a.sql', 'CREATE TABLE users ();'],
    ['a.sh', '#!/bin/sh\nset -e'],
    ['Dockerfile.web', '# syntax=docker/dockerfile:1\nFROM node'],
  ])('reports a missing header in %s', (path, content) => {
    expect(findHeaderProblem(path, content)).toBe('missing header comment');
  });

  it('rejects a tool directive or an empty comment as a header', () => {
    const expected = 'header comment does not describe the file';
    expect(findHeaderProblem('a.ts', '/* eslint-disable no-console */\n')).toBe(expected);
    expect(findHeaderProblem('a.ts', '/** */\n')).toBe(expected);
  });

  it('rejects a header longer than three lines', () => {
    const content = '/**\n * one\n * two\n * three\n * four\n */';
    expect(findHeaderProblem('a.ts', content)).toContain('4 lines');
  });
});

describe('requiresHeader', () => {
  it('skips formats without comments and generated files', () => {
    expect(requiresHeader('package.json')).toBe(false);
    expect(requiresHeader('pnpm-lock.yaml')).toBe(false);
    expect(requiresHeader('src/routeTree.gen.ts')).toBe(false);
    expect(requiresHeader('src/main.ts')).toBe(true);
  });
});
