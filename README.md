# The Drake Equation Revisited

This browser-based worksheet adapts the supplied classroom activity. It includes the seven-factor table and four reflection questions.

## Open locally

Save these five files in the same folder with their original names, then open `index.html` in a browser.

- `index.html`
- `styles.css`
- `app.js`
- `pdfmake.min.js`
- `vfs_fonts.js`

No build step, account, server, or internet connection is needed for local use. Keep the license files with the bundled dependencies. `accessibility-review.pdf` accompanies the source files.

## Host on GitHub Pages

1. Add the five files and the dependency licenses to a GitHub repository. Put them together in the root of the publishing branch or together in its `docs` folder.
2. In **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose the branch and its corresponding **/(root)** or **/docs** folder, then save.
3. Open the published address shown in the Pages settings. File references are relative so they also work on a repository project site.

[GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Use the worksheet

- Estimates, notes, and responses save as you type in the browser on the current device. Refresh or reopen the same worksheet address in the same browser to resume. Complete, valid estimates are recalculated when you reopen the page. Progress stays on the device and can be lost if browser data is cleared or a private session ends. Some browsers restrict saving for HTML files opened directly from disk.
- Enter one value for each factor. Use decimals or scientific notation such as `1e-4`. The four factors described as fractions accept 0 through 1 inclusive. For L, enter the lifetime already divided by 10 billion years.
- **Calculate** multiplies the seven factors to get N, then updates the distance in Question 3 using the cube root of 8 trillion cubic light-years divided by N. The display rounds to six significant digits. The distance is undefined when N equals zero. A fractional N is an estimate and can still be used in the formula when positive.
- **Download PDF** validates and recalculates using the current estimates, then downloads the full worksheet. Notes and written responses can be left blank. The PDF contains selectable text. The bundled Roboto font has limited script and emoji coverage, and the exported worksheet lacks structural tags.

## Dependencies

The export uses the bundled browser build and fonts from [pdfmake 0.3.16](https://www.npmjs.com/package/pdfmake/v/0.3.16). The application loads both files from its own folder.
