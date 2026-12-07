const Database = require("better-sqlite3");
const path = require("node:path");
const fs = require("node:fs");

const databasePath = process.env.EVENTSPHERE_DB_PATH || path.join(__dirname, "..", "data", "eventsphere.sqlite");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, date TEXT NOT NULL,
    startTime TEXT NOT NULL, endTime TEXT NOT NULL, attendees INTEGER NOT NULL DEFAULT 0,
    budget REAL NOT NULL DEFAULT 0, venueId TEXT, status TEXT NOT NULL DEFAULT 'Planned',
    description TEXT NOT NULL DEFAULT '', createdAt TEXT NOT NULL DEFAULT '2026-01-01T00:00:00.000Z'
  );
  CREATE TABLE IF NOT EXISTS venues (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, location TEXT NOT NULL, capacity INTEGER NOT NULL,
    availability TEXT NOT NULL DEFAULT 'Available', costPerDay REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, totalQuantity INTEGER NOT NULL,
    availableQuantity INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Available'
  );
  CREATE TABLE IF NOT EXISTS attendees (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, eventId TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General', ticketType TEXT NOT NULL DEFAULT 'Standard',
    status TEXT NOT NULL DEFAULT 'Pending', passCode TEXT NOT NULL UNIQUE,
    createdAt TEXT NOT NULL DEFAULT '2026-01-01T00:00:00.000Z',
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, contact TEXT NOT NULL,
    rating REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'Active', eventId TEXT,
    service TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', contractStatus TEXT NOT NULL DEFAULT 'Draft'
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY, ticketId TEXT NOT NULL UNIQUE, attendeeId TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'Confirmed', payload TEXT NOT NULL, createdAt TEXT NOT NULL,
    FOREIGN KEY(attendeeId) REFERENCES attendees(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS attendance_records (
    id TEXT PRIMARY KEY, attendeeId TEXT NOT NULL, eventId TEXT NOT NULL, ticketId TEXT NOT NULL,
    checkedInAt TEXT NOT NULL,
    FOREIGN KEY(attendeeId) REFERENCES attendees(id) ON DELETE CASCADE,
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS vendor_contracts (
    id TEXT PRIMARY KEY, vendorId TEXT NOT NULL UNIQUE, contractId TEXT NOT NULL UNIQUE,
    startDate TEXT NOT NULL, endDate TEXT NOT NULL, paymentTerms TEXT NOT NULL,
    documentSummary TEXT NOT NULL DEFAULT '',
    FOREIGN KEY(vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS vendor_assignments (
    id TEXT PRIMARY KEY, vendorId TEXT NOT NULL, eventId TEXT NOT NULL, service TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Assigned', amount REAL NOT NULL DEFAULT 0, updatedAt TEXT NOT NULL,
    UNIQUE(vendorId, eventId),
    FOREIGN KEY(vendorId) REFERENCES vendors(id) ON DELETE CASCADE,
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS vendor_messages (
    id TEXT PRIMARY KEY, vendorId TEXT NOT NULL, eventId TEXT, message TEXT NOT NULL,
    actor TEXT NOT NULL, createdAt TEXT NOT NULL,
    FOREIGN KEY(vendorId) REFERENCES vendors(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY, eventId TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL,
    amount REAL NOT NULL, date TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Approved',
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS sponsorships (
    id TEXT PRIMARY KEY, eventId TEXT NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL,
    category TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL DEFAULT 'Pending',
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS allocations (
    id TEXT PRIMARY KEY, eventId TEXT NOT NULL, resourceId TEXT NOT NULL, quantity INTEGER NOT NULL,
    FOREIGN KEY(eventId) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY(resourceId) REFERENCES resources(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, message TEXT NOT NULL, type TEXT NOT NULL,
    createdAt TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, createdAt TEXT NOT NULL,
    filters TEXT NOT NULL DEFAULT '{}'
  );
  CREATE TABLE IF NOT EXISTS team_members (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Active'
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY, entity TEXT NOT NULL, entityId TEXT NOT NULL,
    action TEXT NOT NULL, actor TEXT NOT NULL, details TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
`);
const eventColumns = new Set(db.prepare("PRAGMA table_info(events)").all().map((column) => column.name));
if (!eventColumns.has("createdAt")) db.exec("ALTER TABLE events ADD COLUMN createdAt TEXT NOT NULL DEFAULT '2026-01-01T00:00:00.000Z'");
const attendeeColumns = new Set(db.prepare("PRAGMA table_info(attendees)").all().map((column) => column.name));
if (!attendeeColumns.has("createdAt")) db.exec("ALTER TABLE attendees ADD COLUMN createdAt TEXT NOT NULL DEFAULT '2026-01-01T00:00:00.000Z'");
const vendorColumns = new Set(db.prepare("PRAGMA table_info(vendors)").all().map((column) => column.name));
if (!vendorColumns.has("contractStatus")) db.exec("ALTER TABLE vendors ADD COLUMN contractStatus TEXT NOT NULL DEFAULT 'Draft'");
if (!attendeeColumns.has("phone")) db.exec("ALTER TABLE attendees ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
const vendorExtraColumns = new Set(db.prepare("PRAGMA table_info(vendors)").all().map((column) => column.name));
if (!vendorExtraColumns.has("contactPerson")) db.exec("ALTER TABLE vendors ADD COLUMN contactPerson TEXT NOT NULL DEFAULT ''");
if (!vendorExtraColumns.has("phone")) db.exec("ALTER TABLE vendors ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
if (!vendorExtraColumns.has("address")) db.exec("ALTER TABLE vendors ADD COLUMN address TEXT NOT NULL DEFAULT ''");
if (!vendorExtraColumns.has("serviceCategories")) db.exec("ALTER TABLE vendors ADD COLUMN serviceCategories TEXT NOT NULL DEFAULT ''");
[
  ["evt-01", "2026-09-15T10:00:00.000Z"], ["evt-02", "2026-10-22T10:00:00.000Z"],
  ["evt-03", "2026-11-10T10:00:00.000Z"], ["evt-04", "2026-11-18T10:00:00.000Z"],
  ["evt-05", "2026-08-12T10:00:00.000Z"],
].forEach(([eventId, createdAt]) => db.prepare("UPDATE events SET createdAt=? WHERE id=? AND createdAt='2026-01-01T00:00:00.000Z'").run(createdAt, eventId));
[
  ["att-01", "2026-10-05T10:00:00.000Z"], ["att-02", "2026-11-27T10:00:00.000Z"],
  ["att-03", "2026-11-28T10:00:00.000Z"], ["att-04", "2026-11-13T10:00:00.000Z"],
  ["att-05", "2026-11-29T10:00:00.000Z"], ["att-06", "2026-11-28T10:00:00.000Z"],
].forEach(([attendeeId, createdAt]) => db.prepare("UPDATE attendees SET createdAt=? WHERE id=? AND createdAt='2026-01-01T00:00:00.000Z'").run(createdAt, attendeeId));
db.prepare("UPDATE events SET createdAt=? WHERE createdAt='2026-01-01T00:00:00.000Z'").run(new Date().toISOString());
db.prepare("UPDATE attendees SET createdAt=? WHERE createdAt='2026-01-01T00:00:00.000Z'").run(new Date().toISOString());

const count = db.prepare("SELECT COUNT(*) AS count FROM events").get().count;
if (!count) {
  const insertVenue = db.prepare("INSERT INTO venues VALUES (?, ?, ?, ?, ?, ?)");
  [
    ["ven-01", "The Glasshouse", "Bengaluru · Indiranagar", 450, "Available", 48000],
    ["ven-02", "Nandi Convention Hall", "Bengaluru · Whitefield", 1200, "Booked", 92000],
    ["ven-03", "Mango Tree Courtyard", "Bengaluru · Jayanagar", 180, "Available", 28000],
    ["ven-04", "The Foundry", "Bengaluru · Koramangala", 320, "Available", 36000],
    ["ven-05", "Cedar Pavilion", "Mysuru · Hebbal", 600, "Maintenance", 54000],
  ].forEach((row) => insertVenue.run(...row));

  const insertEvent = db.prepare("INSERT INTO events (id,name,type,date,startTime,endTime,attendees,budget,venueId,status,description,createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  [
    ["evt-01", "Founders & Future Summit", "Conference", "2026-12-08", "09:00", "17:00", 380, 1250000, "ven-01", "Confirmed", "A day of big ideas, bold founders and the next wave of Indian innovation.", "2026-09-15T10:00:00.000Z"],
    ["evt-02", "Gather: Design Workshop", "Workshop", "2026-12-12", "10:00", "16:00", 96, 285000, "ven-03", "Planned", "A hands-on studio day for people making a more thoughtful world.", "2026-10-22T10:00:00.000Z"],
    ["evt-03", "Monsoon Sessions", "Concert", "2026-12-19", "18:00", "22:00", 290, 760000, "ven-04", "Active", "An intimate live music evening in the heart of the city.", "2026-11-10T10:00:00.000Z"],
    ["evt-04", "People First Forum", "Corporate", "2027-01-15", "09:30", "15:30", 210, 540000, "ven-01", "Planned", "A gathering for people leaders rethinking the future of work.", "2026-11-18T10:00:00.000Z"],
    ["evt-05", "The Good Table", "Seminar", "2026-11-18", "11:00", "14:00", 140, 320000, "ven-04", "Completed", "A conversation on building a more resilient food system.", "2026-08-12T10:00:00.000Z"],
  ].forEach((row) => insertEvent.run(...row));

  const insertResource = db.prepare("INSERT INTO resources VALUES (?, ?, ?, ?, ?, ?)");
  [
    ["res-01", "Laser projectors", "Equipment", 24, 18, "Available"],
    ["res-02", "Wireless microphones", "Equipment", 40, 31, "Available"],
    ["res-03", "Event crew", "Staff", 65, 42, "Available"],
    ["res-04", "Shuttle vans", "Transport", 16, 11, "Available"],
    ["res-05", "Banquet chairs", "Furniture", 850, 620, "Available"],
    ["res-06", "Security team", "Staff", 30, 22, "Available"],
    ["res-07", "LED display panels", "Equipment", 12, 4, "Low stock"],
  ].forEach((row) => insertResource.run(...row));

  const insertAttendee = db.prepare("INSERT INTO attendees (id,name,email,eventId,category,ticketType,status,passCode,createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  [
    ["att-01", "Aarav Mehta", "aarav.mehta@example.in", "evt-01", "VIP", "All access", "Checked In", "ES-7F3A9D", "2026-10-05T10:00:00.000Z"],
    ["att-02", "Diya Rao", "diya.rao@example.in", "evt-01", "Speaker", "Speaker pass", "Pending", "ES-2C8B41", "2026-11-27T10:00:00.000Z"],
    ["att-03", "Kabir Shah", "kabir.shah@example.in", "evt-02", "General", "Workshop", "Pending", "ES-6D1A0F", "2026-11-28T10:00:00.000Z"],
    ["att-04", "Ira Kapoor", "ira.kapoor@example.in", "evt-03", "VIP", "Backstage", "Checked In", "ES-4E9B72", "2026-11-13T10:00:00.000Z"],
    ["att-05", "Vivaan Iyer", "vivaan.iyer@example.in", "evt-01", "General", "Standard", "Pending", "ES-9A2D65", "2026-11-29T10:00:00.000Z"],
    ["att-06", "Anaya Nair", "anaya.nair@example.in", "evt-02", "Guest", "Workshop", "Cancelled", "ES-3B7C10", "2026-11-28T10:00:00.000Z"],
  ].forEach((row) => insertAttendee.run(...row));

  const insertVendor = db.prepare("INSERT INTO vendors (id,name,category,contact,rating,status,eventId,service,notes,contractStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  [
    ["venr-01", "Mise en Place Co.", "Catering", "hello@miseenplace.in", 4.9, "Confirmed", "evt-01", "Plant-forward lunch & refreshments", "Exceptional seasonal menus; 3 years partnered.", "Signed"],
    ["venr-02", "Lumen AV Studio", "AV & Equipment", "studio@lumen.in", 4.7, "In progress", "evt-03", "Stage lighting and live sound", "Bring backup wireless receivers.", "Signed"],
    ["venr-03", "Good Ground Florals", "Decor", "studio@goodground.in", 4.8, "Confirmed", "evt-02", "Native seasonal arrangements", "Zero-foam design partner.", "Signed"],
    ["venr-04", "Cityloop Mobility", "Transport", "ops@cityloop.in", 4.5, "Pending", "evt-01", "Guest shuttle service", "Awaiting signed service schedule.", "Sent"],
  ].forEach((row) => insertVendor.run(...row));

  const insertExpense = db.prepare("INSERT INTO expenses VALUES (?, ?, ?, ?, ?, ?, ?)");
  [
    ["exp-01", "evt-01", "Venue", "Venue booking · deposit", 48000, "2026-10-25", "Approved"],
    ["exp-02", "evt-01", "Catering", "Tasting menu and guest lunch", 82500, "2026-11-03", "Approved"],
    ["exp-03", "evt-01", "Staffing", "Production crew advance", 38000, "2026-11-19", "Pending"],
    ["exp-04", "evt-02", "Equipment", "Workshop AV package", 22000, "2026-11-16", "Approved"],
    ["exp-05", "evt-03", "Marketing", "Campaign photography", 18500, "2026-11-21", "Pending"],
    ["exp-06", "evt-05", "Logistics", "Local delivery and setup", 14500, "2026-11-10", "Approved"],
  ].forEach((row) => insertExpense.run(...row));

  const insertSponsor = db.prepare("INSERT INTO sponsorships VALUES (?, ?, ?, ?, ?, ?, ?)");
  [
    ["spn-01", "evt-01", "Aster Labs", "partnerships@asterlabs.in", "Platinum", 350000, "Received"],
    ["spn-02", "evt-01", "Earthkind Collective", "hello@earthkind.in", "Community", 125000, "Received"],
    ["spn-03", "evt-02", "Paper Plane Studio", "team@paperplane.in", "In-kind", 45000, "Pending"],
    ["spn-04", "evt-03", "Sundown Brewing Co.", "events@sundown.in", "Gold", 180000, "Pending"],
  ].forEach((row) => insertSponsor.run(...row));

  const insertNotification = db.prepare("INSERT INTO notifications VALUES (?, ?, ?, ?, ?, ?)");
  [
    ["not-01", "Expense needs a decision", "Production crew advance · ₹38,000 is awaiting your approval.", "warning", "2026-11-29T08:45:00.000Z", 0],
    ["not-02", "Your next event is taking shape", "Founders & Future Summit is 9 days away. 3 vendor items need a check-in.", "event", "2026-11-29T07:20:00.000Z", 0],
    ["not-03", "New attendee registered", "Kabir Shah just reserved a place at Gather: Design Workshop.", "success", "2026-11-28T15:10:00.000Z", 1],
  ].forEach((row) => insertNotification.run(...row));

  const insertMember = db.prepare("INSERT INTO team_members VALUES (?, ?, ?, ?, ?)");
  [
    ["usr-01", "Sana Kapoor", "sana@studiosaffron.in", "Organizer", "Active"],
    ["usr-02", "Rohan Mehta", "rohan@studiosaffron.in", "Admin", "Active"],
    ["usr-03", "Mira Sen", "mira@studiosaffron.in", "Organizer", "Active"],
    ["usr-04", "Dev Patel", "dev@lumen.in", "Vendor", "Active"],
  ].forEach((row) => insertMember.run(...row));
  const insertSetting = db.prepare("INSERT INTO settings VALUES (?, ?)");
  [
    ["organizationName", "Studio Saffron"],
    ["timezone", "Asia/Kolkata"],
    ["defaultCurrency", "INR (₹)"],
    ["registrationNotifications", "Enabled"],
  ].forEach((row) => insertSetting.run(...row));
}

if (db.prepare("SELECT COUNT(*) AS count FROM team_members").get().count === 0) {
  const insertMember = db.prepare("INSERT INTO team_members VALUES (?, ?, ?, ?, ?)");
  [
    ["usr-01", "Sana Kapoor", "sana@studiosaffron.in", "Organizer", "Active"],
    ["usr-02", "Rohan Mehta", "rohan@studiosaffron.in", "Admin", "Active"],
    ["usr-03", "Mira Sen", "mira@studiosaffron.in", "Organizer", "Active"],
    ["usr-04", "Dev Patel", "dev@lumen.in", "Vendor", "Active"],
  ].forEach((row) => insertMember.run(...row));
}
if (db.prepare("SELECT COUNT(*) AS count FROM settings").get().count === 0) {
  const insertSetting = db.prepare("INSERT INTO settings VALUES (?, ?)");
  [
    ["organizationName", "Studio Saffron"],
    ["timezone", "Asia/Kolkata"],
    ["defaultCurrency", "INR (₹)"],
    ["registrationNotifications", "Enabled"],
  ].forEach((row) => insertSetting.run(...row));
}

if (db.prepare("SELECT COUNT(*) AS count FROM allocations").get().count === 0) {
  const insertAllocation = db.prepare("INSERT INTO allocations VALUES (?, ?, ?, ?)");
  [
    ["alc-01", "evt-01", "res-01", 4], ["alc-02", "evt-02", "res-01", 2],
    ["alc-03", "evt-01", "res-02", 5], ["alc-04", "evt-03", "res-02", 4],
    ["alc-05", "evt-01", "res-03", 10], ["alc-06", "evt-02", "res-03", 8], ["alc-07", "evt-03", "res-03", 5],
    ["alc-08", "evt-01", "res-04", 3], ["alc-09", "evt-03", "res-04", 2],
    ["alc-10", "evt-01", "res-05", 180], ["alc-11", "evt-02", "res-05", 50],
    ["alc-12", "evt-01", "res-06", 4], ["alc-13", "evt-03", "res-06", 4],
    ["alc-14", "evt-01", "res-07", 2], ["alc-15", "evt-03", "res-07", 6],
  ].forEach((row) => insertAllocation.run(...row));
}

const createTicket = db.prepare("INSERT OR IGNORE INTO tickets (id,ticketId,attendeeId,status,payload,createdAt) VALUES (?,?,?,?,?,?)");
db.prepare("SELECT id,status,createdAt FROM attendees ORDER BY rowid").all().forEach((attendee, index) => {
  const ticketId = `EVT${String(1001 + index).padStart(4, "0")}`;
  createTicket.run(`tkt-${String(index + 1).padStart(3, "0")}`, ticketId, attendee.id, attendee.status === "Cancelled" ? "Cancelled" : "Confirmed", `EVENTSPHERE:${ticketId}:${attendee.id}`, attendee.createdAt);
});
db.prepare("UPDATE attendees SET phone=CASE id WHEN 'att-01' THEN '+919876500101' WHEN 'att-02' THEN '+919876500102' WHEN 'att-03' THEN '+919876500103' WHEN 'att-04' THEN '+919876500104' WHEN 'att-05' THEN '+919876500105' WHEN 'att-06' THEN '+919876500106' ELSE phone END WHERE phone=''").run();
db.prepare("UPDATE vendors SET contactPerson=CASE id WHEN 'venr-01' THEN 'Mira Thomas' WHEN 'venr-02' THEN 'Arjun Nair' WHEN 'venr-03' THEN 'Nisha Rao' WHEN 'venr-04' THEN 'Karan Shah' ELSE contactPerson END,phone=CASE id WHEN 'venr-01' THEN '+919876510101' WHEN 'venr-02' THEN '+919876510102' WHEN 'venr-03' THEN '+919876510103' WHEN 'venr-04' THEN '+919876510104' ELSE phone END,address=CASE id WHEN 'venr-01' THEN 'Indiranagar, Bengaluru' WHEN 'venr-02' THEN 'Koramangala, Bengaluru' WHEN 'venr-03' THEN 'Jayanagar, Bengaluru' WHEN 'venr-04' THEN 'Whitefield, Bengaluru' ELSE address END WHERE contactPerson=''").run();
db.prepare("UPDATE vendors SET serviceCategories=category WHERE serviceCategories=''").run();
const insertAttendance = db.prepare("INSERT OR IGNORE INTO attendance_records (id,attendeeId,eventId,ticketId,checkedInAt) SELECT ?,a.id,a.eventId,t.ticketId,? FROM attendees a JOIN tickets t ON t.attendeeId=a.id WHERE a.id=? AND a.status='Checked In'");
[
  ["att-01", "2026-12-08T03:12:00.000Z"],
  ["att-04", "2026-12-19T12:31:00.000Z"],
].forEach(([attendeeId, checkedInAt], index) => insertAttendance.run(`atr-seed-${index + 1}`, checkedInAt, attendeeId));
const addContract = db.prepare("INSERT OR IGNORE INTO vendor_contracts (id,vendorId,contractId,startDate,endDate,paymentTerms,documentSummary) VALUES (?,?,?,?,?,?,?)");
[
  ["venr-01", "CNT-2026-014", "2026-01-01", "2026-12-18", "40% advance; balance within 7 days of service.", "Seasonal catering agreement · 180 covers · vegetarian menu."],
  ["venr-02", "CNT-2026-021", "2026-03-01", "2027-03-01", "50% advance; balance on completion.", "Stage lighting and live sound, including backup wireless receivers."],
  ["venr-03", "CNT-2026-027", "2026-06-01", "2027-06-01", "Net 15 from invoice.", "Native seasonal arrangements; foam-free design."],
].forEach(([vendorId, contractId, startDate, endDate, paymentTerms, documentSummary], index) => addContract.run(`vct-seed-${index + 1}`, vendorId, contractId, startDate, endDate, paymentTerms, documentSummary));
const addAssignment = db.prepare("INSERT OR IGNORE INTO vendor_assignments (id,vendorId,eventId,service,status,amount,updatedAt) VALUES (?,?,?,?,?,?,?)");
[
  ["venr-01", "evt-01", "Plant-forward lunch & refreshments", "Assigned", 82500],
  ["venr-02", "evt-03", "Stage lighting and live sound", "In Progress", 64000],
  ["venr-03", "evt-02", "Native seasonal arrangements", "Assigned", 18000],
  ["venr-04", "evt-01", "Guest shuttle service", "Assigned", 32000],
].forEach(([vendorId, eventId, service, status, amount], index) => addAssignment.run(`vas-seed-${index + 1}`, vendorId, eventId, service, status, amount, "2026-11-29T10:00:00.000Z"));

module.exports = db;
