<p align="center">
  <img src="assets/images/app-icon.png" alt="MediCare+ App Logo" width="150" />
</p>

<h1 align="center">MediCare+</h1>

<p align="center">
  <strong>Your Health, Your Care.</strong>
</p>

<p align="center">
  A cross-platform personal healthcare management mobile application built with React Native, Expo, TypeScript, and Firebase to help patients organize medications, track adherence, log health metrics, manage appointments, and receive local reminders.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK_58-10B981?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React_Native-0.88.1-059669?style=flat-square&logo=react&logoColor=white" alt="React Native 0.88.1" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-10B981?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Backend-Firebase_BaaS-34D399?style=flat-square&logo=firebase&logoColor=064E3B" alt="Firebase BaaS" />
  <img src="https://img.shields.io/badge/License-MIT-ECFDF5?style=flat-square&labelColor=10B981&color=059669" alt="MIT License" />
</p>

---

## Table of Contents

- [About MediCare+](#about-medicare)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Android APK](#android-apk)
- [Security](#security)
- [Author](#author)
- [License](#license)

---

## About MediCare+

**MediCare+** is a personal healthcare management mobile application designed with a clean **light green and white** medical interface for everyday patient use.

- **The Problem:** Patients managing daily prescriptions often miss doses due to irregular dosing intervals, lose track of personal vitals over time, or struggle to keep upcoming doctor consultations organized in one place.
- **Who It Is For:** Individuals and patients who want a simple, private mobile companion to track daily medicines, health measurements, and clinic visits.
- **Main Purpose:** Bring together medication schedules, local reminders, adherence tracking, vital sign history charts, and appointment management inside one mobile app backed directly by Firebase.

---

## Key Features

- **Authentication & Patient Profile:**
  - Email and password registration, sign-in, email verification status refresh, and password reset requests via Firebase Authentication.
  - Persistent user sessions across app restarts using `AsyncStorage` and protected navigation routes.
  - Personal patient profile management (`users/{uid}`) including contact, emergency contact, blood group, and location details.
- **Medicine Management (CRUD) & Flexible Scheduling:**
  - Add, view, edit, search, filter (`Active` / `Inactive` / `All`), and delete medicines with atomic cleanup of linked dose logs.
  - Supports **Once Daily**, **Twice Daily**, **Three Times Daily**, **Four Times Daily**, and **As Needed (PRN)** schedules.
  - Supports **Custom Interval** scheduling (`1–24` hours anchored to a first dose time, continuing smoothly across midnight) and **Specific Times** (chronologically sorted, duplicate-free daily reminder times).
- **Dose Tracking & Adherence Calendar:**
  - Record scheduled doses as **Taken** or **Skipped**, with automatic overdue **Missed** detection after a **15-minute grace period**.
  - Recover automatically marked **Missed** doses for the current day as **Taken** (or **Skipped** via service transactions) without creating duplicate `doseLogs`.
  - Daily adherence percentage (`Taken / Total Due Scheduled Doses`) and an interactive monthly adherence calendar showing per-day breakdowns.
- **Local Medication Reminders:**
  - On-device scheduled Android notifications via Expo Notifications using a rolling 7-day window and a dedicated `medication-reminders` channel.
  - Automatically cancels and reschedules reminders when medicines are edited, disabled, deactivated, deleted, or when a user signs out.
- **Health Records & Visual Charts:**
  - Create, inspect, edit, filter, search, and delete records across five measurement types: **Blood Pressure** (Systolic/Diastolic `mmHg`), **Blood Glucose** (`mg/dL` / `mmol/L`), **Weight** (`kg`), **Heart Rate** (`BPM`), and **Body Temperature** (`°C` / `°F`).
  - Interactive trend charts supporting `7 Days`, `30 Days`, and `All` ranges using neutral, informational labels (not medical diagnoses).
- **Doctor Appointment Management & Reminders:**
  - Manage **Upcoming**, **Completed**, and **Cancelled** visits with validation, search, and a calendar view.
  - Schedules isolated local pre-visit reminders on a separate `appointment-reminders` channel without interfering with medicine alarms.
- **Home Dashboard & Data Isolation:**
  - Personalized time-of-day greeting, today's adherence and dose summary, upcoming visits, recent vitals, quick navigation actions, and a **PDF Health Reports — Coming Soon** notice.
  - Strict patient-level data isolation across Firestore documents and client state, resetting all user stores and scheduled reminders on sign-out.

---

## Technology Stack

| Layer | Technology | Installed Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Mobile Framework** | React Native | `0.88.1` | Cross-platform Android & iOS native UI |
| **App Platform** | Expo | `~58.1.0` | Managed workflow, native modules & Metro bundling |
| **Language** | TypeScript | `~6.0.3` | Static typing for services, stores & UI models |
| **Navigation** | Expo Router | `~58.0.33` | File-based stack and 5-tab navigation |
| **State Management** | Zustand | `^5.1.0` | Shared client stores for auth, meds, health & consults |
| **Authentication & DB** | Firebase JS SDK | `^13.4.0` | Firebase Authentication & Cloud Firestore (BaaS) |
| **Local Storage** | AsyncStorage | `2.2.0` | Auth session persistence & local notification ID maps |
| **Notifications** | Expo Notifications | `~58.1.10` | On-device local medicine and appointment reminders |
| **Build Service** | EAS Build | `eas.json` | Standalone Android APK packaging |

---

## Application Architecture

MediCare+ uses **Firebase as a Backend-as-a-Service (BaaS)** directly from the React Native Expo client. There is **no separate custom Node.js, Express, or Spring Boot backend server**.

- **Presentation Layer (`src/app/`, `src/components/`):** Expo Router handles onboarding, authentication screens, and the five bottom tabs (**Dashboard**, **Medicines**, **Health**, **Consults**, **Profile**) with a light-green and white theme.
- **State Layer (`src/stores/`):** Four Zustand stores (`authStore`, `medicationStore`, `healthStore`, `appointmentStore`) coordinate UI state, prevent stale async overwrites, and wipe user state on logout.
- **Service Layer (`src/services/`):** Encapsulates validation, schedule slot generation (`scheduleService`), adherence math (`adherenceService`), local notifications (`notificationService`), and Firestore queries/transactions (`doseLogService`, `medicationService`, `healthService`, `appointmentService`, `profileService`).
- **Cloud Layer (`firebase/`):** Firebase Authentication manages user identities while Cloud Firestore stores root collections (`users`, `medicines`, `doseLogs`, `healthRecords`, `appointments`) guarded by row-level Security Rules.

```mermaid
flowchart TD
    UI["MediCare+ Mobile UI<br/>(React Native + Expo Router + TypeScript)"]
    Z["Zustand Global Stores<br/>(auth, medication, health, appointment)"]
    S["Domain Services<br/>(schedule, adherence, doseLog, health, appointment)"]
    N["Expo Notifications + AsyncStorage<br/>(Local Medicine & Appointment Reminders)"]
    FA["Firebase Authentication<br/>(Email/Password Sessions)"]
    FS["Cloud Firestore + Security Rules<br/>(users, medicines, doseLogs, healthRecords, appointments)"]

    UI --> Z
    Z --> S
    S --> N
    S --> FA
    S --> FS
```

---

## Project Structure

```text
MediCare/
├── .github/
│   └── workflows/
│       └── publish-apk.yml        # GitHub Actions workflow to publish an EAS APK release
├── assets/
│   ├── expo.icon/                 # Expo icon assets
│   └── images/                    # App icons (app-icon.png), splash & tab assets
├── firebase/
│   ├── firestore.rules            # Owner-only Firestore security & validation rules
│   └── storage.rules              # Scaffolded Storage rules (Firebase Storage inactive)
├── src/
│   ├── app/                       # Expo Router screens and layouts
│   │   ├── (auth)/                # Login, registration & forgot password screens
│   │   ├── (tabs)/                # Home dashboard, medicines, health, consults & profile
│   │   ├── _layout.tsx            # Root layout, auth guards, foreground sync & notification taps
│   │   └── index.tsx              # Entry onboarding screen
│   ├── components/                # Common UI, auth, medicine, health & appointment components
│   ├── constants/                 # Light green/white theme tokens, localization & config
│   ├── hooks/                     # Theme and color-scheme hooks
│   ├── services/                  # Firebase SDK init, Firestore CRUD, scheduling & reminders
│   ├── stores/                    # Zustand state stores with reset & race-condition guards
│   └── types/                     # TypeScript interfaces and domain types
├── .env.example                   # Environment variable template (no secret values)
├── app.json                       # Expo & Android app manifest
├── eas.json                       # EAS Build profile configuration (APK)
├── firebase.json                  # Firebase CLI rules mapping
├── LICENSE                        # MIT License
└── package.json                   # Project dependencies and npm scripts
```

---

## Installation and Setup

### Prerequisites

- **Node.js** (v18 or newer) and **npm**
- **Expo Go** (for quick UI preview) or an **Android Emulator / Development Build**

### Local Setup Steps

1. **Clone the repository and navigate to the project folder:**
   ```bash
   git clone https://github.com/ANu-771/ITS2127-AMD-MediCare-App.git
   cd ITS2127-AMD-MediCare-App
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy the environment template and fill in your own values in `.env` (never commit `.env` to version control):
   ```bash
   cp .env.example .env
   ```
   See [.env.example](.env.example) for the required variable names.

4. **Start the Expo development server:**
   ```bash
   npx expo start
   ```
   You can also launch directly on a target platform:
   ```bash
   npx expo start --android
   npx expo start --ios
   npx expo start --web
   ```

---

## Android APK

There is currently no published downloadable APK link in this repository. Standalone Android APK builds will be published through **GitHub Releases** once generated.

- [eas.json](eas.json) configures the `production` profile with `"buildType": "apk"`.
- [.github/workflows/publish-apk.yml](.github/workflows/publish-apk.yml) handles uploading a completed EAS APK URL to a GitHub Release.
- To build the standalone production APK with EAS CLI:
  ```bash
  eas build --platform android --profile production
  ```

---

## Security

MediCare+ implements client and database safeguards tailored to personal healthcare tracking (while recognizing that no application can guarantee absolute security):

- **Firebase Authentication:** Authenticates each patient with a unique Firebase `uid` and persists sessions natively via `AsyncStorage`.
- **Owner-Only Firestore Security Rules:** Rules in [firebase/firestore.rules](firebase/firestore.rules) require `request.auth != null`, restrict `users/{userId}` to `request.auth.uid == userId`, restrict `medicines`, `doseLogs`, `healthRecords`, and `appointments` to `resource.data.userId == request.auth.uid`, enforce immutable `userId` and `createdAt` timestamps, and forbid storing `password` fields in Firestore.
- **Deterministic Dose IDs & Transactions:** Dose records use `{userId}__{medicineId}__{slot}` inside Firestore transactions (`runTransaction`) to validate ownership and prevent duplicate dose logs.
- **Route Guards & Logout Cleanup:** Unauthenticated users are redirected away from tab routes, store updates guard against account-switch async races (`activeUserId`), and signing out resets all Zustand domain stores and cancels scheduled local notifications for that user.

---

## Author

- **GitHub:** [ANu-771](https://github.com/ANu-771)
- **Repository:** [ITS2127-AMD-MediCare-App](https://github.com/ANu-771/ITS2127-AMD-MediCare-App)

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
