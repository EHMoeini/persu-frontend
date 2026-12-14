# Persu

Persu (پرسو) is a sports-hall and court booking platform: facilities list their halls and time slots, users book them. The product is Persian-first and RTL.

## Language

### Product

**Persu**:
The product this repository builds — the booking platform itself.
_Avoid_: Persue, Perso, "the app"

### Chrome

**Header**:
The persistent brand bar at the top of shell pages: the logo mark, پرسو, and the product tagline.
_Avoid_: navbar, app bar

**Landing Brand**:
The large centered logo mark and پرسو at the top of the landing page. It is not the Header: it stands in for it while it is in the viewport, and the Header takes over once the Landing Brand scrolls fully out, until the Landing Brand returns.
_Avoid_: hero logo, splash logo

### Accounts and sign-in

**User**:
A person who signs in to Persu. Identified by their Phone Number.
_Avoid_: customer, client, member

**Account**:
A User's registered record on Persu. A Phone Number has an Account once registration completes; until then it is only a pending number.
_Avoid_: membership

**Profile**:
The public display projection of an Account: the Display Name and avatar, plus the Phone Number it exposes. A Profile is not the Account — changing it does not change sign-in identity. UI screen: حساب کاربری.
_Avoid_: account, user

**Display Name**:
The name shown on a Profile. It may be the full name captured at Register; when empty, the Profile falls back to the Phone Number.
_Avoid_: nickname

**Phone Number**:
The credential that identifies a User — an Iranian mobile number in local form (`09xxxxxxxxx`).
_Avoid_: mobile, cell, "number"

**Check User**:
The step that decides whether a Phone Number belongs to an existing Account and routes the visitor to Login or Register accordingly.
_Avoid_: user check, phone check, lookup

**OTP**:
The one-time SMS code that proves control of a Phone Number. OTP login also creates the Account when the Phone Number is new (passwordless signup).
_Avoid_: verification code, passcode, token

**Login**:
The sign-in flow for a Phone Number that already has an Account: prove the OTP, enter the app.
_Avoid_: sign in, log in

**Register**:
The flow that creates an Account for a Phone Number that does not have one yet.
_Avoid_: sign up, signup, enrolment

**Session**:
A User's authenticated presence on a device, created by Login or Register and ended by Logout. A Session is not the Account: ending it does not delete the Account.
_Avoid_: auth state, login state, token

### Facilities and booking

**Facility**:
A listed sports hall or club on Persu that users book as a whole unit. The API and the code call it a Facility; the UI term is مجموعه ورزشی.
_Avoid_: venue, club

**Court**:
A specific playing surface inside a Facility (e.g. a pitch, futsal hall, or padel court); currently reserved at the Facility level rather than individually. UI term: زمین / سالن.
_Avoid_: field, location

**Time Slot**:
A fixed Jalali date and consecutive one-hour interval (`sessions`) at a Facility that a User can book. UI term: سانس.
_Avoid_: session, appointment

**Availability**:
The Time Slots on a Facility that are still free to book on a given Jalali date. UI term: سانس خالی.
_Avoid_: capacity, open slots

**Amenity**:
A service or piece of equipment a Facility offers alongside its playing areas - locker rooms, parking, equipment rental, café, coaching, or Wi-Fi. UI term: امکانات.
_Avoid_: feature, service, facility

**Review**:
A player's rating and written feedback about a Facility. UI term: دیدگاه / نظر.
_Avoid_: comment, feedback

**Weekly Availability**:
The seven-day Jalali date strip and per-day Time Slot view for a Facility, marking reserved, selected, and free Time Slots. UI term: جدول رزرواسیون سانس‌ها.
_Avoid_: calendar, timetable

**Sport**:
The discipline a Facility or Court serves — football, padel/tennis, basketball, or swimming. UI term: ورزش.
_Avoid_: category, type

**Facility Search**:
The discovery surface where a User narrows Facilities by name, location, Sport, price, rating, and today's Availability. UI term: جستجوی مجموعه ورزشی.
_Avoid_: venue search, listing, filter page

**Booking**:
A User's reservation of a Facility for one or more consecutive Time Slots, moving through pending payment, confirmed, completed, cancelled, or expired states. Currently reserves a whole Facility rather than an individual Court. UI term: رزرو.
_Avoid_: order, ticket

### Assistant

**Assistant**:
Persu's conversational helper («آرنا»، دستیار هوشمند پرسو) that answers questions, searches Facilities and Availability, and assists with Bookings and payment.
_Avoid_: bot, agent, support chat

**Conversation**:
A single chat thread identified by a UUID (`session_id` on the wire) belonging either to an authenticated User or to a guest device (`x-device-id`). Distinct from an auth Session; resetting it deletes the thread and starts a new one.
_Avoid_: session, chat session, thread
