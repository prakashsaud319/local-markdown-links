# Local Markdown Links

A small command-line tool that finds broken local links in Markdown documentation. It runs offline with Node.js and has no third-party dependencies.

## Run it

Requires Node.js 22 or newer.

```sh
git clone https://github.com/prakashsaud319/local-markdown-links.git
cd local-markdown-links
node cli.js /path/to/your/project
```

Omit the directory to check the current directory. Add `--json` for structured output:

```sh
node cli.js . --json
node --test
```

Example diagnostic:

```text
docs/setup.md:8: Target does not exist: ../images/setup.png
3 Markdown files, 7 local links, 1 problems
```

Exit codes: **0** means no broken links, **1** means broken links were found, and **2** means invalid usage or an operational error.

## What it checks

- Inline Markdown links and images pointing to files or directories.
- Paths relative to the document, or paths starting with `/` relative to the scanned directory.
- Percent-encoded paths and angle-bracket paths containing spaces.
- Nested `.md` files, excluding `.git` and `node_modules` directories.

Remote URLs, mail links, and same-page anchors are skipped. Query strings and fragments are removed before checking whether the local target exists. The tool reads files without changing them and does not follow directory symlinks while scanning.

## Limits

This is a lightweight checker, not a full Markdown parser. Reference-style links, HTML links, heading anchor validation, nested link labels, and unescaped parentheses in destinations are not supported. Common fenced blocks and single-backtick inline code are ignored; complex Markdown code syntax may still produce false positives. Filesystem symlinks used as link targets are resolved by the operating system.

## Development

The checks live in [checker.js](checker.js); the command-line interface lives in [cli.js](cli.js). Run the [tests](checker.test.js) with `node --test`. The tests have been run locally on Windows.

Built with AI assistance, with automated tests for the supported behavior. Suggestions and small improvements are welcome.
