# Strongbox Browser AutoFill Extension
Strongbox Browser AutoFill Extension official distributions can be found on the relevant browser stores here:

- Chrome/Chromium: https://chrome.google.com/webstore/detail/strongbox-autofill/mnilpkfepdibngheginihjpknnopchbn
- Firefox: https://addons.mozilla.org/firefox/addon/strongbox-autofill/

## Firefox fork on macOS

Install Firefox and Strongbox in `/Applications` and enable browser integration in Strongbox. Run the installer as your usual macOS user without `sudo`. It registers the Strongbox helper for this fork and opens the signed XPI in Firefox. Confirm the prompt in the Firefox profile you want to use.

### Test a local Firefox build

Run `npm run build:firefox` after installing dependencies with `npm ci --legacy-peer-deps`. In Firefox, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

After rebuilding, click **Reload** beside the extension and refresh the login page. If you loaded an XPI instead, Firefox reloads that archive, so rebuild the archive too. Temporary installs last until Firefox restarts.

### Install or update from a signed XPI

Run the same command with a newer signed XPI to update the fork in place. The official add-on has a different ID and stays separate. Local webpack builds and the unsigned CI artifact need [Mozilla signing](https://extensionworkshop.com/documentation/publish/install-self-distributed/) before installation.

```sh
./install-firefox.sh /path/to/signed.xpi
```

### Build, sign and install this checkout

For the fork owner, install Node.js and [web-ext](https://extensionworkshop.com/documentation/develop/web-ext-command-reference/), then set `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` in your environment using [Mozilla API credentials](https://addons.mozilla.org/developers/addon/api/key/). Choose an unused version higher than the installed version.

```sh
npm ci --legacy-peer-deps
# Replace 1.2.7 with your next unused version.
./install-firefox.sh --sign 1.2.7
```

`--sign` submits the built extension to Mozilla for unlisted signing. It sets the version only in the build and saves the result as `dist/strongbox-firefox-signed.xpi`. Run `./install-firefox.sh` with no arguments to reopen that package without submitting another build.

### Remember login fields

If Strongbox finds the account but misses an input, open the password step on the website. Click the password box, open the Strongbox toolbar popup, and choose **Matches** → **Remember this password field**. If there’s only one identifiable password field, you can skip clicking it first.

Repeat for the username if needed. If a button is disabled, the popup explains why. Use **Forget login fields on this page** to reset both choices.

Choices apply to the same HTTPS origin and path, ignoring query strings and fragments. They are stored locally as hashes of page and field identifiers. Field values are never saved by this feature. The controls require a uniquely identifiable, visible input outside private browsing. The popup checks the page, open shadow roots, and same-origin frames. For a sign-in form hosted on another origin, open that provider’s sign-in page directly. Only masked password inputs can be remembered as passwords. If a remembered field disappears or becomes ambiguous, Strongbox skips it.

### Repair the Strongbox connection

If the signed fork is already installed, run `./native-messaging/install.sh` to register just the [native messaging manifest](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Native_manifests). Open Strongbox and reopen the Firefox toolbar popup. If it still reports that Strongbox isn't running, restart Firefox.

The script registers Strongbox's `afproxy` helper for this fork's ID only. To revoke access, remove `~/Library/Application Support/Mozilla/NativeMessagingHosts/com.vishesh.strongbox_autofill.json`. Leave Strongbox's own `com.markmcguill.strongbox.json` in place.

# Localization - Help Wanted
If you would like to see Strongbox translated into your language just get in touch (support@strongboxsafe.com) and we'll get you access to our localization platform. Localization and translation is managed through the parallel Babel project. This is managed under the MIT licence to avoid issues with the Apple's App Store and ownership:

https://github.com/strongbox-password-safe/babel

Big thank you to all the localization contributors

- Chinese - GY & Attis & Anonymous
- Czech - S474N
- Dutch - Wishes to remain anonymous
- French - Charles-Ivan Chesneau
- German - @Slummi
- Greek - John Spiropoulos
- Italian - Marco Ermini
- Japanese - Anonymous
- Norwegian - Ole Aldric
- Polish - Łukasz Oryński
- Portuguese (PT-BR) - Wolfgang Marcos
- Russian - Wishes to remain anonymous
- Spanish - Wishes to remain anonymous
- Swedish - Jari Häkkinen
- Turkish - evreka
- Ukrainian - Artem Polivanchuk

# License Notes (AGPL)
This code provided here is licensed under the GNU AGPL by default, except for localization which is managed under the MIT Licence in the Babel sub project. Copyright/Ownership is held by Mark McGuill.

# Supporting Development
There are several ways you can help support continuous development. 

### App Store Purchase
Obviously if you purchase a subscription or lifetime licence Apple's App Stores that's really helpful. 

### Leave a Review
If you like the app, you can always help out by leaving a *5 star review* in the App Store(s) (Apple, Mozilla or Google's stores). This is very helpful, and helps get the word out about Strongbox. If you can, please leave a positive comment too. You can review the App on Apple here:

Apple App Store: https://apps.apple.com/app/strongbox-password-safe/id897283731
Chrome/Chromium: https://chrome.google.com/webstore/detail/strongbox-autofill/mnilpkfepdibngheginihjpknnopchbn
Firefox: https://addons.mozilla.org/firefox/addon/strongbox-autofill/

# Help / Tech Support
If you're having trouble, please checkout the following sources:

- [Online Support](https://strongboxsafe.com/support/) 
- [Twitter @StrongboxSafe](https://twitter.com/StrongboxSafe "@StrongboxSafe") 
- [Reddit r/strongbox](https://www.reddit.com/r/strongbox/ "r/strongbox")

Another important step is to restart your device, it's surprising how often this can fix issues.

# Build Issues
The code is provided here in the spirit transparency, security and openness. Anyone can view the code and verify that everything is above board, the algorithms are correct and there are no backdoors or other malicious features present. Please do not file issues about build trouble or problems, they will be closed as "won't fix". What is here is all of the functional code used in building Strongbox Browser AutoFill, other non functional files (e.g. artwork, images, auxilliary and build configs) are not present. Translation strings files are managed in the separate Babel repository. 

# Open Source not Open Contribution
At the moment, we are not accepting pull requests and do not want to manage contributions from others. The code here is under the AGPL which Apple will not allow in the App Store. The code is provided here in the spirit of transparency, security and openness.

# Acknowledgements
Kudos to Rony Shapiro, Bruce Schneier and all the Password Safe team for their amazing work and the original Password Safe format and application.

The official KeePass site is here:

https://keepass.info/

Credit to Dominik Reichl and all the KeePass team for their incredible technical skill, for coming up with a great format, and their seminal KeePass app. 

Hats off to the KeePassXC team for their fantastic cross platform apps. 

https://keepassxc.org/
