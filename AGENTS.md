# Repository Guidelines

## Project Structure & Module Organization

This checkout has no visible source tree, tests, assets, or build configuration. When adding the first module, document its entry point and the locations of source code, tests, and assets in the README. Keep related code together and follow the established layout when extending a module. Update the documented paths when moving files contributors use directly.

## Build, Test, and Development Commands

Use the commands documented in the README or defined in checked-in build configuration. When introducing project tooling, document dependency installation, local startup, build, and test commands alongside it. State the working directory and any required runtime or configuration, and verify that the steps work from a clean checkout.

## Coding Style & Naming Conventions

Match the indentation, naming, and file organization of nearby code. Run the project's formatter and linter once configured. Keep formatting changes limited to the files and lines relevant to your work so reviewers can spot behavior changes.

## Testing Guidelines

Follow the naming and placement of existing tests as the suite develops. Add regression coverage for bug fixes and test the expected behavior of new features. Run the relevant tests before requesting review and record the commands and results in the pull request. Include manual verification steps when automated coverage is unavailable.

## Commit & Pull Request Guidelines

Use short, descriptive commit subjects, such as `Document local setup`, until a convention is established in Git history. In pull requests, summarize the change and how you verified it, link the relevant issue when one exists, and include screenshots for visible interface changes.
