---
name: commit-message
description: Write and review concise Git commit messages using the project's Conventional Commits conventions.
---

# Commit Message

Use this Skill when writing, editing, or reviewing Git commit messages. Do not create, amend, or rewrite commits unless explicitly requested.

## Format

Use:

```text
<type>(<scope>)[!]: <subject>
```

- `type` is required and lowercase.
- `(<scope>)` is optional; when present, use a short, lowercase name for the affected area.
- `!` marks a breaking change and appears before the colon.
- `subject` is required.

Examples:

```text
feat: support TypeScript 7.1
fix(parser): resolve extensionless imports
build: migrate to Rolldown
feat!: remove the deprecated API
```

## Types

Use the most specific applicable type:

| Type | Use |
| --- | --- |
| `feat` | Add user-visible functionality. |
| `fix` | Fix incorrect or unintended behavior. |
| `perf` | Improve performance without changing behavior. |
| `refactor` | Restructure code without changing behavior. |
| `docs` | Change documentation. |
| `test` | Add, update, or fix tests without changing production behavior. |
| `style` | Make formatting-only or non-functional style changes. |
| `build` | Change dependencies, build tools, or build configuration. |
| `ci` | Change continuous integration or delivery workflows. |
| `chore` | Make repository maintenance changes not covered by another type. |
| `revert` | Revert a previous commit. |

Do not invent new types for individual tasks. Choose the type based on the primary purpose of the change.

## Scope

- Omit the scope when it adds no useful information.
- Use a concise component, package, or subsystem name when it clarifies the affected area.
- Write the scope in lowercase kebab-case without spaces.
- Do not use file paths, commit identifiers, or generic scopes such as `misc`.

## Subject

- Write in English.
- Use the imperative mood: describe what the commit does.
- Start with a lowercase word unless a proper noun requires capitalization.
- Do not end with a period.
- Be specific and concise; avoid vague subjects such as `update code`, `fix bug`, or `changes`.
- Aim for a header no longer than 72 characters. Treat this as a readability target, not a reason to make the subject unclear.

Good:

```text
feat: support TypeScript 7.1
fix: preserve query strings in resolved paths
build: remove obsolete declaration config
```

Avoid:

```text
feat: Added support for TypeScript 7.1.
fix: fix bug
chore: update
```

## Body and Footer

- Omit the body when the subject fully explains the change.
- Add a body when the reason, behavior, constraint, or consequence is not clear from the subject.
- Separate the body from the subject with one blank line.
- Use the body to explain why the change is needed or what important behavior it introduces; do not repeat the subject.
- Add issue references or other trailers in the footer when relevant.

Example:

```text
fix: resolve package exports without a default condition

Handle export maps that define named conditions only.

Fixes #123
```

## Breaking Changes

Mark a breaking change with `!` in the header, regardless of the type:

```text
feat!: remove the deprecated API
```

Explain the impact and migration path in the body. Add a `BREAKING CHANGE:` footer when an explicit machine-readable note is useful:

```text
feat!: remove the deprecated API

Use resolvePaths() instead of the removed resolve() API.

BREAKING CHANGE: resolve() is no longer available.
```

Do not mark an ordinary internal refactor as breaking unless it changes a public contract or requires consumers to change their usage.

## Reverts

Use `revert` for a commit that reverses an earlier change. Use the reverted commit's subject as the description and identify the original commit in the body when practical.

Example:

```text
revert: support TypeScript 7.1

This reverts commit abc1234.
```

## Review

When reviewing a commit message, check that:

- The header follows the required format and uses an allowed type.
- The type reflects the primary purpose of the change.
- The scope is useful and concise, or omitted.
- The subject clearly describes the change and follows the subject rules.
- The body and footer explain relevant context without repeating information.
- Breaking changes are marked and their impact is explained.

Suggest the smallest correction that makes the message clear and compliant. Do not require a body, scope, issue reference, or breaking-change footer when it adds no value.
