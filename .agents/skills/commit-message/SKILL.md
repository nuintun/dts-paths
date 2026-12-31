---
name: commit-message
description: Use when preparing, creating, editing, amending, or reviewing Git commit messages; apply broadly applicable conventions.
---

# Commit Message

Use this Skill when writing, editing, or reviewing Git commit messages. Apply repository-specific contribution rules when they exist; otherwise use the conventions below. Do not create, amend, or rewrite commits unless explicitly requested.

## Format

Use the Conventional Commits format:

```text
<type>(<scope>)[!]: <subject>
```

- `type` is required and lowercase.
- `scope` is optional and identifies the affected area.
- `!` optionally marks a breaking change and appears before the colon.
- `subject` is required.

Examples:

```text
feat: add export support
fix(parser): handle empty input
refactor!: replace the configuration API
```

## Types

Choose the type that best describes the primary purpose of the change:

| Type       | Use                                                            |
| ---------- | -------------------------------------------------------------- |
| `feat`     | Add functionality.                                             |
| `fix`      | Correct a defect.                                              |
| `perf`     | Improve performance.                                           |
| `refactor` | Restructure implementation without changing external behavior. |
| `docs`     | Change documentation.                                          |
| `test`     | Add or change tests without changing production behavior.      |
| `style`    | Make formatting-only or non-functional style changes.          |
| `build`    | Change build systems, tooling, or dependencies.                |
| `ci`       | Change continuous integration or delivery configuration.       |
| `chore`    | Perform maintenance not covered by another type.               |
| `revert`   | Revert an earlier commit.                                      |

Do not create a new type when an existing type describes the change. If a repository defines an established type set, follow it.

## Scope

- Omit the scope when it adds no useful information.
- When useful, use a concise name for the affected component, area, or subsystem.
- Keep the scope short and consistent with the repository's naming conventions.
- Avoid using full file paths, commit identifiers, or vague scopes.

## Subject

- Follow the repository's language convention. If none exists, use concise English.
- Describe the change directly and precisely.
- Prefer the imperative mood.
- Start with lowercase unless capitalization is required by a proper noun or established convention.
- Do not end with a period.
- Avoid vague subjects such as `update code`, `fix bug`, or `misc changes`.
- Aim for a header no longer than 72 characters; clarity takes priority over the limit.

Good:

```text
feat: add export support
fix(parser): handle empty input
docs: clarify configuration options
```

Avoid:

```text
feat: Added export support.
fix: fix bug
chore: update
```

## Body and Footer

- Omit the body when the subject fully explains the change.
- Add a body when context, motivation, behavior, or consequences are not clear from the subject.
- Separate the body from the subject with one blank line.
- Explain why the change is needed or describe important details; do not merely repeat the subject.
- Wrap body lines to a readable width when practical.
- Add issue references or standard trailers in the footer when relevant.
- Separate the footer from the body with one blank line.

Example:

```text
fix: handle missing configuration values

Use the documented defaults when optional values are omitted.

Fixes #123
```

## Breaking Changes

Mark a breaking change with `!` in the header, regardless of its type:

```text
feat!: replace the configuration API
```

Explain the impact and migration path in the body. Add a `BREAKING CHANGE:` footer to provide an explicit description for tooling and readers:

```text
feat!: replace the configuration API

Use createConfig() instead of the removed configure() function.

BREAKING CHANGE: configure() has been removed. Migrate to createConfig().
```

A change is breaking when it changes a public contract or requires existing consumers to change their usage. Do not mark internal refactoring as breaking when external behavior remains compatible.

## Reverts

Use `revert` when a commit intentionally reverses an earlier commit. Describe the reverted change in the subject and identify the original commit in the body when practical.

Example:

```text
revert: add export support

This reverts commit abc1234.
```

## Review

When reviewing a commit message, check that:

- The header follows the format and uses an appropriate type.
- The type reflects the primary purpose of the change.
- The scope is useful and consistent, or omitted.
- The subject is specific, concise, and follows the applicable language convention.
- The body and footer add necessary context without repetition.
- Breaking changes are clearly marked and explained.

Suggest the smallest correction that makes the message clear and consistent. Do not require a scope, body, issue reference, or trailer when it adds no value.
