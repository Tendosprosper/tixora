# Tendo's Tech Tickets (GitHub Pages + Firebase)

Three pages:

- `index.html` is the public link. Anyone can make a ticket while you have issuing switched ON.
- `staff.html` is for people you add as staff (see below).
- `admin.html` is yours. Sign in with Google to see the ticket count, the names, switch issuing ON or OFF, remove tickets, and handle entry at the gate.

Only the admin Google account can read tickets or change anything. Visitors can only create a new ticket, and only while issuing is ON. Switching OFF takes effect straight away, even for people who already have the link open.

## Setup (about 15 minutes, free)

### 1. Create the database
1. Go to https://console.firebase.google.com and click **Create a project** (name it anything, turn Google Analytics off).
2. Left menu, **Build > Firestore Database > Create database**. Pick a location near you, choose **Production mode**.

### 2. Turn on admin sign in
1. **Build > Authentication > Get started > Sign-in method > Google > Enable** (pick your support email, Save).
2. Later, after step 5, come back to **Authentication > Settings > Authorized domains > Add domain** and add `YOURNAME.github.io`.

### 3. Connect the site to your project
1. **Project settings (gear icon) > General > Your apps > Web (`</>`)**, register an app (no hosting).
2. Copy the `firebaseConfig` values into `firebase-config.js` (apiKey, authDomain, projectId, appId).

### 4. Lock it down (important)
1. **Firestore Database > Rules**.
2. Paste the contents of `firestore.rules`.
3. Replace `REPLACE_WITH_YOUR_ADMIN_EMAIL` with the Google email you will sign in with on `admin.html`.
4. Click **Publish**.

### 5. Put it on GitHub
1. Create a repository on GitHub and upload all these files to the main branch.
2. **Settings > Pages > Build and deployment > Deploy from a branch > main > / (root) > Save**.
3. After a minute your site is at `https://YOURNAME.github.io/REPOSITORY/`.
   - Send people: `https://YOURNAME.github.io/REPOSITORY/`
   - Your admin page: `https://YOURNAME.github.io/REPOSITORY/admin.html`

### 6. First use
1. Open `admin.html`, sign in with Google.
2. **Details** tab: set the title, date, your contact number, location, quote and an optional background image. Save.
3. **Overview** tab: tap the red OFF button so it turns green ON. Issuing starts only when you do this.
4. Open the public link on another phone and make a test ticket. Remove it afterwards from the **Tickets** tab.

## Notes
- Removed tickets stay as a hidden record so a number is never issued twice.
- The `firebaseConfig` values are not secrets. The rules in `firestore.rules` are what protect your data.
- Anyone with the link can make tickets with any name while issuing is ON. If you see abuse, tap OFF.
- Free Firebase plan limits are far above what an event needs (tens of thousands of reads and thousands of writes per day).

## Staff
Staff sign in with their own Google account at `staff.html`. They can create tickets, remove tickets and manage entry. They cannot switch issuing on or off, see settings, or see the public link.

1. Open `admin.html`, go to the **Staff** tab.
2. Add the staff member's Google email.
3. Turn **Staff access** ON, and send them the staff link shown on that tab.

- Every ticket made by staff records who made it. The **Overview** tab shows a "Made by" count for each creator, and the **Tickets** tab can be filtered by creator.
- Turning **Staff access** OFF shows staff a message with your WhatsApp number and the amount to subscribe. You can change the number and amount on the Staff tab.
- Whenever `firestore.rules` changes, paste it into Firebase again (Firestore Database > Rules) and click Publish.

## Staff only
Tickets can only be made by staff signed in with a Google account you added on the Staff tab. The main link opens the staff sign-in page. Each staff member can be switched off on their own (they can then only view), and can have their own name, phone, ticket wording, ticket limit and subscribe message.

## More features
Per-staff access-until date, guest list and staff report downloads (CSV), entry history (who ticked each person in), several events (Details tab, Start a new event), ticket types, WhatsApp share, backup file, and an event capacity. Open the admin page once after upgrading so older tickets are tagged with the first event.

## Tixora, landing page and account requests
- The product is now called **Tixora**. The main link opens a landing page with a demo ticket, prices, a Sign in button and an account request form.
- The demo ticket cannot be downloaded or saved from the page. It carries a DEMO watermark, so a screenshot is not usable as a real ticket.
- A visitor sends name, WhatsApp number and Google email. The request appears at the top of the admin **Overview** under **Account requests**, with **Add as staff**, **WhatsApp** and **Dismiss**.
- Set the amount on the Staff tab (pay message) and the line under it on **Details**, **Note under the price**.
- Publish the new `firestore.rules`. It adds the `requests` section.
