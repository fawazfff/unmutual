# Unmutual

See which accounts you follow on X that don't follow you back. It runs in your browser with no login and no API key.

## Use it
1. [Request your archive on X](https://x.com/settings/download_your_data). It often takes a day or two.
2. Open the site and choose the zip, or `follower.js` and `following.js`.
3. Open each profile, unfollow by hand, and tick it off.

## Also
- Add an older archive to see who unfollowed you in between.
- Beta: paste your Following page from x.com to get @usernames.
- Try it with sample data while you wait for your archive.

## Test
`node test.js`

## Limits
- The archive gives account IDs, not @usernames.
- The paste option needs X in English and has only been tested on made-up text.
- There is no mass unfollow. X's rules ban automated unfollowing.
- The list is only as new as your archive.

## Photos
From Unsplash, under the Unsplash License: BoliviaInteligente and Julian.
