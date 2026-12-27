# THE 10th Anniversary of Andromeda

Trip-planning site for the 2027 batch getaway. Plain HTML, CSS and JavaScript with Firebase (Auth, Firestore, Hosting). There is no build step, and it is designed to fit the free Spark plan.

Until you add your Firebase keys the site runs in **preview mode**: everything works, but responses stay in one browser.

## Go live

You need Node.js and a Google account.

1. **Create the project.** At https://console.firebase.google.com, add a project. Analytics is not needed.
2. **Get the keys.** Project settings > Your apps > Web (`</>`). Register an app, then copy its values into `public/js/config.js`. Put the project ID in `.firebaserc` too.
3. **Switch on sign-in.** Authentication > Sign-in method: enable **Anonymous** (for batchmates) and **Email/Password** (for you).
4. **Create the database.** Firestore Database > Create database. Choose production mode and a region close to you, such as Singapore.
5. **Make yourself admin.**
   - Authentication > Users > Add user. Enter your email and a strong password, then copy the **User UID**.
   - Firestore > Start collection, named `admins`. Use that UID as the **document ID** and add any field, such as `role` = `admin`.
6. **Deploy.** In this folder:

   ```
   npm install -g firebase-tools
   firebase login
   firebase deploy
   ```

   This publishes the site and the security rules. The site will not save anything until the rules are deployed.
7. **Fill it in.** Open `https://YOUR-PROJECT-ID.web.app/#admin` and sign in. The first sign-in creates the placeholder stays and weekends. Set the weekend dates, add real stays, then share the link.

To add another organiser, repeat step 5 with their email.

## Test on your computer

Do not open `index.html` by double-clicking; browsers block modules that way. Run `npx firebase-tools serve --only hosting`, or `python -m http.server` inside `public`.

## Good to know

- **One response per person.** Each device has one vote and one RSVP, which can be edited later. The same name cannot be sent from a second device. If someone changes phone, delete their old response under Responses and they can send it again.
- **Privacy.** Names and comments can be read only by admins and the person who sent them. The public page reads separate records without names. Anyone with the link can see the stays and totals, and search engines are asked not to list the site.
- **Photos** are resized in the browser and stored in Firestore, up to six per stay. Use only photos you are allowed to share.
- **Forms** can be closed from Overview once a date is chosen.

## Files

| Path | What it does |
| --- | --- |
| `public/js/config.js` | Your Firebase keys |
| `public/js/defaults.js` | Starting content, copied to Firestore on first admin sign-in |
| `public/js/app.js` | Public page |
| `public/js/admin.js` | Admin dashboard |
| `public/js/store-firebase.js` | All Firestore and sign-in code |
| `public/js/store-preview.js` | Preview mode |
| `firestore.rules` | Who can read and write what |

Fonts: Gilda Display and Figtree, both under the SIL Open Font License.
