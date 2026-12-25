# Pila

PilaPilot (called Pila until December 2026) is a virtual queue for small businesses in the Philippines. A customer scans a QR code at the shop, gets a number, and can leave the line. Pila notifies them on their phone when their turn is near.

## Glossary

- **Business**: A shop that runs a queue on Pila, such as a clinic or barbershop. An Owner creates it through **Signup** (business name, email, password, mobile number). One email owns exactly one Business; a second branch signs up with another email.
- **Signup**: How a new Business joins Pila on its own, in about 2 minutes, without the Pila team. The Queue works right away, but SMS stays off until the Business is **Approved**.
- **Approved**: A Business whose SMS the Pila team has turned on. Until then its Customers get push notifications only, so spam signups cost nothing.
- **Slug**: The Business's name in its links, such as `juans-barbershop` in the Join QR. Pila suggests it from the business name and the Owner can edit it. Changing it means printing a new Join QR poster. Old Slugs keep working and lead to the new one, forever, and nobody else can take them, so an old poster on the wall never breaks.
- **Trial**: The first 14 days after Signup, free. When it ends unpaid, the Business is **Trial ended**: its Queue can't open until it pays. A lock never closes a running Queue; it applies from the next Queue day, and the Owner is warned 3 days ahead.
- **Paid until**: The date a Business has paid up to. The Pila team marks a GCash payment by hand, which adds 30 days. A paying Business gets 3 days of grace after Paid until before the same lock applies. Businesses the Pila team made by hand before Signup count as Approved and paid.
- **Admin page**: The Pila team's own page, behind a separate admin password. It lists every Business with its Trial and payment status, and is where the team Approves Businesses and marks payments.
- **Get started checklist**: What a new Owner sees on the Owner page: try the line (take a Number and call it), put up the Join QR poster, call the first Customer. It disappears once the first Customer who joined through the Join QR is called, whatever else is left. A Staff PIN is optional: an Owner can run the line alone.
- **Test number**: A Ticket the Owner takes on their own signed-in device, to try the line. Staff call it like any other, but it stays out of the served counts, Pace and Insights. An Owner who joins from a phone that isn't signed in counts as a Customer.
- **Pila team**: The people who run Pila itself (the founder). They approve Businesses, mark payments, reset forgotten Owner passwords and delete a Business on the Owner's request, all by hand. Signups aren't verified by email or SMS; the Pila team checks a Business when it Approves it.
- **Owner**: The one login for a Business (email and password, chosen at Signup). The Owner page (`/owner`) sets the Alert threshold and Staff PIN, prints the Join QR poster, and shows today's served count and this month's SMS. The Owner can share a **Staff link** (protected by a PIN) with workers.
- **Staff session**: A Staff phone signed in with the Staff PIN (a cookie). The signed-in Owner can run the line without one. Changing the PIN signs out every Staff session.
- **Staff**: Anyone with the Staff link. They run the Queue from the **Staff screen**.
- **Queue**: The single line of a Business. One Queue per Business for now. It is either **open** (accepting joins) or **closed**.
- **Queue day**: One day of a Queue, in the Business's time zone. It holds that day's Tickets and the last Number given out, which is why Numbers restart at 1 every day.
- **Ticket**: A customer's place in the Queue, shown as a **Number**. Numbers restart at 1 every day.
- **Customer**: A person holding a Ticket. They don't need an account or an app.
- **Join QR**: The QR code posted in the shop. Scanning it opens the join page. Joining is only possible on site, through this QR code.
- **Ticket page**: The customer's live web page for their Ticket. It shows their Number, the Number now serving, and how many people are ahead.
- **Call next**: The Staff action that serves the next waiting Ticket.
- **Skip**: The Staff action for a called Customer who doesn't show up. The Ticket gets a **grace period** of 5 minutes. If the Customer returns within it, they are called next. Otherwise the Ticket **expires**.
- **SMS off**: Texts only send once `SEMAPHORE_API_KEY` is set (`SMS_ON` in `src/lib/sms.ts`). Until then alerts are push notifications only: the Join page shows the phone field disabled, saying texts aren't available yet and pointing to the push alert, so no number is taken; the price has no SMS. The Owner still sees the SMS alert panel, saying texts aren't sending yet. With texts on, the phone field works only while the Business can text (Approved and under its monthly cap); otherwise it shows disabled the same way.
- **Call again**: The Staff action that rings for the called Customer once more: on the TV, on their Ticket page and as a push notification.
- **Priority lane**: Seniors, PWD and pregnant Customers, whom Staff mark on the Staff screen. They are called before everyone else, except Customers back from a Skip. Customers can't mark themselves.
- **Walk-in**: A Ticket that Staff give by hand to a Customer without a phone. It takes the next Number like any other, and Staff can give one even when the Queue is closed. A companion can scan its code to follow it.
- **The pilot**: The mascot, a Philippine eagle in a pilot's cap (`PilotFigure`). It stands for PilaPilot itself, never for a Customer; the Agila Ka-pila has no cap.
- **Bring back**: Staff return a skipped Customer to the front of the line within the grace period, the same as the Customer tapping "I'm back". For people without a phone.
- **Ka-pila**: The Philippine animal every Ticket gets, chosen by its Number (12 of them, in a fixed order). The same one shows on the Ticket, the Staff screen and the TV, always under its Filipino name.
- **Pace**: The median time at the counter over a Business's last 20 served Tickets (last 14 days). Unknown until 3 are served.
- **Wait estimate**: The Pace times the people ahead, plus what's left of the current Customer's turn. Not shown while the Pace is unknown.
- **Rating**: One tap from a served Customer: not great, okay or great. The Owner sees only totals.
- **Insights**: What the Owner page shows about the last 7 Queue days: served, usual wait, busiest hour, left or missed, and Ratings.
- **Alert threshold**: How many people ahead triggers the "almost your turn" alert. Each Business sets it, and the default is 3.
- **Now-serving display**: An optional web page for a TV or laptop in the shop that shows the current Number, who is next, and the Join QR. Each call fills the screen; once someone turns the sound on, it also rings and reads the Number aloud.

## Ticket lifecycle

`waiting` → `called` → `served`
`called` → `skipped` → (taps "I'm back" within 5 min) `waiting`, at the front of the line → `called` | (after 5 min) `expired`
`called` → `waiting` / previous `served` → `called` (**Undo**: reverses only the most recent Call next, once; Skip and Mark served can't be undone)
`waiting` at midnight → `expired` (the daily reset clears it)
`waiting` or `skipped` → `left` (the Customer leaves the Queue themselves)

## Notifications

- **Push**: Sent each time a Number is called, if the Customer allowed browser notifications. Free, but unreliable on iPhones and when the page is closed.
- **Notifier**: The part that delivers messages to phones. The Queue module decides when an SMS is due; the Notifier only sends. Until an SMS provider is chosen, it logs instead of sending.
- **SMS**: Exactly one per Ticket, sent when the Alert threshold is reached. Someone who joins already within the threshold gets it when they're next instead (never at the moment they join). It's only sent if the Customer entered a phone number. A phone number is optional and comes with a privacy notice (Data Privacy Act). Phone numbers are deleted at the midnight reset. Each Business has a monthly SMS cap (300 by default).
- The SMS text is short Taglish. The customer page is in English with a Tagalog option.

## Business model (pilot)

- Price: ₱399 per month, including 300 SMS. The first 14 days are free (the Trial). The home page offers "Start free 14-day trial".
- Payment: manual GCash every month, with a handwritten or self-made receipt.
- Goal: one paid pilot with a local business the founder knows, by the end of the semester. Self-signup ("any business can join in 2 minutes") is built now as a selling point.

## Decisions

- Customers use a web page opened from the QR code. No app to install.
- Customers can't join remotely in the pilot, to prevent fake tickets. Remote joining may come later as a paid upgrade.
- Live updates poll the server every 3 seconds while the page is visible, instead of using Supabase Realtime. It works on any host with no extra keys, which is enough for a pilot. Realtime can replace it later behind the same pages.
- Owner login is Pila's own (scrypt-hashed password, sessions in the database) instead of Supabase Auth, so the app needs no Supabase keys beyond the database URL.
- Staff PINs are 6 to 8 digits. After 5 wrong PINs or passwords, sign-in is locked for 15 minutes. Staff and Owner sessions last 30 days.
- Stack: Next.js on Vercel and Supabase Postgres. Live updates and logins are Pila's own (see the two decisions above). An SMS service from the Philippines handles texts.
