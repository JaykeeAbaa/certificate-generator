const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Configure Multer to store uploaded certificate in memory (no disk footprint)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit per certificate file
});

const DATA_DIR = path.join(__dirname, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const TEMPLATES_FILE = path.join(DATA_DIR, 'templates.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to read configuration
function readConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const data = fs.readFileSync(CONFIG_FILE, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      console.error('Error reading config file:', e);
    }
  }
  return {};
}

// Helper to save configuration
function saveConfig(config) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('Error saving config file:', e);
    return false;
  }
}

// Endpoint to get SMTP configuration (masks password for safety)
app.get('/api/config', (req, res) => {
  const config = readConfig();
  // Mask password when sending to UI unless requested
  const safeConfig = { ...config };
  if (safeConfig.smtpPass) {
    safeConfig.hasPassword = true;
    // Don't send the password back to UI, keep it secure
    delete safeConfig.smtpPass;
  } else {
    safeConfig.hasPassword = false;
  }
  res.json(safeConfig);
});

// Endpoint to save SMTP configuration
app.post('/api/config', (req, res) => {
  const newConfig = req.body;
  const existingConfig = readConfig();

  // If password is sent as empty or masked '********', keep existing password
  if (!newConfig.smtpPass || newConfig.smtpPass === '********') {
    newConfig.smtpPass = existingConfig.smtpPass || '';
  }

  if (saveConfig(newConfig)) {
    res.json({ success: true, message: 'Configuration saved successfully' });
  } else {
    res.status(500).json({ success: false, error: 'Failed to save configuration' });
  }
});

// Endpoint to get email templates
app.get('/api/templates', (req, res) => {
  if (fs.existsSync(TEMPLATES_FILE)) {
    try {
      const data = fs.readFileSync(TEMPLATES_FILE, 'utf8');
      return res.json(JSON.parse(data));
    } catch (e) {
      return res.status(500).json({ error: 'Failed to parse templates file' });
    }
  }
  res.json([]);
});

// Endpoint to save templates
app.post('/api/templates', (req, res) => {
  try {
    const templates = req.body;
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(templates, null, 2), 'utf8');
    res.json({ success: true, message: 'Templates saved successfully' });
  } catch (e) {
    res.status(500).json({ success: false, error: 'Failed to save templates' });
  }
});

// Helper to create Nodemailer transporter from configuration
function createTransporter(config) {
  const isSecure = config.smtpSecure === 'ssl' || config.smtpSecure === true || config.smtpPort == 465;
  
  const transportOpts = {
    host: config.smtpHost,
    port: parseInt(config.smtpPort, 10) || 587,
    secure: isSecure,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass
    },
    // DICT/gov.ph mail servers might use self-signed certificates or require specific TLS options
    tls: {
      rejectUnauthorized: false // Avoid certificate validation failures on local/intranet relays
    }
  };

  return nodemailer.createTransport(transportOpts);
}

// Endpoint to test SMTP connection
app.post('/api/test-smtp', async (req, res) => {
  const testConfig = req.body;
  const existingConfig = readConfig();

  // If password is masked, use the saved password
  if (!testConfig.smtpPass || testConfig.smtpPass === '********') {
    testConfig.smtpPass = existingConfig.smtpPass || '';
  }

  if (!testConfig.smtpHost || !testConfig.smtpUser) {
    return res.status(400).json({ success: false, error: 'Missing SMTP Host or Username' });
  }

  try {
    const transporter = createTransporter(testConfig);
    await transporter.verify();
    res.json({ success: true, message: 'SMTP connection established and verified successfully!' });
  } catch (error) {
    console.error('SMTP Verification Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'SMTP verification failed. Please check your credentials and server details.'
    });
  }
});

// Endpoint to send a single certificate email (multipart/form-data)
app.post('/api/send-email', upload.single('file'), async (req, res) => {
  try {
    const { to, subject, html } = req.body;
    let smtpConfig;

    // Parse SMTP configuration from payload or fallback to saved config
    if (req.body.smtpConfig) {
      smtpConfig = JSON.parse(req.body.smtpConfig);
      const existingConfig = readConfig();
      if (!smtpConfig.smtpPass || smtpConfig.smtpPass === '********') {
        smtpConfig.smtpPass = existingConfig.smtpPass || '';
      }
    } else {
      smtpConfig = readConfig();
    }

    if (!smtpConfig.smtpHost || !smtpConfig.smtpUser || !smtpConfig.smtpPass) {
      return res.status(400).json({ success: false, error: 'SMTP configuration is incomplete.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Certificate file attachment is missing.' });
    }

    const transporter = createTransporter(smtpConfig);

    // Build the mail options
    const fromHeader = smtpConfig.fromName 
      ? `"${smtpConfig.fromName}" <${smtpConfig.fromEmail || smtpConfig.smtpUser}>`
      : smtpConfig.smtpUser;

    const mailOptions = {
      from: fromHeader,
      to: to,
      subject: subject,
      html: html,
      attachments: [
        {
          filename: req.file.originalname,
          content: req.file.buffer
        }
      ]
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email successfully sent to ${to}. Message ID: ${info.messageId}`);
    res.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('Email Sending Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send email. Check SMTP logs.'
    });
  }
});

// Start the Express Server
app.listen(PORT, () => {
  console.log(`==================================================================`);
  console.log(` DICT E-Certificate Delivery System is running!`);
  console.log(` Local URL: http://localhost:${PORT}`);
  console.log(`==================================================================`);
});
