# 🎟️ Event Check-In System (Ultimate Edition)

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)

A comprehensive, real-time event management and check-in platform designed for college tech clubs, symposiums, and professional events. It replaces manual spreadsheets with a secure, highly scalable QR-code based entry system, a live analytics dashboard, and AI-powered insights.

---

## ✨ In-Depth Feature Breakdown

This platform is packed with production-ready features designed to handle real-world event logistics seamlessly. Nothing has been overlooked—from edge-case internet failures to forgotten passwords.

### 🔐 1. Robust Authentication & Security System
- **Role-Based Access Control (RBAC)**: Distinct, isolated experiences for **Organizers** (event management) and **Attendees** (event discovery and ticketing).
- **Edge Middleware Protection**: Next.js Edge Middleware intercepts routing to ensure users cannot access unauthorized pages (e.g., attendees cannot access the organizer dashboard).
- **Secure Password Reset**: Integrated with `nodemailer` to send 6-digit One-Time Passwords (OTPs) directly to user emails for secure password recovery.
- **JWT & Bcrypt**: Stateless, fast authentication using JSON Web Tokens (JWT) stored securely, with all passwords hashed via bcrypt.

### 🏢 2. Organizer Tools & Live Dashboard
- **Event Lifecycle Management**: Create, Read, Update, and Delete events. Organizers can define capacities, set dates/times, and add promotional banner images.
- **Real-Time Analytics Engine**: The dashboard is powered by a custom **Socket.io WebSockets server**. As attendees are scanned in at the door, the dashboard updates *instantly* without refreshing the page. Organizers can watch the occupancy rate climb in real-time.
- **CSV Data Export**: One-click download of the entire attendee roster (including check-in timestamps) to a CSV file for post-event reporting and auditing.

### 📷 3. Advanced Check-In & Scanning Suite
The scanning system is designed to be bulletproof at the registration desk.
- **Integrated QR Scanner**: Uses `html5-qrcode` to turn any smartphone, tablet, or laptop webcam into a lightning-fast barcode scanner.
- **Duplicate Scan Prevention**: If an attendee tries to use a screenshot of a friend's ticket, the system immediately recognizes the ticket has already been used and flashes a red rejection warning to the staff.
- **📶 Offline-First Resilience (Critical Feature)**: Event Wi-Fi is notoriously unreliable. **If the internet drops, scanning doesn't stop.** 
  - Scans are placed into an offline queue using browser `localStorage`. 
  - Staff see a yellow warning banner indicating the system is offline and displaying the number of pending scans. 
  - The moment the connection is restored, the system automatically flushes the queue, syncing all check-ins to the database and live dashboard seamlessly.
- **📝 Manual Check-In Fallback**: If an attendee's phone dies or they lose their QR code, staff can switch to the Manual Check-In tab, search the database by Name or Email, and check them in with a toggle switch.

### 🤖 4. AI-Powered Event Assistant (Gemini)
- **Context-Aware Analytics**: Embedded directly into the event dashboard is a chat interface powered by **Google Gemini AI**.
- **Data Injection**: The system securely injects the live event statistics (capacity, current check-ins, remaining tickets) into the AI's context window.
- **Natural Language Insights**: Organizers can ask complex questions like:
  - *"We are at 80% capacity, should we open the overflow seating?"*
  - *"Write a quick announcement thanking the 150 people who have arrived so far."*
  - The AI responds intelligently based on the *exact live data* of the event.

### 🎫 5. Attendee Ticketing Experience
- **Discovery Catalog**: A clean, responsive UI for attendees to browse upcoming events and view details.
- **Frictionless Registration**: Attendees can register with a single click (includes a mock payment integration flow for paid events).
- **Dynamic Digital Tickets**: Once registered, attendees receive a unique, cryptographic QR code ticket in their portal.
- **Live Ticket Updates**: While waiting in line, the moment their ticket is scanned by staff, the digital ticket on their own phone screen dynamically updates to show a green "Checked In" status.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend**: Next.js API Routes, Node.js.
- **Real-time Engine**: Socket.io (Custom standalone server integrated alongside Next.js).
- **Database**: MongoDB (Mongoose ODM).
- **AI Integration**: Google Generative AI (Gemini Flash).
- **Tooling**: TypeScript, Prettier, ESLint, Puppeteer (for automated E2E screenshot generation).

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- MongoDB (Local or Atlas URI)
- A Gmail account with 2FA and an App Password (for OTP emails)
- A Google Gemini API Key (for the AI Assistant)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd MIC
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory and add the following variables:
```env
# MongoDB Connection
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/event-db

# JWT Secret for Authentication
JWT_SECRET=your_super_secret_jwt_key_here

# Nodemailer Configuration (Use an App Password, NOT your standard password)
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_google_app_password

# Gemini AI API Key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Run the Development Server
This project uses `concurrently` to run both the Next.js frontend and the Socket.io server simultaneously.

```bash
npm run dev
```

- The Next.js app will be running at `http://localhost:3000`
- The Socket.io server will run concurrently on port `3001`

---

## 📖 Detailed Step-by-Step User Workflow

### For Organizers:
1. **Sign Up / Login**: Register as an organizer.
2. **Create Event**: Click "+ Create Event" to set up a new event with a name, date, time, and capacity.
3. **Manage Event**: Click "Manage" on the dashboard to enter the Live Event Dashboard.
4. **Scan Tickets**: Click the "Scan QR" button to open the camera scanner. Point it at attendee screens.
5. **Handle Disconnections**: Continue scanning even if Wi-Fi drops; watch the yellow offline banner sync automatically when reconnected.
6. **Manual Check-In**: Click "Manual Check-In" to search for attendees without QR codes.
7. **Monitor Analytics**: Watch the progress bar and check-in stats update in real-time as people enter.
8. **Ask AI**: Use the "Ask Event Assistant" box to analyze the flow of attendees.
9. **Export**: Export the final attendee list to a CSV file for post-event reporting.

### For Attendees:
1. **Sign Up / Login**: Register as an attendee.
2. **Browse Events**: View upcoming events in the catalog.
3. **Register**: Click on an event and complete the registration (mock payment flow included).
4. **Access Ticket**: Go to "My Registrations" to view the digital QR ticket.
5. **Entry**: Present the QR code to the organizer at the venue door. Once scanned, the ticket on your phone will dynamically update to show a "Checked In" status.

---

## 📂 Project Structure

- `/src/app` - Next.js App Router pages and API endpoints.
  - `/api` - Backend REST endpoints (Auth, Events, Registrations, Gemini AI).
  - `/organizer` - Protected routes for event creators.
  - `/attendee` - Protected routes for event guests.
- `/src/components` - Reusable React components (Navbar, EventForm, Modals).
- `/src/models` - Mongoose database schemas (User, Event, Registration).
- `/src/middleware.ts` - Edge middleware for route protection and JWT verification.
- `/socket-server` - Standalone Node.js WebSockets server for real-time dashboard updates.
- `/scripts` - Automation scripts for database seeding and E2E PDF generation using Puppeteer.

---

## 🎨 Screenshots & PDF Submission
A comprehensive PDF showcasing the complete system architecture, technical decisions, and UI screens can be generated automatically via the included Puppeteer automation script:
```bash
npm run capture-screenshots # (Custom script available in /scripts)
```

---

Built with ❤️ for seamless, un-interruptable event management.
