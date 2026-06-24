# DICT E-Certificate Delivery System

An automated, smart, and secure local web application for Department of Information and Communications Technology (DICT) officers to send training completion certificates in bulk.

## Features

- **SMTP Configuration**: Securely enter and test your outgoing mail server details (Gmail/Google Workspace, Office 365, or custom government relays).
- **CSV Reference Parser**: Import your participants list. Automatically identifies name and email columns.
- **Smart Certificate Fuzzy Matcher**: Automatically maps uploaded certificate PDFs to participants' names using a text similarity algorithm.
- **Professional Templates & Designer**: Choose from pre-configured email designs, add custom placeholders (`{{fullname}}`, `{{training_name}}`), and preview live simulations.
- **Controlled Sending Loop**: Real-time progress bar, pause/resume/cancel controls, log consoles, and sending intervals (throttling) to prevent SMTP rate-limiting.

---

## How to Start the System

The system is already configured and running on your system! 

To launch the system at any time:
1. Open a terminal/command prompt in this folder.
2. Run the command:
   ```bash
   npm start
   ```
3. Open your browser and navigate to:
   **[http://localhost:3000](http://localhost:3000)**

---

## Testing with Sample Mock Data

We generated mock testing files inside the folder so you can test it immediately:

1. **SMTP Configuration**: Configure your mail credentials in **Step 1** (e.g. Gmail App Password) and save it.
2. **File Imports**:
   - For the **CSV file**, browse or drag and drop **`sample_participants.csv`** (found in the root directory).
   - For the **Certificates folder**, click browse, select the **`sample_certificates`** directory (found in the root directory), and accept the browser upload warning.
3. **Verify Matches**: Go to **Step 3** and inspect the mapped entries. Juan Dela Cruz, Maria Clara Santos, John Smith, and Jane Doe will be matched. Select `Unmatched Cert Officer.pdf` manually for the unmatched row.
4. **Select a Template**: In **Step 4**, choose **DICT Official Blue (Recommended)**, type a training name, and check the live email previews.
5. **Run campaign**: Go to **Step 5**, set an interval (e.g., 2 seconds), and click **Start Sending**.
