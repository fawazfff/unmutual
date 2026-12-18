# Unmutual

**Find the accounts you follow on X that don't follow you back.**

Unmutual reads your official X data archive in your browser, compares your followers with your following list, and gives you a reviewable list of accounts to check. You can open profiles, mark accounts as reviewed, search the results, and export a CSV.

**Live app:** https://unmutual-three.vercel.app  
**Repository:** https://github.com/fawazfff/unmutual

Unmutual is an independent community tool. It is not affiliated with, endorsed by, or connected to X.

## What it does

- **Find non-followers:** compares your archive's `following.js` and `follower.js` data and lists accounts you follow that do not follow you back.
- **Accept the full archive:** select the ZIP downloaded from X, or select both JavaScript files together.
- **Review one by one:** open each profile, mark it done, or skip it. Your review progress is saved in this browser.
- **Search and filter:** search the results and hide accounts you've already marked done.
- **Export:** download the current list as a CSV.
- **Compare two archives:** add an older archive to see which accounts were in your older follower list but are missing from the newer one.
- **Try sample data:** explore the interface before your archive is ready.
- **Experimental username helper:** paste text copied from your X Following page to get profile handles where the page text can be recognized. This is a beta convenience, not the primary or guaranteed workflow.

## How to use it

### 1. Request your X archive

1. Open [X's archive download settings](https://x.com/settings/download_your_data).
2. Request your archive and complete any identity confirmation X requires.
3. Wait for X to prepare it. The wait can take a day or longer.
4. Download the ZIP when X tells you it is ready.

### 2. Load your archive into Unmutual

1. Open [Unmutual](https://unmutual-three.vercel.app).
2. Choose the ZIP file you downloaded from X.
3. If you extracted the ZIP yourself, select `follower.js` and `following.js` together from the archive's `data` folder.
4. Wait while the browser reads and compares the files. Your results will appear on the page.

Use the original files from X. If a file is missing, incomplete, or edited, Unmutual will show an error rather than silently treating it as a valid list.

### 3. Review your results

- **Don't follow back** shows accounts in your Following list that are not in your Followers list.
- Select **Open** to visit a profile on X.
- Use **Done, next** after you have reviewed an account, or **Skip** to leave it for later.
- Search the list, hide completed accounts, or download the current tab as a CSV.
- You can return to the page in the same browser to continue. Review ticks are stored locally in that browser.

### 4. See who unfollowed you (optional)

If you have an older X archive, load it using the older-archive option after loading your latest archive. Unmutual compares the follower lists and shows accounts present in the older archive but absent from the newer one.

This only tells you what changed between those two archive snapshots. It cannot tell you the exact date someone unfollowed you.

## Important limitations

- **Archive data uses account IDs.** X's archive does not provide the current @handle for every account. Unmutual creates profile links from account IDs, so you may need to open a profile to identify it.
- **Archive results are historical.** The list reflects the state captured when X generated your archive, not necessarily the current state of your account.
- **The paste helper is experimental.** It depends on the text copied from X's Following page, works best with X set to English, and may not recognize every layout or account. The archive workflow is the reliable supported path.
- **No automatic unfollowing.** Unmutual does not automate account actions. You decide who to unfollow and do it yourself on X.
- **Very large ZIP64 archives are not supported by the built-in ZIP reader.** If you encounter this limit, extract the archive and select the two JavaScript files instead.

## Privacy

- Your archive is read and compared locally in your browser. The archive files are not sent to an Unmutual backend.
- There is no Unmutual account, X login, API key, or OAuth connection.
- Review ticks are stored in your browser's local storage and are not uploaded.
- The website loads its fonts and decorative photos from Google Fonts and Unsplash. Those page assets are separate from your private archive data.

For the safest use, open the app from a browser and select your own archive. Never share your archive ZIP publicly; it can contain sensitive information beyond follower lists.

## Development

The project is a small client-side app built with HTML, CSS, and JavaScript. It has no build step or package installation.

Run the tests with Node.js:

```bash
node test.js
```

The tests cover archive comparison, missing or malformed files, older-archive comparison, and the experimental pasted-text parser.

## License

No license file is currently included. Please contact the repository owner before redistributing or reusing this project.
