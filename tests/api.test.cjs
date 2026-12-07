const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { createServer } = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

let server;
let baseUrl;
let tempDirectory;

async function unusedPort() {
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const address = listener.address();
  const port = address.port;
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function request(pathname, { method = "GET", body, role = "Organizer" } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Demo-Role": role },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? undefined : await response.json();
  return { status: response.status, data };
}

test.before(async () => {
  const port = await unusedPort();
  tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "eventsphere-test-"));
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [path.join(__dirname, "..", "server", "index.cjs")], {
    env: { ...process.env, PORT: String(port), EVENTSPHERE_DB_PATH: path.join(tempDirectory, "test.sqlite") },
    stdio: "ignore",
  });
  const started = Date.now();
  while (Date.now() - started < 10000) {
    if (server.exitCode !== null) throw new Error(`Test API exited early (${server.exitCode}).`);
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch { /* Wait for the local test server to bind its port. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Test API did not become ready.");
});

test.after(async () => {
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, "exit");
  }
  if (tempDirectory) fs.rmSync(tempDirectory, { recursive: true, force: true });
});

test("event API blocks capacity violations and overlapping venue bookings", async () => {
  const tooLarge = await request("/api/events", { method: "POST", body: { name: "Capacity check", type: "Workshop", date: "2027-02-01", startTime: "10:00", endTime: "12:00", attendees: 181, budget: 10000, venueId: "ven-03" } });
  assert.equal(tooLarge.status, 400);
  assert.equal(tooLarge.data.error, "Selected venue does not have sufficient capacity.");

  const overlap = await request("/api/events", { method: "POST", body: { name: "Overlapping event", type: "Seminar", date: "2026-12-08", startTime: "11:00", endTime: "14:00", attendees: 100, budget: 50000, venueId: "ven-01" } });
  assert.equal(overlap.status, 409);

  const availableSlot = await request("/api/events", { method: "POST", body: { name: "Later event", type: "Seminar", date: "2026-12-08", startTime: "18:00", endTime: "20:00", attendees: 100, budget: 50000, venueId: "ven-01" } });
  assert.equal(availableSlot.status, 201);
  assert.equal((await request(`/api/events/${availableSlot.data.id}`, { method: "DELETE" })).status, 204);
});

test("attendee receives a unique pass and can check in", async () => {
  const created = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Test Guest", email: "guest@example.in", phone: "+919999111222", eventId: "evt-02", category: "General", ticketType: "Workshop" } });
  assert.equal(created.status, 201);
  assert.match(created.data.passCode, /^ES-[A-F0-9]{6}$/);
  assert.equal(created.data.status, "Pending");

  const checkedIn = await request(`/api/attendees/${created.data.id}/check-in`, { method: "PATCH", role: "Attendee" });
  assert.equal(checkedIn.status, 200);
  assert.equal(checkedIn.data.status, "Checked In");
  assert.equal((await request(`/api/attendees/${created.data.id}`, { method: "DELETE" })).status, 204);
});

test("registration validates input, prevents duplicate contact details and issues verifiable tickets", async () => {
  const invalid = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Invalid Guest", email: "not-an-email", phone: "12", eventId: "evt-04" } });
  assert.equal(invalid.status, 400);
  const missingCategory = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Missing Category", email: "category@example.in", phone: "+919999111300", eventId: "evt-04" } });
  assert.equal(missingCategory.status, 400);

  const created = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Ticket Guest", email: "ticket.guest@example.in", phone: "+919999111333", eventId: "evt-04", category: "Volunteer" } });
  assert.equal(created.status, 201);
  assert.match(created.data.ticketId, /^EVT\d+$/);
  assert.equal((await request(`/api/tickets/verify?ticketId=${created.data.ticketId}`)).data.status, "valid");

  const duplicateEmail = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Repeat Guest", email: "TICKET.GUEST@example.in", phone: "+919999111334", eventId: "evt-04", category: "General" } });
  assert.equal(duplicateEmail.status, 409);
  assert.equal(duplicateEmail.data.error, "This email is already registered for the selected event.");

  const duplicatePhone = await request("/api/attendees", { method: "POST", role: "Attendee", body: { name: "Repeat Guest", email: "other.guest@example.in", phone: "+91 99991 11333", eventId: "evt-04", category: "General" } });
  assert.equal(duplicatePhone.status, 409);

  const checkedIn = await request("/api/attendance/checkin", { method: "POST", role: "Attendee", body: { ticketId: created.data.ticketId } });
  assert.equal(checkedIn.status, 201);
  assert.equal(checkedIn.data.message, "Check-in Successful");
  const duplicateCheckIn = await request("/api/attendance/checkin", { method: "POST", role: "Attendee", body: { ticketId: created.data.ticketId } });
  assert.equal(duplicateCheckIn.status, 409);
  assert.equal(duplicateCheckIn.data.error, "Already Checked In");
  assert.ok(duplicateCheckIn.data.checkedInAt);

  assert.equal((await request(`/api/attendees/${created.data.id}/cancel`, { method: "PATCH" })).status, 200);
  assert.equal((await request(`/api/tickets/verify?ticketId=${created.data.ticketId}`)).data.status, "cancelled");
  const cancelledCheckIn = await request("/api/attendance/checkin", { method: "POST", role: "Attendee", body: { ticketId: created.data.ticketId } });
  assert.equal(cancelledCheckIn.status, 409);
  assert.match(cancelledCheckIn.data.error, /Cancelled/);
});

test("vendor assignment enforces event budget and stores vendor contract details", async () => {
  const contract = await request("/api/vendors/contracts", { method: "POST", body: { vendorId: "venr-04", contractId: "CNT-TEST-100", startDate: "2026-11-30", endDate: "2027-01-30", paymentTerms: "Net 15", documentSummary: "Transport service agreement" } });
  assert.equal(contract.status, 201);
  assert.ok((await request("/api/vendors/contracts")).data.some((item) => item.contractId === "CNT-TEST-100"));

  const assignment = await request("/api/vendors/assign", { method: "POST", body: { vendorId: "venr-04", eventId: "evt-04", service: "Guest transfers", amount: 12000 } });
  assert.equal(assignment.status, 201);
  assert.equal((await request(`/api/vendors/assign/${assignment.data.id}`, { method: "PUT", body: { status: "In Progress" } })).data.status, "In Progress");
  assert.ok((await request("/api/notifications")).data.some((item) => item.title === "Vendor assigned to event"));
  const overBudget = await request("/api/vendors/assign", { method: "POST", body: { vendorId: "venr-03", eventId: "evt-04", service: "Excessive service", amount: 600000 } });
  assert.equal(overBudget.status, 409);

  const overlapEvent = await request("/api/events", { method: "POST", body: { name: "Vendor availability check", type: "Workshop", date: "2026-12-08", startTime: "10:00", endTime: "12:00", attendees: 10, budget: 50000 } });
  assert.equal(overlapEvent.status, 201);
  const unavailable = await request("/api/vendors/assign", { method: "POST", body: { vendorId: "venr-01", eventId: overlapEvent.data.id, service: "Catering", amount: 1000 } });
  assert.equal(unavailable.status, 409);
  assert.equal((await request(`/api/events/${overlapEvent.data.id}`, { method: "DELETE" })).status, 204);
});

test("resource allocations update inventory and role restrictions are enforced", async () => {
  const before = (await request("/api/resources")).data.find((item) => item.id === "res-01");
  const allocation = await request("/api/allocations", { method: "POST", body: { eventId: "evt-01", resourceId: "res-01", quantity: 2 } });
  assert.equal(allocation.status, 201);
  const after = (await request("/api/resources")).data.find((item) => item.id === "res-01");
  assert.equal(after.availableQuantity, before.availableQuantity - 2);
  assert.equal((await request(`/api/allocations/${allocation.data.id}`, { method: "DELETE" })).status, 204);

  const denied = await request("/api/events", { method: "POST", role: "Vendor", body: { name: "Not allowed", type: "Workshop", date: "2027-02-01", startTime: "10:00", endTime: "12:00", attendees: 10, budget: 1000 } });
  assert.equal(denied.status, 403);
});

test("admin access, budget summaries and approval audit history are persisted", async () => {
  const anonymous = await fetch(`${baseUrl}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Anonymous event" }) });
  assert.equal(anonymous.status, 401);
  assert.equal((await request("/api/admin/users", { role: "Organizer" })).status, 403);
  const users = await request("/api/admin/users", { role: "Admin" });
  assert.equal(users.status, 200);
  assert.ok(users.data.length >= 4);

  const invite = await request("/api/admin/users", { method: "POST", role: "Admin", body: { name: "New teammate", email: "new@example.in", role: "Organizer" } });
  assert.equal(invite.status, 201);
  assert.equal(invite.data.status, "Invited");

  const budget = await request("/api/budgets");
  const summit = budget.data.find((item) => item.eventId === "evt-01");
  assert.equal(summit.totalExpenses, 130500);
  assert.equal(summit.pendingExpenses, 38000);
  assert.equal(summit.sponsorshipRevenue, 475000);

  const decision = await request("/api/expenses/exp-03/decision", { method: "PATCH", body: { status: "Approved" } });
  assert.equal(decision.status, 200);
  const audit = await request("/api/audit?entity=expense");
  assert.equal(audit.data[0].action, "Approved");
  assert.equal(audit.data[0].actor, "Organizer");

  const benchmark = await request("/api/system/tests/run");
  assert.equal(benchmark.data.loadTest.simulatedRegistrations, 10000);
  assert.equal(benchmark.data.loadTest.accepted, 10000);
});
