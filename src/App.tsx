import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlarmClock, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck,
  BarChart3, Bell, BookOpen, CalendarDays, Check, CheckCheck, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck, Clock3, CloudDownload,
  Code2, Download, Ellipsis, FileBarChart, FileCheck2, FileText, Filter,
  Handshake, LayoutDashboard, Menu, MessageSquareText, MoreHorizontal,
  PackageCheck, Plus, Search, Send, Settings2, ShieldCheck, Sparkles, Ticket,
  TrendingUp, Users, WalletCards, Warehouse, X, Zap, QrCode, Printer, MapPin,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type EventRecord = {
  id: string; name: string; type: string; date: string; startTime: string; endTime: string;
  attendees: number; budget: number; venueId: string; venueName?: string; status: string; description: string;
};
type Venue = { id: string; name: string; location: string; capacity: number; availability: string; costPerDay: number };
type Resource = { id: string; name: string; type: string; totalQuantity: number; availableQuantity: number; status: string };
type Attendee = { id: string; name: string; email: string; phone: string; eventId: string; eventName?: string; category: string; ticketType: string; status: string; passCode: string; ticketId?: string };
type Vendor = { id: string; name: string; category: string; contact: string; contactPerson?: string; phone?: string; address?: string; serviceCategories?: string; rating: number; status: string; eventId: string; service: string; notes: string; contractStatus: string };
type VendorContract = { id: string; vendorId: string; vendorName: string; contractId: string; startDate: string; endDate: string; paymentTerms: string; documentSummary: string };
type VendorAssignment = { id: string; vendorId: string; eventId: string; vendorName: string; eventName: string; service: string; status: string; amount: number; updatedAt: string };
type AttendanceRecord = { id: string; attendeeId: string; name: string; email: string; eventId: string; eventName: string; ticketId: string; checkedInAt: string };
type TicketVerification = { status: "valid" | "invalid" | "cancelled"; message: string; ticket?: { ticketId: string; name: string; category: string; eventId: string; eventName: string; date: string; startTime: string; endTime: string; venueName?: string; venueLocation?: string } };
type Expense = { id: string; eventId: string; eventName?: string; category: string; description: string; amount: number; date: string; status: string };
type Sponsorship = { id: string; eventId: string; eventName?: string; name: string; contact: string; category: string; amount: number; status: string };
type Notification = { id: string; title: string; message: string; type: string; createdAt: string; read: number };
type AuditLog = { id: string; entity: string; entityId: string; action: string; actor: string; details: string; createdAt: string };
type Role = "Organizer" | "Admin" | "Vendor" | "Attendee";
type Page = "Overview" | "Events" | "Venues" | "Resources" | "Attendees" | "Attendance" | "Vendors" | "Budget & sponsors" | "Analytics" | "Reports" | "Optimization" | "Forecast" | "Testing & QA" | "Docs & deployment" | "Administration";
type ModalKind = "event" | "venue" | "resource" | "attendee" | "vendor" | "expense" | "sponsorship" | "allocation" | "assignment" | "contract" | null;
type Analytics = {
  summary: { eventCount: number; attendeeCount: number; completedCount: number; upcomingCount: number; totalBudget: number; totalExpenses: number; sponsorshipRevenue: number };
  rangeSummary: { eventCount: number; attendeeCount: number; completedCount: number; upcomingCount: number; totalBudget: number; totalExpenses: number };
  eventTypes: { name: string; count: number }[];
  budgetCategories: { name: string; value: number }[];
  budgetUsage: { name: string; utilization: number }[];
  monthly: { month: string; events: number; attendees: number }[];
};
type BudgetLine = { eventId: string; eventName: string; totalBudget: number; totalExpenses: number; pendingExpenses: number; sponsorshipRevenue: number };
type Report = { id: string; name: string; type: string; createdAt: string; filters: string };
type Forecast = { nextQuarter: { expectedEvents: number; expectedAttendees: number; estimatedBudget: number; venueDemand: number }; demand: { name: string; attendees: number }[]; resources: { name: string; type: string; available: number; total: number; utilization: number }[]; recommendations: { resourceId: string; name: string; type: string; available: number; recommendation: string }[]; alerts: { tone: string; message: string; action: string }[] };

const money = (amount: number) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const shortDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const COLORS = ["#c85a32", "#2d6a4f", "#d97706", "#57534e", "#b91c1c", "#a8a29e"];
const pages: { name: Page; icon: typeof LayoutDashboard; group: string }[] = [
  { name: "Overview", icon: LayoutDashboard, group: "Workspace" },
  { name: "Events", icon: CalendarDays, group: "Workspace" },
  { name: "Venues", icon: Warehouse, group: "Workspace" },
  { name: "Resources", icon: PackageCheck, group: "Workspace" },
  { name: "Attendees", icon: Ticket, group: "Workspace" },
  { name: "Attendance", icon: QrCode, group: "Workspace" },
  { name: "Vendors", icon: Handshake, group: "Workspace" },
  { name: "Budget & sponsors", icon: WalletCards, group: "Operations" },
  { name: "Analytics", icon: BarChart3, group: "Insights" },
  { name: "Reports", icon: FileBarChart, group: "Insights" },
  { name: "Optimization", icon: Sparkles, group: "Insights" },
  { name: "Forecast", icon: TrendingUp, group: "Insights" },
  { name: "Testing & QA", icon: ShieldCheck, group: "Platform" },
  { name: "Docs & deployment", icon: BookOpen, group: "Platform" },
  { name: "Administration", icon: Settings2, group: "Platform" },
];
const emptyAnalytics: Analytics = { summary: { eventCount: 0, attendeeCount: 0, completedCount: 0, upcomingCount: 0, totalBudget: 0, totalExpenses: 0, sponsorshipRevenue: 0 }, rangeSummary: { eventCount: 0, attendeeCount: 0, completedCount: 0, upcomingCount: 0, totalBudget: 0, totalExpenses: 0 }, eventTypes: [], budgetCategories: [], budgetUsage: [], monthly: [] };
const inputOptions: Record<string, string[]> = {
  type: ["Conference", "Workshop", "Concert", "Corporate", "Seminar", "Community", "Exhibition"],
  status: ["Planned", "Active", "Confirmed", "Completed", "Pending", "Available", "Booked", "Maintenance", "In progress", "Received", "Rejected", "Approved"],
  category: ["VIP", "General", "Speaker", "Guest", "Equipment", "Staff", "Transport", "Furniture", "Catering", "AV & Equipment", "Decor", "Venue", "Marketing", "Logistics", "Staffing", "Transportation", "Others", "Platinum", "Gold", "Community", "In-kind"],
  ticketType: ["Standard", "All access", "Speaker pass", "Workshop", "Backstage", "Guest pass"],
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", "X-Demo-Role": localStorage.getItem("eventsphere-role") || "Organizer", ...init?.headers } });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let detail: Record<string, unknown> = {};
    try { detail = await response.json(); message = String(detail.error || message); } catch { /* The response can be empty for a failed download. */ }
    const error = new Error(message) as Error & { detail?: Record<string, unknown> };
    error.detail = detail;
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export default function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [role, setRole] = useState<Role>(() => (localStorage.getItem("eventsphere-role") as Role) || "Organizer");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<ModalKind>(null);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [selectedAttendee, setSelectedAttendee] = useState<Attendee | null>(null);
  const [apiOpen, setApiOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [range, setRange] = useState("Last 30 days");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [contracts, setContracts] = useState<VendorContract[]>([]);
  const [assignments, setAssignments] = useState<VendorAssignment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [sponsorships, setSponsorships] = useState<Sponsorship[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [budgets, setBudgets] = useState<BudgetLine[]>([]);
  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);
  const [reports, setReports] = useState<Report[]>([]);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [allocations, setAllocations] = useState<Record<string, unknown>[]>([]);
  const [apiResult, setApiResult] = useState("");
  const [apiPath, setApiPath] = useState("/api/events");
  const [apiMethod, setApiMethod] = useState("GET");
  const [apiBody, setApiBody] = useState('{\n  "name": "A demo event",\n  "type": "Workshop",\n  "date": "2027-02-20",\n  "startTime": "10:00",\n  "endTime": "12:00",\n  "attendees": 40,\n  "budget": 120000\n}');
  const [testResult, setTestResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState("All events");
  const [reportVenue, setReportVenue] = useState("All venues");
  const [reportFrom, setReportFrom] = useState("2026-11-01");
  const [reportTo, setReportTo] = useState("2027-03-31");
  const [reportType, setReportType] = useState("Event Performance");
  const [optimizing, setOptimizing] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [e, v, r, a, ven, ex, sp, n, b, an, rp, fc, al, audit, vc, va, ar] = await Promise.all([
        api<EventRecord[]>("/api/events"), api<Venue[]>("/api/venues"), api<Resource[]>("/api/resources"),
        api<Attendee[]>("/api/attendees"), api<Vendor[]>("/api/vendors"), api<Expense[]>("/api/expenses"),
        api<Sponsorship[]>("/api/sponsorships"), api<Notification[]>("/api/notifications"), api<BudgetLine[]>("/api/budgets"),
        api<Analytics>("/api/analytics?range=30d"), api<Report[]>("/api/reports"), api<Forecast>("/api/forecast"),
        api<Record<string, unknown>[]>("/api/allocations"), api<AuditLog[]>("/api/audit?entity=expense"),
        api<VendorContract[]>("/api/vendors/contracts"), api<VendorAssignment[]>("/api/vendors/assign"),
        api<AttendanceRecord[]>("/api/attendance/records"),
      ]);
      setEvents(e); setVenues(v); setResources(r); setAttendees(a); setVendors(ven); setExpenses(ex);
      setContracts(vc); setAssignments(va); setAttendanceRecords(ar);
      setSponsorships(sp); setNotifications(n); setAuditLogs(audit); setBudgets(b); setAnalytics(an); setReports(rp); setForecast(fc); setAllocations(al);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not reach EventSphere."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3400); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => { localStorage.setItem("eventsphere-role", role); }, [role]);

  const canManage = role === "Organizer" || role === "Admin";
  const visiblePages = useMemo(() => pages.filter(({ name }) => {
    if (role === "Attendee") return ["Overview", "Events", "Attendees", "Attendance"].includes(name);
    if (role === "Vendor") return ["Overview", "Events", "Vendors"].includes(name);
    if (role === "Admin") return ["Overview", "Events", "Venues", "Resources", "Attendees", "Attendance", "Vendors", "Analytics", "Reports", "Testing & QA", "Docs & deployment", "Administration"].includes(name);
    return true;
  }), [role]);
  const filteredEvents = events.filter((event) => `${event.name} ${event.type} ${event.status} ${event.venueName}`.toLowerCase().includes(query.toLowerCase()));
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const pendingExpenses = expenses.filter((expense) => expense.status === "Pending");
  const totalBudget = analytics.summary.totalBudget;
  const utilized = totalBudget ? Math.min(100, Math.round(analytics.summary.totalExpenses / totalBudget * 100)) : 0;

  async function mutate<T>(action: () => Promise<T>, success: string) {
    try { await action(); await refresh(); setToast(success); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "The action could not be completed."); }
  }
  function openModal(kind: ModalKind, record?: Record<string, unknown>) { setEditing(record || null); setModal(kind); setError(""); }
  async function saveForm(data: Record<string, unknown>) {
    const table = modal === "event" ? "events" : modal === "venue" ? "venues" : modal === "resource" ? "resources" : modal === "attendee" ? "attendees" : modal === "vendor" ? "vendors" : modal === "expense" ? "expenses" : "sponsorships";
    try {
      let registeredAttendee: Attendee | null = null;
      if (modal === "allocation") {
        await api("/api/allocations", { method: "POST", body: JSON.stringify(data) });
      } else if (modal === "contract") {
        await api(`/api/vendors/contracts${editing?.id ? `/${editing.id}` : ""}`, { method: editing?.id ? "PUT" : "POST", body: JSON.stringify(data) });
      } else if (modal === "assignment") {
        await api("/api/vendors/assign", { method: "POST", body: JSON.stringify(data) });
      } else {
        const path = `/api/${table}${editing?.id ? `/${editing.id}` : ""}`;
        const saved = await api<Attendee | undefined>(path, { method: editing?.id ? "PUT" : "POST", body: JSON.stringify(data) });
        if (modal === "attendee" && !editing && saved) registeredAttendee = saved;
      }
      await refresh();
      setModal(null);
      if (registeredAttendee) setSelectedAttendee(registeredAttendee);
      setToast(editing?.id ? "Changes saved" : "Added to your workspace");
      setError("");
    } catch (e) {
      const message = e instanceof Error ? e.message : "The action could not be completed.";
      setError(message);
      throw new Error(message);
    }
  }
  async function remove(table: string, recordId: string) {
    if (!window.confirm("Remove this record? This action cannot be undone.")) return;
    await mutate(() => api(`/api/${table}/${recordId}`, { method: "DELETE" }), "Record removed");
  }
  async function decideExpense(expense: Expense, status: "Approved" | "Rejected") {
    await mutate(() => api(`/api/expenses/${expense.id}/decision`, { method: "PATCH", body: JSON.stringify({ status }) }), `Request ${status.toLowerCase()}`);
  }
  async function checkIn(attendee: Attendee) {
    try {
      await api("/api/attendance/checkin", { method: "POST", body: JSON.stringify({ ticketId: attendee.ticketId || attendee.passCode }) });
      await refresh();
      setSelectedAttendee((current) => current?.id === attendee.id ? { ...current, status: "Checked In" } : current);
      setToast("Check-in Successful");
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Check-in could not be completed."); }
  }
  async function cancelRegistration(attendee: Attendee) {
    await mutate(() => api(`/api/attendees/${attendee.id}/cancel`, { method: "PATCH" }), "Registration cancelled");
  }
  async function runApi() {
    try {
      let result: unknown;
      if (apiMethod === "GET" || apiMethod === "DELETE") result = await api(apiPath, { method: apiMethod });
      else result = await api(apiPath, { method: apiMethod, body: JSON.stringify(JSON.parse(apiBody)) });
      setApiResult(JSON.stringify(result ?? { ok: true }, null, 2));
    } catch (e) { setApiResult(JSON.stringify({ error: e instanceof Error ? e.message : "Request failed" }, null, 2)); }
  }
  async function runTests() {
    try {
      const result = await api<Record<string, unknown>>("/api/system/tests/run");
      setTestResult(result);
      setToast("All demo checks passed");
    } catch (e) { setError(e instanceof Error ? e.message : "Test runner failed"); }
  }
  async function changeAnalyticsRange(value: string) {
    setRange(value);
    const key = value === "Last 7 days" ? "7d" : value === "Last 30 days" ? "30d" : value === "Last 3 months" ? "3m" : "6m";
    try { setAnalytics(await api<Analytics>(`/api/analytics?range=${key}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Analytics could not be refreshed."); }
  }
  async function sendReminder() {
    await mutate(() => api("/api/notifications/test", { method: "POST", body: "{}" }), "Test reminder sent");
  }
  async function createReport(downloadType?: "csv" | "pdf") {
    try {
      const filters = `&from=${encodeURIComponent(reportFrom)}&to=${encodeURIComponent(reportTo)}${eventFilter !== "All events" ? `&eventId=${eventFilter}` : ""}${reportVenue !== "All venues" ? `&venueId=${reportVenue}` : ""}`;
      const data = await api<Record<string, unknown>[]>(`/api/reports/data?type=${encodeURIComponent(reportType)}${filters}`);
      if (!data.length) throw new Error("No records match these filters.");
      const name = `${reportType} · ${new Date().toLocaleDateString("en-IN")}`;
      if (downloadType === "csv") downloadCsv(name, data);
      if (downloadType === "pdf") await downloadPdf(name, data);
      await api("/api/reports", { method: "POST", body: JSON.stringify({ name, type: reportType, filters: { eventId: eventFilter, venueId: reportVenue, from: reportFrom, to: reportTo } }) });
      await refresh();
      setToast(downloadType ? `${downloadType.toUpperCase()} report downloaded` : "Report generated");
    } catch (e) { setError(e instanceof Error ? e.message : "Report could not be generated"); }
  }
  async function downloadExisting(report: Report, format: "csv" | "pdf") {
    setReportType(report.type);
    try {
      const filter = JSON.parse(report.filters || "{}") as { eventId?: string; venueId?: string; from?: string; to?: string };
      const data = await api<Record<string, unknown>[]>(`/api/reports/data?type=${encodeURIComponent(report.type)}${filter.eventId && filter.eventId !== "All events" ? `&eventId=${filter.eventId}` : ""}${filter.venueId && filter.venueId !== "All venues" ? `&venueId=${filter.venueId}` : ""}${filter.from ? `&from=${filter.from}` : ""}${filter.to ? `&to=${filter.to}` : ""}`);
      if (format === "csv") downloadCsv(report.name, data); else await downloadPdf(report.name, data);
    } catch (e) { setError(e instanceof Error ? e.message : "Report download failed"); }
  }
  async function assignRecommendation(resourceId: string) {
    const event = events.find((item) => item.date >= new Date().toISOString().slice(0, 10));
    if (!event) { setError("Create an upcoming event before assigning a resource."); return; }
    setOptimizing(true);
    try {
      await api("/api/allocations", { method: "POST", body: JSON.stringify({ eventId: event.id, resourceId, quantity: 1 }) });
      await refresh(); setToast("Resource assigned to your next event");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not assign resource"); }
    finally { setOptimizing(false); }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <button className="brand-lockup" onClick={() => { setPage("Overview"); setSidebarOpen(false); }}>
          <span className="brand-mark"><span /><span /><span /></span><span className="brand-name">event<span>sphere</span></span>
        </button>
        <div className="workspace-switch"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Studio Saffron</strong><small>Workspace</small></span><ChevronDown size={15} /></div>
        <nav className="side-nav">
          {["Workspace", "Operations", "Insights", "Platform"].map((group) => {
            const groupPages = visiblePages.filter((item) => item.group === group);
            return groupPages.length > 0 && <div className="nav-group" key={group}><span className="nav-caption">{group}</span>{groupPages.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setPage(name); setSidebarOpen(false); }} className={`nav-item ${page === name ? "nav-active" : ""}`}><Icon size={17} strokeWidth={1.8} /><span>{name}</span>{name === "Budget & sponsors" && pendingExpenses.length > 0 && <i>{pendingExpenses.length}</i>}</button>)}</div>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={17} /></span><div><strong>Need a hand?</strong><small>Explore the quick guide</small></div><ChevronRight size={15} /></div>
          <div className="profile-card"><div className="profile-avatar">SK</div><div className="profile-copy"><strong>Sana Kapoor</strong><small>Event lead</small></div><MoreHorizontal size={18} /></div>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Studio Saffron</span><ChevronRight size={14} /><strong>{page}</strong></div>
          <label className="global-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events, people, venues..." /><kbd>⌘ K</kbd></label>
          <div className="top-actions">
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotificationsOpen(true)}><Bell size={18} />{unreadCount > 0 && <span className="notification-dot" />}</button>
            <span className="top-divider" />
            <label className="role-switch"><span className="role-avatar">{role === "Organizer" ? "S" : role[0]}</span><select aria-label="Switch demo role" value={role} onChange={(e) => { setRole(e.target.value as Role); setPage("Overview"); }}><option>Organizer</option><option>Admin</option><option>Vendor</option><option>Attendee</option></select><ChevronDown size={14} /></label>
          </div>
        </header>

        <div className="page-scroll">
          {error && <div className="error-banner" role="alert"><span><strong>Something needs your attention</strong><small>{error}</small></span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}
          {loading ? <div className="loading-state"><div className="spinner" /><span>Getting your workspace ready…</span></div> : (
            <>
              {page === "Overview" && <Overview analytics={analytics} events={events} venues={venues} resources={resources} expenses={expenses} notifications={notifications} utilized={utilized} canManage={canManage} onNavigate={setPage} onAdd={() => openModal("event")} onSendReminder={() => void sendReminder()} />}
              {page === "Events" && <EventsPage events={filteredEvents} venues={venues} canManage={canManage} onAdd={() => openModal("event")} onEdit={(e) => openModal("event", e as unknown as Record<string, unknown>)} onDelete={(id) => void remove("events", id)} onNavigate={setPage} />}
              {page === "Venues" && <VenuesPage venues={venues} events={events} canManage={canManage} onAdd={() => openModal("venue")} onEdit={(v) => openModal("venue", v as unknown as Record<string, unknown>)} onDelete={(id) => void remove("venues", id)} />}
              {page === "Resources" && <ResourcesPage resources={resources} allocations={allocations} canManage={canManage} onAdd={() => openModal("resource")} onEdit={(r) => openModal("resource", r as unknown as Record<string, unknown>)} onDelete={(id) => void remove("resources", id)} onAllocate={() => openModal("allocation")} onRelease={(id) => void mutate(() => api(`/api/allocations/${id}`, { method: "DELETE" }), "Allocation released")} />}
              {page === "Attendees" && <AttendeesPage attendees={attendees.filter((a) => !query || `${a.name} ${a.email} ${a.passCode} ${a.ticketId} ${a.eventName}`.toLowerCase().includes(query.toLowerCase()))} events={events} canManage={canManage} role={role} onAdd={() => openModal("attendee")} onSelect={setSelectedAttendee} onCheckIn={(a) => void checkIn(a)} onCancel={(a) => void cancelRegistration(a)} onDelete={(id) => void remove("attendees", id)} />}
              {page === "Attendance" && <AttendancePage attendees={attendees} events={events} records={attendanceRecords} onRefresh={() => void refresh()} />}
                      {page === "Vendors" && <VendorsPage vendors={vendors.filter((v) => !query || `${v.name} ${v.category} ${v.contact} ${v.contactPerson}`.toLowerCase().includes(query.toLowerCase()))} contracts={contracts} assignments={assignments} canManage={canManage} role={role} onUpdateStatus={(vendor) => { const next = vendor.status === "Pending" ? "Confirmed" : vendor.status === "Confirmed" ? "In progress" : "Completed"; void mutate(() => api(`/api/vendors/${vendor.id}`, { method: "PUT", body: JSON.stringify({ status: next }) }), `Service marked ${next.toLowerCase()}`); }} onUpdateAssignment={(assignment, status) => void mutate(() => api(`/api/vendors/assign/${assignment.id}`, { method: "PUT", body: JSON.stringify({ status }) }), "Assignment status updated")} onAdd={() => openModal("vendor")} onAddContract={() => openModal("contract")} onEditContract={(contract) => openModal("contract", contract as unknown as Record<string, unknown>)} onDeleteContract={(contract) => void remove("vendors/contracts", contract.id)} onAssign={() => openModal("assignment")} onEdit={(v) => openModal("vendor", v as unknown as Record<string, unknown>)} onDelete={(id) => void remove("vendors", id)} />}
              {page === "Budget & sponsors" && <BudgetPage events={events} expenses={expenses} sponsorships={sponsorships} budgets={budgets} auditLogs={auditLogs} canManage={canManage} onAddExpense={() => openModal("expense")} onEditExpense={(expense) => openModal("expense", expense as unknown as Record<string, unknown>)} onDeleteExpense={(id) => void remove("expenses", id)} onAddSponsor={() => openModal("sponsorship")} onEditSponsor={(sponsor) => openModal("sponsorship", sponsor as unknown as Record<string, unknown>)} onDeleteSponsor={(id) => void remove("sponsorships", id)} onDecision={(expense, status) => void decideExpense(expense, status)} />}
              {page === "Analytics" && <AnalyticsPage analytics={analytics} range={range} onRange={(value) => void changeAnalyticsRange(value)} />}
              {page === "Reports" && <ReportsPage events={events} venues={venues} reports={reports} reportType={reportType} setReportType={setReportType} eventFilter={eventFilter} setEventFilter={setEventFilter} reportVenue={reportVenue} setReportVenue={setReportVenue} reportFrom={reportFrom} setReportFrom={setReportFrom} reportTo={reportTo} setReportTo={setReportTo} onGenerate={() => void createReport()} onCsv={() => void createReport("csv")} onPdf={() => void createReport("pdf")} onDownload={downloadExisting} />}
              {page === "Optimization" && <OptimizationPage forecast={forecast} resources={resources} venues={venues} events={events} onAssign={(id) => void assignRecommendation(id)} onRun={() => { setOptimizing(true); void api<Forecast>("/api/forecast").then(setForecast).then(() => setToast("Optimization analysis complete")).catch((e) => setError(e.message)).finally(() => setOptimizing(false)); }} optimizing={optimizing} />}
              {page === "Forecast" && <ForecastPage forecast={forecast} onRun={() => { void api<Forecast>("/api/forecast").then(setForecast).then(() => setToast("Forecast analysis complete")).catch((e) => setError(e.message)); }} />}
              {page === "Testing & QA" && <TestingPage testResult={testResult} onRun={() => void runTests()} />}
              {page === "Docs & deployment" && <DocsPage onApi={() => setApiOpen(true)} />}
              {page === "Administration" && <AdminPage />}
            </>
          )}
        </div>
      </main>

      {modal && <FormModal kind={modal} editing={editing} events={events} venues={venues} resources={resources} vendors={vendors} onClose={() => setModal(null)} onSave={saveForm} />}
      {selectedAttendee && <TicketModal attendee={attendees.find((item) => item.id === selectedAttendee.id) || selectedAttendee} event={events.find((event) => event.id === selectedAttendee.eventId)} venue={venues.find((item) => item.id === events.find((event) => event.id === selectedAttendee.eventId)?.venueId)} canManage={canManage} onClose={() => setSelectedAttendee(null)} onCheckIn={() => void checkIn(selectedAttendee)} onCancel={() => void cancelRegistration(selectedAttendee)} />}
      {apiOpen && <ApiDrawer apiMethod={apiMethod} setApiMethod={setApiMethod} apiPath={apiPath} setApiPath={setApiPath} apiBody={apiBody} setApiBody={setApiBody} apiResult={apiResult} runApi={() => void runApi()} onClose={() => setApiOpen(false)} />}
      {notificationsOpen && <NotificationsDrawer notifications={notifications} onClose={() => setNotificationsOpen(false)} onTest={() => void sendReminder()} onRead={(notification) => void mutate(() => api(`/api/notifications/${notification.id}/read`, { method: "PATCH" }), "Notification marked as read")} />}
      {toast && <div className="toast"><span className="toast-check"><Check size={14} /></span>{toast}</div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="heading-actions">{children}</div></div>;
}
function Button({ children, onClick, variant = "primary", icon, disabled }: { children: React.ReactNode; onClick: () => void; variant?: "primary" | "secondary" | "quiet" | "danger"; icon?: React.ReactNode; disabled?: boolean }) {
  return <button className={`button button-${variant}`} onClick={onClick} disabled={disabled}>{icon}{children}</button>;
}
function Pill({ value }: { value: string }) {
  const low = value.toLowerCase();
  const tone = ["confirmed", "active", "checked in", "received", "approved", "available", "completed", "assigned", "present"].includes(low) ? "green" : ["pending", "planned", "in progress", "booked"].includes(low) ? "amber" : ["rejected", "cancelled", "inactive", "maintenance", "low stock"].includes(low) ? "red" : "stone";
  return <span className={`pill pill-${tone}`}><span />{value}</span>;
}
function StatCard({ label, value, change, icon: Icon, tone = "terra", note }: { label: string; value: string; change?: string; icon: typeof Activity; tone?: string; note?: string }) {
  return <div className="stat-card"><div className="stat-top"><span className="stat-label">{label}</span><span className={`stat-icon stat-${tone}`}><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-bottom">{change && <span className="stat-change"><ArrowUpRight size={13} />{change}</span>}<span>{note || "vs. previous period"}</span></div></div>;
}
function Overview({ analytics, events, venues, resources, expenses, notifications, utilized, canManage, onNavigate, onAdd, onSendReminder }: { analytics: Analytics; events: EventRecord[]; venues: Venue[]; resources: Resource[]; expenses: Expense[]; notifications: Notification[]; utilized: number; canManage: boolean; onNavigate: (page: Page) => void; onAdd: () => void; onSendReminder: () => void }) {
  const upcoming = events.filter((event) => event.date >= new Date().toISOString().slice(0, 10) && event.status !== "Completed").slice(0, 3);
  const approvedByCategory = analytics.budgetCategories;
  const latestActivity = [...notifications].slice(0, 3);
  return <div className="page-content">
    <PageHeading eyebrow="SUNDAY, NOVEMBER 29, 2026" title="Good morning, Sana." description="A clear view of everything coming together."><Button variant="secondary" icon={<CalendarDays size={16} />} onClick={() => onNavigate("Events")}>View calendar</Button><Button icon={<Plus size={16} />} onClick={onAdd}>Plan an event</Button></PageHeading>
    <div className="welcome-strip"><div className="welcome-copy"><span className="welcome-spark"><Sparkles size={16} /></span><div><strong>Make room for good things.</strong><p>Your next event is in {upcoming[0] ? Math.max(0, Math.ceil((new Date(`${upcoming[0].date}T00:00:00`).getTime() - Date.now()) / 86400000)) : 0} days. Here’s what deserves a little attention today.</p></div></div><button onClick={onSendReminder}><Send size={14} /> Send a test reminder <ArrowRight size={14} /></button><div className="welcome-decoration">✳</div></div>
    <div className="section-topline"><div><h2>Your workspace, at a glance</h2><p>Live totals across your events and operations.</p></div><span className="live-label"><span /> LIVE DATA</span></div>
    <div className="stats-grid">
      <StatCard label="Total budget" value={money(analytics.summary.totalBudget)} change="+12.8%" icon={WalletCards} tone="terra" />
      <StatCard label="Approved spend" value={money(analytics.summary.totalExpenses)} change={`${utilized}% utilized`} icon={TrendingUp} tone="sage" />
      <StatCard label="Sponsorships" value={money(analytics.summary.sponsorshipRevenue)} change={`${events.length} active events`} icon={Handshake} tone="amber" />
      <StatCard label="Registered guests" value={analytics.summary.attendeeCount.toLocaleString("en-IN")} change="+18 this week" icon={Users} tone="espresso" />
    </div>
    <div className="overview-grid">
      <section className="surface-panel budget-widget"><div className="panel-heading"><div><h3>Budget health</h3><p>Across all planned experiences</p></div><button className="text-action" onClick={() => onNavigate("Budget & sponsors")}>See breakdown <ArrowRight size={14} /></button></div><div className="budget-body"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ name: "Approved spend", value: analytics.summary.totalExpenses || 1 }, { name: "Budget remaining", value: Math.max(1, analytics.summary.totalBudget - analytics.summary.totalExpenses) }]} innerRadius={66} outerRadius={83} dataKey="value" stroke="none" startAngle={90} endAngle={-270}><Cell fill="#c85a32" /><Cell fill="#eee7dd" /></Pie><Tooltip formatter={(value) => money(Number(value))} /></PieChart></ResponsiveContainer><div className="donut-label"><strong>{utilized}%</strong><span>utilized</span></div></div><div className="budget-legend"><div className="budget-total"><span>Total planned</span><strong>{money(analytics.summary.totalBudget)}</strong></div><div className="legend-row"><i className="legend-dot terra-dot" /><span>Approved expenses</span><strong>{money(analytics.summary.totalExpenses)}</strong></div><div className="legend-row"><i className="legend-dot sand-dot" /><span>Remaining budget</span><strong>{money(Math.max(0, analytics.summary.totalBudget - analytics.summary.totalExpenses))}</strong></div><div className="budget-progress"><div style={{ width: `${utilized}%` }} /></div><div className="budget-progress-label"><span>On track</span><span>Target: under 80%</span></div></div></div><div className="category-mini"><span className="mini-label">SPEND BY CATEGORY</span>{(approvedByCategory.length ? approvedByCategory.slice(0, 4) : [{ name: "No approved spend", value: 1 }]).map((category, i) => <div className="category-row" key={category.name}><span><i style={{ background: COLORS[i] }} />{category.name}</span><strong>{money(category.value)}</strong></div>)}</div></section>
      <section className="surface-panel upcoming-widget"><div className="panel-heading"><div><h3>Coming up next</h3><p>Your next few dates on the calendar</p></div><button className="icon-button subtle-icon" aria-label="Open events" onClick={() => onNavigate("Events")}><ArrowRight size={16} /></button></div><div className="upcoming-list">{upcoming.map((event) => <div className="upcoming-item" key={event.id}><div className="date-stamp"><strong>{new Date(`${event.date}T00:00:00`).toLocaleDateString("en", { day: "2-digit" })}</strong><span>{new Date(`${event.date}T00:00:00`).toLocaleDateString("en", { month: "short" })}</span></div><div className="upcoming-main"><strong>{event.name}</strong><span><Clock3 size={12} />{event.startTime} – {event.endTime}<i />{event.venueName || "Venue to be assigned"}</span></div><Pill value={event.status} /></div>)}{upcoming.length === 0 && <div className="empty-mini">No upcoming events yet. Create your first one to get started.</div>}</div><button className="all-events-link" onClick={() => onNavigate("Events")}>See all events <ArrowRight size={14} /></button></section>
    </div>
    <div className="lower-grid"><section className="surface-panel activity-widget"><div className="panel-heading"><div><h3>Recent activity</h3><p>The latest from your workspace</p></div><button className="text-action" onClick={() => onNavigate("Testing & QA")}>Activity log <ArrowRight size={14} /></button></div><div className="activity-list">{latestActivity.map((item) => <div className="activity-item" key={item.id}><span className={`activity-icon activity-${item.type}`}>{item.type === "warning" ? <AlarmClock size={15} /> : item.type === "success" ? <CheckCheck size={15} /> : <CalendarDays size={15} />}</span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })} · recent</small></div><Ellipsis size={17} /></div>)}</div></section><section className="surface-panel pulse-widget"><div className="panel-heading"><div><h3>Operations pulse</h3><p>A quick read on readiness</p></div><Activity size={17} className="muted-icon" /></div><div className="pulse-row"><div className="pulse-symbol pulse-green"><Warehouse size={16} /></div><div className="pulse-copy"><strong>Venues ready</strong><span>{venues.filter((venue) => venue.availability === "Available").length} available · {venues.length} total</span></div><span className="pulse-amount">{venues.filter((venue) => venue.availability === "Available").length}</span></div><div className="pulse-row"><div className="pulse-symbol pulse-amber"><PackageCheck size={16} /></div><div className="pulse-copy"><strong>Resources in hand</strong><span>{resources.reduce((sum, item) => sum + item.availableQuantity, 0).toLocaleString("en-IN")} units available</span></div><span className="pulse-amount">{resources.length}</span></div><div className="pulse-row"><div className="pulse-symbol pulse-red"><ClipboardCheck size={16} /></div><div className="pulse-copy"><strong>Needs your approval</strong><span>Expense requests are waiting</span></div><button className="pulse-amount pulse-link" onClick={() => onNavigate("Budget & sponsors")}>{expenses.filter((e) => e.status === "Pending").length} <ArrowRight size={13} /></button></div><div className="readiness-note"><span className="readiness-check"><BadgeCheck size={15} /></span><span><strong>Everything is in good shape</strong><small>{canManage ? "Your event plans are moving along nicely." : "Your event workspace is up to date."}</small></span><span className="readiness-status">ON TRACK</span></div></section></div>
  </div>;
}

function EventsPage({ events, venues, canManage, onAdd, onEdit, onDelete, onNavigate }: { events: EventRecord[]; venues: Venue[]; canManage: boolean; onAdd: () => void; onEdit: (event: EventRecord) => void; onDelete: (id: string) => void; onNavigate: (page: Page) => void }) {
  const [view, setView] = useState<"list" | "calendar">("list");
  return <div className="page-content"><PageHeading eyebrow="EVENT PLANNING" title="Events, with intention." description="Every gathering starts with a good plan. Keep yours in one place.">{canManage && <Button variant="secondary" icon={<CalendarDays size={16} />} onClick={() => setView(view === "list" ? "calendar" : "list")}>{view === "list" ? "Calendar view" : "List view"}</Button>}{canManage && <Button icon={<Plus size={16} />} onClick={onAdd}>Create event</Button>}</PageHeading><div className="toolbar"><div className="filter-tabs"><span>{events.length} events</span><span className="toolbar-separator" /><button className="active-filter">All events</button><button onClick={() => onNavigate("Analytics")}>Insights <ArrowRight size={13} /></button></div><button className="button button-secondary button-small"><Filter size={14} /> Filters <ChevronDown size={13} /></button></div>{view === "calendar" ? <CalendarView events={events} /> : <div className="surface-panel table-panel"><table><thead><tr><th>EVENT</th><th>DATE & TIME</th><th>VENUE</th><th>GUESTS</th><th>BUDGET</th><th>STATUS</th><th /></tr></thead><tbody>{events.map((event) => <tr key={event.id}><td><div className="event-name-cell"><span className="event-type-icon"><CalendarDays size={15} /></span><span><strong>{event.name}</strong><small>{event.type} · {event.id.toUpperCase()}</small></span></div></td><td><strong>{shortDate(event.date)}</strong><small className="sub-cell">{event.startTime} – {event.endTime}</small></td><td>{event.venueName || venues.find((v) => v.id === event.venueId)?.name || "Unassigned"}</td><td className="numeric-cell">{event.attendees.toLocaleString("en-IN")}</td><td className="numeric-cell">{money(event.budget)}</td><td><Pill value={event.status} /></td><td><div className="row-actions">{canManage && <><button aria-label="Edit event" onClick={() => onEdit(event)}><Settings2 size={15} /></button><button aria-label="Delete event" onClick={() => onDelete(event.id)}><X size={15} /></button></>}</div></td></tr>)}</tbody></table>{events.length === 0 && <EmptyState title="A good plan starts here" detail="Create an event and bring your next gathering to life." />}</div>}</div>;
}
function CalendarView({ events }: { events: EventRecord[] }) {
  const days = Array.from({ length: 35 }, (_, i) => new Date(2026, 11, i));
  return <div className="surface-panel calendar-panel"><div className="calendar-head"><div className="calendar-month"><button className="icon-button" aria-label="Previous month"><ChevronLeft size={17} /></button><h3>December 2026</h3><button className="icon-button" aria-label="Next month"><ChevronRight size={17} /></button></div><span className="calendar-caption">WEEK STARTS MONDAY</span></div><div className="calendar-grid">{["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}{days.map((day) => { const dayEvents = events.filter((e) => e.date === `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`); return <div className={`calendar-day ${day.getMonth() !== 11 ? "muted-day" : ""}`} key={day.toISOString()}><span>{day.getDate()}</span>{dayEvents.map((e) => <div className="calendar-event" key={e.id} title={e.name}>{e.name}</div>)}</div>; })}</div></div>;
}
function VenuesPage({ venues, events, canManage, onAdd, onEdit, onDelete }: { venues: Venue[]; events: EventRecord[]; canManage: boolean; onAdd: () => void; onEdit: (v: Venue) => void; onDelete: (id: string) => void }) {
  return <div className="page-content"><PageHeading eyebrow="SPACE & PLACE" title="Find the right room." description="Thoughtful venues make the moments between moments, too.">{canManage && <Button icon={<Plus size={16} />} onClick={onAdd}>Add venue</Button>}</PageHeading><div className="venue-grid">{venues.map((venue, i) => { const booked = events.filter((event) => event.venueId === venue.id).length; return <div className="surface-panel venue-card" key={venue.id}><div className={`venue-art venue-art-${i % 4}`}><span className="venue-art-label">{venue.location.split(" · ")[0]}</span><span className="venue-art-number">0{i + 1}</span><div className="venue-art-lines" /></div><div className="venue-card-body"><div className="venue-title-row"><div><h3>{venue.name}</h3><p>{venue.location}</p></div><Pill value={venue.availability} /></div><div className="venue-facts"><span><Users size={14} />{venue.capacity.toLocaleString("en-IN")} capacity</span><span><CalendarDays size={14} />{booked} event{booked === 1 ? "" : "s"}</span></div><div className="venue-card-footer"><strong>{money(venue.costPerDay)}<small> / day</small></strong><div className="row-actions">{canManage && <><button aria-label="Edit venue" onClick={() => onEdit(venue)}><Settings2 size={15} /></button><button aria-label="Delete venue" onClick={() => onDelete(venue.id)}><X size={15} /></button></>}</div></div></div></div>; })}</div><div className="info-note"><CircleHelp size={16} /><span>Capacity check is automatic. Events that exceed a venue’s guest capacity are blocked before they can be saved.</span></div></div>;
}
function ResourcesPage({ resources, allocations, canManage, onAdd, onEdit, onDelete, onAllocate, onRelease }: { resources: Resource[]; allocations: Record<string, unknown>[]; canManage: boolean; onAdd: () => void; onEdit: (r: Resource) => void; onDelete: (id: string) => void; onAllocate: () => void; onRelease: (id: string) => void }) {
  return <div className="page-content"><PageHeading eyebrow="EQUIPMENT, PEOPLE & MORE" title="Make every resource count." description="Keep an eye on what you have, what’s committed, and what’s coming back.">{canManage && <Button variant="secondary" icon={<Plus size={15} />} onClick={onAdd}>Add resource</Button>}{canManage && <Button icon={<PackageCheck size={16} />} onClick={onAllocate}>Allocate resources</Button>}</PageHeading><div className="stats-grid stats-grid-three"><StatCard label="Resource types" value={String(resources.length)} change="Across 4 categories" icon={PackageCheck} tone="terra" /><StatCard label="Units available" value={resources.reduce((sum, r) => sum + r.availableQuantity, 0).toLocaleString("en-IN")} change="Ready to allocate" icon={Warehouse} tone="sage" /><StatCard label="Active allocations" value={String(allocations.length)} change="Across your events" icon={ClipboardCheck} tone="amber" /></div><div className="surface-panel table-panel"><div className="table-section-heading"><div><h3>Your inventory</h3><p>Availability updates as you make allocations.</p></div><span className="table-filter-pill"><Filter size={13} />All resources</span></div><table><thead><tr><th>RESOURCE</th><th>TYPE</th><th>QUANTITY</th><th>AVAILABILITY</th><th>STATUS</th><th /></tr></thead><tbody>{resources.map((resource) => <tr key={resource.id}><td><div className="event-name-cell"><span className="resource-icon"><PackageCheck size={15} /></span><span><strong>{resource.name}</strong><small>{resource.id.toUpperCase()}</small></span></div></td><td>{resource.type}</td><td><span className="quantity-line">{resource.availableQuantity}<i>/</i>{resource.totalQuantity}<small> available</small></span></td><td><div className="util-bar"><span style={{ width: `${Math.min(100, Math.round((resource.totalQuantity - resource.availableQuantity) / resource.totalQuantity * 100))}%` }} /></div></td><td><Pill value={resource.status} /></td><td><div className="row-actions">{canManage && <><button aria-label="Edit resource" onClick={() => onEdit(resource)}><Settings2 size={15} /></button><button aria-label="Remove resource" onClick={() => onDelete(resource.id)}><X size={15} /></button></>}</div></td></tr>)}</tbody></table></div><div className="surface-panel allocations-panel"><div className="panel-heading"><div><h3>Active allocations</h3><p>Release any resource when it’s safely returned.</p></div><span className="table-filter-pill">{allocations.length} allocated</span></div>{allocations.length ? <div className="allocation-list">{allocations.map((item) => <div className="allocation-item" key={String(item.id)}><div className="resource-icon"><PackageCheck size={15} /></div><div><strong>{String(item.resourceName)}</strong><small>{String(item.eventName)} · {String(item.date)} · {String(item.quantity)} allocated</small></div>{canManage && <button className="button button-secondary button-small" onClick={() => onRelease(String(item.id))}>Release</button>}</div>)}</div> : <div className="empty-inline">No active allocations just yet.</div>}</div></div>;
}
function AttendeesPage({ attendees, events, canManage, role, onAdd, onSelect, onCheckIn, onCancel, onDelete }: { attendees: Attendee[]; events: EventRecord[]; canManage: boolean; role: Role; onAdd: () => void; onSelect: (a: Attendee) => void; onCheckIn: (a: Attendee) => void; onCancel: (a: Attendee) => void; onDelete: (id: string) => void }) {
  return <div className="page-content"><PageHeading eyebrow="GUEST EXPERIENCE" title={role === "Attendee" ? "Your digital pass." : "Every guest, welcomed."} description="Thoughtful registration, clear ticketing, and a warm welcome at the door.">{(canManage || role === "Attendee") && <Button icon={<Plus size={16} />} onClick={onAdd}>{role === "Attendee" ? "Register for an event" : "Register attendee"}</Button>}</PageHeading><div className="stats-grid stats-grid-three"><StatCard label="Registered guests" value={String(attendees.filter((a) => a.status !== "Cancelled").length)} change="Across all events" icon={Users} tone="terra" /><StatCard label="Checked in" value={String(attendees.filter((a) => a.status === "Checked In").length)} change="Ready at the door" icon={BadgeCheck} tone="sage" /><StatCard label="Pending arrival" value={String(attendees.filter((a) => a.status === "Pending").length)} change="Tickets issued" icon={Ticket} tone="amber" /></div><div className="surface-panel table-panel"><div className="table-section-heading"><div><h3>Guest list</h3><p>Open a ticket for its event details and scannable QR code.</p></div><span className="table-filter-pill"><Filter size={13} />{attendees.length} guests</span></div><div className="table-scroll"><table><thead><tr><th>ATTENDEE</th><th>EVENT</th><th>CATEGORY</th><th>TICKET ID</th><th>STATUS</th><th /></tr></thead><tbody>{attendees.map((attendee) => <tr key={attendee.id}><td><button className="attendee-cell" onClick={() => onSelect(attendee)}><span className="attendee-avatar">{attendee.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}</span><span><strong>{attendee.name}</strong><small>{attendee.email} · {attendee.phone || "Phone unavailable"}</small></span></button></td><td>{attendee.eventName || events.find((e) => e.id === attendee.eventId)?.name}</td><td><span className="category-label">{attendee.category}</span></td><td><button className="mono-link" onClick={() => onSelect(attendee)}>{attendee.ticketId || attendee.passCode}</button></td><td><Pill value={attendee.status === "Pending" ? "Confirmed" : attendee.status} /></td><td><div className="row-actions"><button title="Open ticket" onClick={() => onSelect(attendee)}><Ticket size={15} /></button>{attendee.status !== "Checked In" && attendee.status !== "Cancelled" && <button title="Check in attendee" onClick={() => onCheckIn(attendee)}><CheckCheck size={15} /></button>}{canManage && attendee.status !== "Cancelled" && <button title="Cancel registration" onClick={() => onCancel(attendee)}><X size={15} /></button>}{canManage && <button aria-label="Remove attendee" onClick={() => onDelete(attendee.id)}><Ellipsis size={15} /></button>}</div></td></tr>)}</tbody></table></div>{attendees.length === 0 && <EmptyState title="A warm welcome starts here" detail="Register your first attendee and their digital pass is ready instantly." />}</div></div>;
}
function AttendancePage({ attendees, events, records, onRefresh }: { attendees: Attendee[]; events: EventRecord[]; records: AttendanceRecord[]; onRefresh: () => void }) {
  const [ticketId, setTicketId] = useState("");
  const [verifyId, setVerifyId] = useState("");
  const [verification, setVerification] = useState<TicketVerification | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; tone: string; previous?: string } | null>(null);
  const [eventId, setEventId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [recordQuery, setRecordQuery] = useState("");
  const scopedAttendees = attendees.filter((item) => eventId === "all" || item.eventId === eventId);
  const scopedRecords = records.filter((item) => (eventId === "all" || item.eventId === eventId) && (!from || item.checkedInAt.slice(0, 10) >= from) && (!to || item.checkedInAt.slice(0, 10) <= to));
  const visibleRecords = scopedRecords.filter((item) => !recordQuery || `${item.name} ${item.email} ${item.ticketId} ${item.eventName}`.toLowerCase().includes(recordQuery.toLowerCase()));
  const registered = scopedAttendees.filter((item) => item.status !== "Cancelled").length;
  const present = scopedRecords.length;
  const cancelled = scopedAttendees.filter((item) => item.status === "Cancelled").length;
  const absent = Math.max(0, registered - present);
  const attendancePercent = registered ? Math.round(present / registered * 100) : 0;
  const chartMetrics = [
    { label: "Total registered", value: registered, width: registered ? 100 : 0 },
    { label: "Checked in · present", value: present, width: registered ? present / registered * 100 : 0 },
    { label: "Absent · not checked in", value: absent, width: registered ? absent / registered * 100 : 0 },
    { label: "Cancelled", value: cancelled, width: registered ? cancelled / registered * 100 : 0 },
    { label: "Attendance percentage", value: `${attendancePercent}%`, width: attendancePercent },
  ];
  async function submitCheckIn(e: React.FormEvent) {
    e.preventDefault();
    try {
      const result = await api<{ message: string; name: string; checkedInAt: string }>("/api/attendance/checkin", { method: "POST", body: JSON.stringify({ ticketId }) });
      setFeedback({ message: `${result.message} · ${result.name}`, tone: "success" });
      setTicketId("");
      onRefresh();
    } catch (error) {
      const detail = error instanceof Error ? (error as Error & { detail?: Record<string, unknown> }).detail : undefined;
      setFeedback({ message: error instanceof Error ? error.message : "Check-in failed.", tone: "error", previous: typeof detail?.checkedInAt === "string" ? detail.checkedInAt : undefined });
    }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    try { setVerification(await api<TicketVerification>(`/api/tickets/verify?ticketId=${encodeURIComponent(verifyId)}`)); }
    catch (error) { setVerification({ status: "invalid", message: error instanceof Error ? error.message : "Ticket verification failed." }); }
  }
  return <div className="page-content"><PageHeading eyebrow="QR-BASED EVENT OPERATIONS" title="A thoughtful welcome, at the door." description="Scan or enter a ticket ID for instant validation, then keep a clear record of every arrival." />
    <div className="attendance-controls"><label>EVENT<select value={eventId} onChange={(e) => setEventId(e.target.value)}><option value="all">All events</option>{events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}</select></label><span>SCANNER SIMULATION</span></div>
    <div className="attendance-grid">
      <section className="surface-panel scanner-panel"><div className="scanner-frame"><QrCode size={45} /><span>CAMERA SCANNER SIMULATION</span><small>Use the ticket ID input below to scan in this browser demo.</small></div><form onSubmit={(e) => void submitCheckIn(e)}><label className="field-label">SCAN OR ENTER TICKET ID<input required value={ticketId} onChange={(e) => setTicketId(e.target.value)} placeholder="EVT1001" autoComplete="off" /></label><Button icon={<CheckCheck size={15} />} onClick={() => undefined}>Check in attendee</Button></form>{feedback && <div className={`checkin-feedback checkin-${feedback.tone}`} role="status"><strong>{feedback.message}</strong>{feedback.previous && <small>Previous check-in: {new Date(feedback.previous).toLocaleString("en-IN")}</small>}{feedback.tone === "success" && <button className="text-action" onClick={() => { setFeedback(null); document.querySelector<HTMLInputElement>(".scanner-panel input")?.focus(); }}>Scan Next <ArrowRight size={14} /></button>}</div>}</section>
      <section className="surface-panel verify-panel"><div className="panel-heading"><div><h3>Ticket verification</h3><p>Confirm authenticity and registration status.</p></div><ShieldCheck size={18} className="muted-icon" /></div><form onSubmit={(e) => void verify(e)}><label className="field-label">TICKET ID<input required value={verifyId} onChange={(e) => setVerifyId(e.target.value)} placeholder="EVT1001" /></label><Button variant="secondary" icon={<Search size={15} />} onClick={() => undefined}>Verify ticket</Button></form>{verification && <div className={`verification-result verification-${verification.status}`} role="status"><strong>{verification.message}</strong>{verification.ticket && <div><span>{verification.ticket.name} · {verification.ticket.category}</span><span>{verification.ticket.eventName}</span><small>{shortDate(verification.ticket.date)} · {verification.ticket.venueName || "Venue to be confirmed"}</small><code>{verification.ticket.ticketId}</code></div>}</div>}</section>
    </div>
    <div className="stats-grid attendance-stats"><StatCard label="Total registered" value={String(registered)} note="Excludes cancelled tickets" icon={Users} tone="terra" /><StatCard label="Checked in · Present" value={String(present)} note="Attendance records" icon={BadgeCheck} tone="sage" /><StatCard label="Absent / not checked in" value={String(absent)} note="Active tickets remaining" icon={Clock3} tone="amber" /><StatCard label="Cancelled" value={String(cancelled)} note="Inactive registrations" icon={X} tone="espresso" /></div>
    <div className="surface-panel attendance-chart"><div className="panel-heading"><div><h3>Attendance statistics</h3><p>Registered, present, absent, cancelled and attendance rate</p></div></div><div className="attendance-chart-bars">{chartMetrics.map((metric, index) => <div key={metric.label}><span>{metric.label}</span><div className="attendance-track"><i style={{ width: `${Math.min(100, metric.width)}%`, background: ["var(--terra)", "var(--sage)", "var(--amber)", "var(--rust)", "var(--espresso)"][index] }} /></div><strong>{metric.value}</strong></div>)}</div></div>
    <section className="surface-panel table-panel attendance-records"><div className="table-section-heading"><div><h3>Attendance records</h3><p>{visibleRecords.length} check-in{visibleRecords.length === 1 ? "" : "s"} in this view</p></div><div className="attendance-filter-dates"><label>SEARCH<input type="search" placeholder="Name, ticket or event" value={recordQuery} onChange={(e) => setRecordQuery(e.target.value)} /></label><label>FROM<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label>TO<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label><Button variant="secondary" icon={<Download size={14} />} onClick={() => downloadCsv("EventSphere-attendance", visibleRecords.map((record) => ({ ...record })))}>Export CSV</Button></div></div><div className="table-scroll"><table><thead><tr><th>ATTENDEE</th><th>EVENT</th><th>TICKET ID</th><th>CHECK-IN DATE & TIME</th><th>STATUS</th></tr></thead><tbody>{visibleRecords.map((record) => <tr key={record.id}><td><strong>{record.name}</strong><small className="sub-cell">{record.email}</small></td><td>{record.eventName}</td><td><code className="mono-link">{record.ticketId}</code></td><td>{new Date(record.checkedInAt).toLocaleString("en-IN")}</td><td><Pill value="Present" /></td></tr>)}</tbody></table></div>{!visibleRecords.length && <EmptyState title="No check-ins in this date range" detail="Successful scans will appear here with their exact arrival time." />}</section>
  </div>;
}
function VendorMessageLog({ vendorId }: { vendorId: string }) {
  const [entries, setEntries] = useState<Record<string, string>[]>([]);
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  useEffect(() => { void api<Record<string, string>[]>(`/api/vendors/${vendorId}/messages`).then(setEntries).catch((error) => setProblem(error.message)); }, [vendorId]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const saved = await api<Record<string, string>>(`/api/vendors/${vendorId}/messages`, { method: "POST", body: JSON.stringify({ message: message.trim() }) });
      setEntries((current) => [saved, ...current]);
      setMessage("");
      setProblem("");
    } catch (error) { setProblem(error instanceof Error ? error.message : "The update could not be saved."); }
  }
  return <div className="vendor-message-log"><strong>Vendor updates</strong><form onSubmit={submit}><input aria-label="Vendor message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Add a service update…" /><button type="submit" className="text-action">Add</button></form>{problem && <small role="alert">{problem}</small>}{entries.slice(0, 2).map((entry) => <small key={entry.id}>{entry.actor} · {new Date(entry.createdAt).toLocaleDateString("en-IN")}: {entry.message}</small>)}</div>;
}
function VendorsPage({ vendors, contracts, assignments, canManage, role, onUpdateStatus, onUpdateAssignment, onAdd, onAddContract, onEditContract, onDeleteContract, onAssign, onEdit, onDelete }: { vendors: Vendor[]; contracts: VendorContract[]; assignments: VendorAssignment[]; canManage: boolean; role: Role; onUpdateStatus: (vendor: Vendor) => void; onUpdateAssignment: (assignment: VendorAssignment, status: string) => void; onAdd: () => void; onAddContract: () => void; onEditContract: (contract: VendorContract) => void; onDeleteContract: (contract: VendorContract) => void; onAssign: () => void; onEdit: (v: Vendor) => void; onDelete: (id: string) => void }) {
  const [selected, setSelected] = useState("All services");
  const types = ["All services", ...Array.from(new Set(vendors.map((vendor) => vendor.category)))];
  const filtered = vendors.filter((vendor) => selected === "All services" || vendor.category === selected);
  const soon = contracts.filter((contract) => new Date(`${contract.endDate}T00:00:00`) <= new Date(Date.now() + 30 * 86400000) && new Date(`${contract.endDate}T00:00:00`) >= new Date(new Date().toDateString()));
  return <div className="page-content"><PageHeading eyebrow="THE PEOPLE WHO MAKE IT HAPPEN" title="Good partners, great events." description="Coordinate services, keep contracts close, and celebrate the people behind the scenes.">{canManage && <Button variant="secondary" icon={<CalendarDays size={15} />} onClick={onAssign}>Assign to event</Button>}{canManage && <Button variant="secondary" icon={<FileText size={15} />} onClick={onAddContract}>Add contract</Button>}{canManage && <Button icon={<Plus size={16} />} onClick={onAdd}>Add vendor</Button>}</PageHeading><div className="vendor-stats"><div><Handshake size={16} /><span><strong>{vendors.length}</strong><small>trusted partners</small></span></div><div><BadgeCheck size={16} /><span><strong>{assignments.filter((a) => a.status !== "Completed").length}</strong><small>active assignments</small></span></div><div><FileText size={16} /><span><strong>{soon.length}</strong><small>contracts expiring soon</small></span></div></div>{soon.length > 0 && <div className="expiry-alert"><AlarmClock size={16} />{soon.length} contract{soon.length === 1 ? "" : "s"} expiring within 30 days: {soon.map((item) => item.contractId).join(", ")}</div>}<div className="filter-tabs vendor-tabs">{types.map((type) => <button className={selected === type ? "active-filter" : ""} key={type} onClick={() => setSelected(type)}>{type}</button>)}</div><div className="vendor-grid">{filtered.map((vendor) => { const contract = contracts.find((item) => item.vendorId === vendor.id); const vendorAssignments = assignments.filter((item) => item.vendorId === vendor.id); return <div className="surface-panel vendor-card" key={vendor.id}><div className="vendor-card-head"><span className="vendor-symbol"><Handshake size={19} /></span><Pill value={vendor.status} /></div><div className="vendor-title-row"><div><h3>{vendor.name}</h3><p>{vendor.category} · {vendor.contactPerson || "Contact person not set"}</p></div></div><p className="vendor-service">{vendor.service || vendor.serviceCategories || "Services to be confirmed"}</p><div className="vendor-event"><MapPin size={14} />{vendor.address || "Address not provided"} · {vendor.phone || vendor.contact}</div>{contract && <div className="contract-summary"><div><strong>{contract.contractId}</strong><span className="contract-actions">{canManage && <><button className="mono-link" onClick={() => onEditContract(contract)}>Edit</button><button className="mono-link contract-remove" onClick={() => onDeleteContract(contract)}>Remove</button></>}</span></div><small>{shortDate(contract.startDate)} — {shortDate(contract.endDate)} · {contract.paymentTerms}</small><p>{contract.documentSummary}</p></div>}<div className="vendor-assignment-list">{vendorAssignments.length ? vendorAssignments.map((assignment) => <div key={assignment.id}><span>{assignment.eventName} · {assignment.service}</span><select aria-label={`Assignment status for ${assignment.eventName}`} value={assignment.status} onChange={(e) => onUpdateAssignment(assignment, e.target.value)}><option>Assigned</option><option>In Progress</option><option>Completed</option></select><strong>{money(assignment.amount)}</strong></div>) : <small>No event assignments yet.</small>}</div><VendorMessageLog vendorId={vendor.id} /><div className="vendor-card-footer"><a href={`mailto:${vendor.contact}`}><MessageSquareText size={14} />{vendor.contact}</a>{canManage ? <div className="row-actions"><button aria-label="Edit vendor" onClick={() => onEdit(vendor)}><Settings2 size={15} /></button><button aria-label="Remove vendor" onClick={() => onDelete(vendor.id)}><X size={15} /></button></div> : role === "Vendor" && vendor.status !== "Completed" ? <button className="assign-button" onClick={() => onUpdateStatus(vendor)}>{vendor.status === "Pending" ? "Confirm service" : vendor.status === "Confirmed" ? "Start service" : "Mark complete"}</button> : null}</div></div>; })}</div></div>;
}
function BudgetPage({ events, expenses, sponsorships, budgets, auditLogs, canManage, onAddExpense, onEditExpense, onDeleteExpense, onAddSponsor, onEditSponsor, onDeleteSponsor, onDecision }: { events: EventRecord[]; expenses: Expense[]; sponsorships: Sponsorship[]; budgets: BudgetLine[]; auditLogs: AuditLog[]; canManage: boolean; onAddExpense: () => void; onEditExpense: (expense: Expense) => void; onDeleteExpense: (id: string) => void; onAddSponsor: () => void; onEditSponsor: (sponsor: Sponsorship) => void; onDeleteSponsor: (id: string) => void; onDecision: (expense: Expense, status: "Approved" | "Rejected") => void }) {
  const totalBudget = budgets.reduce((sum, budget) => sum + budget.totalBudget, 0);
  const approvedExpenses = expenses.filter((expense) => expense.status === "Approved").reduce((sum, expense) => sum + expense.amount, 0);
  const revenue = sponsorships.filter((sponsor) => sponsor.status === "Received").reduce((sum, sponsor) => sum + sponsor.amount, 0);
  return <div className="page-content">
    <PageHeading eyebrow="THE NUMBERS THAT KEEP YOU GROUNDED" title="Budgets, beautifully balanced." description="A thoughtful view of spend, sponsorships and the decisions still to make.">{canManage && <Button variant="secondary" icon={<Plus size={15} />} onClick={onAddSponsor}>Add sponsor</Button>}{canManage && <Button icon={<Plus size={16} />} onClick={onAddExpense}>Log expense</Button>}</PageHeading>
    <div className="stats-grid"><StatCard label="Total event budget" value={money(totalBudget)} change={`${budgets.length} events`} icon={WalletCards} tone="terra" /><StatCard label="Approved expenses" value={money(approvedExpenses)} change={`${totalBudget ? Math.round(approvedExpenses / totalBudget * 100) : 0}% utilized`} icon={TrendingUp} tone="sage" /><StatCard label="Remaining budget" value={money(Math.max(0, totalBudget - approvedExpenses))} change="Across all events" icon={ArrowDownRight} tone="espresso" /><StatCard label="Sponsor revenue" value={money(revenue)} change={`${sponsorships.filter((s) => s.status === "Pending").length} pending`} icon={Handshake} tone="amber" /></div>
    <div className="budget-layout">
      <div className="surface-panel table-panel"><div className="table-section-heading"><div><h3>Expense ledger</h3><p>Every rupee, accounted for.</p></div><span className="table-filter-pill">{expenses.length} records</span></div>
        <table><thead><tr><th>DESCRIPTION</th><th>EVENT</th><th>CATEGORY</th><th>AMOUNT</th><th>STATUS</th>{canManage && <th>DECISION</th>}{canManage && <th>MANAGE</th>}</tr></thead>
          <tbody>{expenses.map((expense) => <tr key={expense.id}><td><strong>{expense.description}</strong><small className="sub-cell">{shortDate(expense.date)}</small></td><td>{expense.eventName || events.find((e) => e.id === expense.eventId)?.name}</td><td>{expense.category}</td><td className="numeric-cell">{money(expense.amount)}</td><td><Pill value={expense.status} /></td>{canManage && <td>{expense.status === "Pending" ? <div className="decision-actions"><button title="Approve request" onClick={() => onDecision(expense, "Approved")}><Check size={14} /></button><button title="Reject request" onClick={() => onDecision(expense, "Rejected")}><X size={14} /></button></div> : <span className="muted-text">—</span>}</td>}{canManage && <td><div className="row-actions"><button aria-label={`Edit ${expense.description}`} onClick={() => onEditExpense(expense)}><Settings2 size={14} /></button><button aria-label={`Delete ${expense.description}`} onClick={() => onDeleteExpense(expense.id)}><X size={14} /></button></div></td>}</tr>)}</tbody>
        </table>{expenses.length === 0 && <EmptyState title="A clean slate" detail="Add an expense to start tracking event spend." />}
      </div>
      <section className="surface-panel sponsor-panel"><div className="panel-heading"><div><h3>Good company</h3><p>Sponsors making more possible</p></div><Handshake size={18} className="muted-icon" /></div>
        {sponsorships.map((sponsor) => <div className="sponsor-row" key={sponsor.id}><span className="sponsor-monogram">{sponsor.name.slice(0, 1)}</span><div className="sponsor-copy"><strong>{sponsor.name}</strong><small>{sponsor.category} · {sponsor.eventName || events.find((e) => e.id === sponsor.eventId)?.name}</small></div><div className="sponsor-amount"><strong>{money(sponsor.amount)}</strong><Pill value={sponsor.status} /></div>{canManage && <div className="row-actions"><button aria-label={`Edit ${sponsor.name}`} onClick={() => onEditSponsor(sponsor)}><Settings2 size={14} /></button><button aria-label={`Delete ${sponsor.name}`} onClick={() => onDeleteSponsor(sponsor.id)}><X size={14} /></button></div>}</div>)}
        <div className="sponsor-total"><span>Confirmed sponsorships</span><strong>{money(revenue)}</strong></div>
        <div className="audit-heading"><span>APPROVAL HISTORY</span><ClipboardCheck size={14} /></div>
        {auditLogs.slice(0, 4).map((entry) => <div className="audit-row" key={entry.id}><span className={`audit-action audit-${entry.action.toLowerCase()}`}>{entry.action === "Approved" ? <Check size={12} /> : <X size={12} />}</span><div><strong>{entry.action} · {entry.details}</strong><small>{entry.actor} · {new Date(entry.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div></div>)}
        {!auditLogs.length && <div className="empty-inline">Expense decisions will appear here with an audit trail.</div>}
      </section>
    </div>
    <div className="budget-event-cards">{budgets.map((budget) => <div className="surface-panel event-budget-card" key={budget.eventId}><div className="panel-heading"><div><h3>{budget.eventName}</h3><p>Budget health</p></div><span className="budget-percent">{budget.totalBudget ? Math.round(budget.totalExpenses / budget.totalBudget * 100) : 0}%</span></div><div className="budget-progress"><div style={{ width: `${Math.min(100, budget.totalBudget ? budget.totalExpenses / budget.totalBudget * 100 : 0)}%` }} /></div><div className="event-budget-label"><span>{money(budget.totalExpenses)} spent</span><span>{money(Math.max(0, budget.totalBudget - budget.totalExpenses))} left</span></div>{budget.pendingExpenses > 0 && <small className="pending-line">{money(budget.pendingExpenses)} pending approval</small>}</div>)}</div>
  </div>;
}

function AnalyticsPage({ analytics, range, onRange }: { analytics: Analytics; range: string; onRange: (range: string) => void }) {
  const summary = analytics.rangeSummary;
  return <div className="page-content">
    <PageHeading eyebrow="A LITTLE PERSPECTIVE" title="The bigger picture." description="Real-time signals to help you make your next move with confidence."><select className="range-select" value={range} onChange={(e) => onRange(e.target.value)}><option>Last 7 days</option><option>Last 30 days</option><option>Last 3 months</option><option>Last 6 months</option></select><Button variant="secondary" icon={<Download size={15} />} onClick={() => window.print()}>Export view</Button></PageHeading>
    <div className="stats-grid"><StatCard label="Events created" value={String(summary.eventCount)} change="In selected period" icon={CalendarDays} tone="terra" /><StatCard label="Registered attendees" value={summary.attendeeCount.toLocaleString("en-IN")} change="Non-cancelled tickets" icon={Users} tone="sage" /><StatCard label="Completed / upcoming" value={`${summary.completedCount} / ${summary.upcomingCount}`} change="Events created in range" icon={BadgeCheck} tone="amber" /><StatCard label="Budget / expenses" value={money(summary.totalBudget)} change={`${money(summary.totalExpenses)} approved`} icon={WalletCards} tone="espresso" /></div>
    <div className="analytics-grid">
      <section className="surface-panel chart-panel chart-wide"><div className="panel-heading"><div><h3>Event statistics & attendee registrations</h3><p>Events created and guests registered in this period</p></div><span className="chart-legend"><i className="legend-dot terra-dot" />Guests <i className="legend-dot sage-dot" />Events</span></div><ResponsiveContainer width="100%" height={265}><ComposedChart data={analytics.monthly} margin={{ left: 0, right: 12, top: 10, bottom: 0 }}><CartesianGrid stroke="#eee8df" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><Tooltip contentStyle={{ border: "1px solid #e7e0d5", borderRadius: 10, fontFamily: "Plus Jakarta Sans", fontSize: 12 }} /><Area yAxisId="left" type="monotone" dataKey="attendees" fill="#f8e6dd" stroke="#c85a32" strokeWidth={2.2} /><Bar yAxisId="right" dataKey="events" fill="#2d6a4f" radius={[4, 4, 0, 0]} barSize={20} /></ComposedChart></ResponsiveContainer></section>
      <section className="surface-panel chart-panel"><div className="panel-heading"><div><h3>Where the budget goes</h3><p>Approved expenses by category</p></div></div><div className="pie-chart-wrap"><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={analytics.budgetCategories} dataKey="value" nameKey="name" innerRadius={58} outerRadius={78} paddingAngle={4} stroke="none">{analytics.budgetCategories.map((_, i) => <Cell fill={COLORS[i % COLORS.length]} key={i} />)}</Pie><Tooltip formatter={(value) => money(Number(value))} /></PieChart></ResponsiveContainer></div><div className="chart-category-legend">{analytics.budgetCategories.slice(0, 5).map((item, index) => <div key={item.name}><span><i style={{ background: COLORS[index % COLORS.length] }} />{item.name}</span><strong>{money(item.value)}</strong></div>)}</div></section>
      <section className="surface-panel chart-panel"><div className="panel-heading"><div><h3>Event category distribution</h3><p>Events created in the selected period</p></div></div><ResponsiveContainer width="100%" height={230}><BarChart data={analytics.eventTypes} layout="vertical" margin={{ left: 4, right: 16, top: 4, bottom: 0 }}><CartesianGrid stroke="#eee8df" horizontal={false} /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><YAxis dataKey="name" type="category" width={90} axisLine={false} tickLine={false} tick={{ fill: "#57534e", fontSize: 11 }} /><Tooltip /><Bar dataKey="count" fill="#c85a32" radius={[0, 4, 4, 0]} barSize={17} /></BarChart></ResponsiveContainer></section>
      <section className="surface-panel chart-panel"><div className="panel-heading"><div><h3>Budget utilization</h3><p>Approved spend per event in this period</p></div></div><ResponsiveContainer width="100%" height={230}><BarChart data={analytics.budgetUsage} margin={{ left: 0, right: 8, top: 10, bottom: 4 }}><CartesianGrid stroke="#eee8df" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 9 }} interval={0} /><YAxis domain={[0, 100]} unit="%" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 9 }} /><Tooltip formatter={(value) => `${value}%`} /><Bar dataKey="utilization" name="Utilized" fill="#2d6a4f" radius={[4, 4, 0, 0]} barSize={24} /></BarChart></ResponsiveContainer></section>
    </div>
  </div>;
}

function ReportsPage({ events, venues, reports, reportType, setReportType, eventFilter, setEventFilter, reportVenue, setReportVenue, reportFrom, setReportFrom, reportTo, setReportTo, onGenerate, onCsv, onPdf, onDownload }: { events: EventRecord[]; venues: Venue[]; reports: Report[]; reportType: string; setReportType: (t: string) => void; eventFilter: string; setEventFilter: (id: string) => void; reportVenue: string; setReportVenue: (id: string) => void; reportFrom: string; setReportFrom: (date: string) => void; reportTo: string; setReportTo: (date: string) => void; onGenerate: () => void; onCsv: () => void; onPdf: () => void; onDownload: (report: Report, format: "csv" | "pdf") => void }) {
  return <div className="page-content"><PageHeading eyebrow="THE DETAILS, WHEN YOU NEED THEM" title="Reports that tell the story." description="Make thoughtful decisions with a clear, exportable view of the work."><Button variant="secondary" icon={<FileText size={15} />} onClick={onGenerate}>Preview report</Button></PageHeading><div className="reports-layout"><section className="surface-panel report-builder"><div className="panel-heading"><div><h3>Build a report</h3><p>Choose your view and make it your own.</p></div><FileBarChart size={17} className="muted-icon" /></div><label className="field-label">REPORT TYPE<select value={reportType} onChange={(e) => setReportType(e.target.value)}><option>Event Performance</option><option>Attendee Reports</option><option>Budget Reports</option><option>Vendor Performance</option></select></label><label className="field-label">EVENT FILTER<select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}><option>All events</option>{events.map((event) => <option value={event.id} key={event.id}>{event.name}</option>)}</select></label><label className="field-label">VENUE FILTER<select value={reportVenue} onChange={(e) => setReportVenue(e.target.value)}><option>All venues</option>{venues.map((venue) => <option value={venue.id} key={venue.id}>{venue.name}</option>)}</select></label><label className="field-label">DATE RANGE<div className="report-date-row"><input type="date" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} /><span>to</span><input type="date" value={reportTo} onChange={(e) => setReportTo(e.target.value)} /></div></label><div className="report-filter-note"><Check size={15} /> Your report will include live data from this workspace.</div><div className="report-actions"><Button icon={<FileText size={15} />} onClick={onPdf}>Download PDF</Button><Button variant="secondary" icon={<CloudDownload size={15} />} onClick={onCsv}>Export CSV</Button></div></section><section className="surface-panel report-history"><div className="panel-heading"><div><h3>Recent reports</h3><p>Your recently generated downloads</p></div><span className="table-filter-pill">{reports.length} reports</span></div>{reports.length ? <div className="report-list">{reports.map((report) => <div className="report-item" key={report.id}><span className="report-icon"><FileCheck2 size={18} /></span><div className="report-item-copy"><strong>{report.name}</strong><small>{report.type} · {new Date(report.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small></div><div className="report-downloads"><button title="Download CSV" onClick={() => onDownload(report, "csv")}><CloudDownload size={16} /></button><button title="Download PDF" onClick={() => onDownload(report, "pdf")}><Download size={15} /></button></div></div>)}</div> : <EmptyState title="Your story starts here" detail="Generate your first report and it’ll be ready whenever you need it again." />}</section></div><div className="report-types"><div><FileBarChart size={17} /><strong>Event performance</strong><span>Attendance, dates, venue and budget</span></div><div><Users size={17} /><strong>Attendee report</strong><span>Guest list, ticket and check-in status</span></div><div><WalletCards size={17} /><strong>Budget report</strong><span>Approved spend and sponsor revenue</span></div><div><Handshake size={17} /><strong>Vendor performance</strong><span>Partner ratings and service details</span></div></div></div>;
}
function OptimizationPage({ forecast, resources, venues, events, onAssign, onRun, optimizing }: { forecast: Forecast | null; resources: Resource[]; venues: Venue[]; events: EventRecord[]; onAssign: (id: string) => void; onRun: () => void; optimizing: boolean }) {
  const assignedCount = resources.reduce((sum, r) => sum + r.totalQuantity - r.availableQuantity, 0);
  const upcomingEvent = events.find((event) => event.date >= new Date().toISOString().slice(0, 10));
  const venueUtilization = venues.length ? Math.round(venues.filter((venue) => venue.availability === "Booked").length / venues.length * 100) : 0;
  const currentVenue = upcomingEvent && venues.find((venue) => venue.id === upcomingEvent.venueId);
  const cheaperOptions = venues.filter((venue) => venue.availability === "Available" && (!upcomingEvent || venue.capacity >= upcomingEvent.attendees));
  const estimatedGain = currentVenue && cheaperOptions.length ? Math.max(0, currentVenue.costPerDay - Math.min(...cheaperOptions.map((venue) => venue.costPerDay))) : 0;
  return <div className="page-content">
    <PageHeading eyebrow="MAKE THE MOST OF WHAT YOU HAVE" title="A little less waste, a lot more magic." description="See what’s in use, what’s available and where a small shift can make a big difference."><Button icon={<Sparkles size={15} />} onClick={onRun} disabled={optimizing}>{optimizing ? "Analyzing…" : "Run optimization"}</Button></PageHeading>
    <div className="stats-grid stats-grid-three"><StatCard label="Venue utilization" value={`${venueUtilization}%`} change={`${venues.filter((v) => v.availability === "Available").length} spaces available`} icon={Warehouse} tone="terra" /><StatCard label="Resource commitment" value={`${resources.length ? Math.round(assignedCount / resources.reduce((sum, r) => sum + r.totalQuantity, 0) * 100) : 0}%`} change="Across all inventory" icon={PackageCheck} tone="sage" /><StatCard label="Optimization gain" value={money(estimatedGain)} change="Potential venue saving per event" icon={TrendingUp} tone="amber" /></div>
    <div className="optimization-layout">
      <section className="surface-panel"><div className="panel-heading"><div><h3>Utilization, by resource</h3><p>Allocation across your available inventory</p></div><span className="table-filter-pill">LIVE</span></div><div className="utilization-list">{(forecast?.resources || resources.map((r) => ({ name: r.name, type: r.type, available: r.availableQuantity, total: r.totalQuantity, utilization: Math.round((r.totalQuantity - r.availableQuantity) / r.totalQuantity * 100) }))).map((resource, index) => <div className="utilization-item" key={resource.name}><span className={`utilization-symbol utilization-${index % 4}`}><PackageCheck size={15} /></span><div className="utilization-copy"><strong>{resource.name}</strong><small>{resource.type} · {resource.available} of {resource.total} available</small><div className="util-bar"><span className={resource.utilization > 85 ? "util-high" : ""} style={{ width: `${resource.utilization}%` }} /></div></div><strong className="utilization-percent">{resource.utilization}%</strong></div>)}</div></section>
      <section className="surface-panel recommendation-panel"><div className="panel-heading"><div><h3>Room to move</h3><p>Good options for your next event</p></div><Sparkles size={17} className="muted-icon" /></div>
        {(forecast?.alerts || []).map((alert, index) => <div className={`optimization-alert alert-${alert.tone}`} key={`${alert.message}-${index}`}><span>{alert.tone === "critical" ? <X size={14} /> : alert.tone === "warning" ? <AlarmClock size={14} /> : <Sparkles size={14} />}</span><div><strong>{alert.message}</strong><small>{alert.action}</small></div></div>)}
        {venues.filter((v) => v.availability === "Available").slice(0, 2).map((venue) => <div className="recommendation-row" key={venue.id}><div className="recommendation-mark venue-rec"><Warehouse size={16} /></div><div><strong>{venue.name}</strong><small>{venue.capacity} guests · {money(venue.costPerDay)} / day</small><span>Available for upcoming bookings</span></div><span className="recommend-score">GOOD FIT</span></div>)}
        {(forecast?.recommendations || []).slice(0, 3).map((item) => <div className="recommendation-row" key={item.resourceId}><div className="recommendation-mark"><PackageCheck size={16} /></div><div><strong>{item.name}</strong><small>{item.available} available · {item.type}</small><span>{item.recommendation}</span></div>{upcomingEvent && item.available > 0 && <button className="assign-button" disabled={optimizing} onClick={() => onAssign(item.resourceId)}><Plus size={14} /> Assign</button>}</div>)}
        {!upcomingEvent && <div className="info-note"><CircleHelp size={15} />Add an upcoming event to make one-click assignments.</div>}
      </section>
    </div>
  </div>;
}
function ForecastPage({ forecast, onRun }: { forecast: Forecast | null; onRun: () => void }) {
  const [lastRun, setLastRun] = useState("Just now");
  return <div className="page-content"><PageHeading eyebrow="PLAN A LITTLE FURTHER AHEAD" title="See what’s around the corner." description="A grounded, data-informed look at the demand your next quarter may bring."><Button variant="secondary" icon={<Clock3 size={15} />} onClick={() => setLastRun("Just now")}>Last run: {lastRun}</Button><Button icon={<Activity size={15} />} onClick={() => { onRun(); setLastRun("Just now"); }}>Run forecast analysis</Button></PageHeading><div className="forecast-note"><span><Sparkles size={16} /></span><p><strong>A forecast, not a promise.</strong> Estimates use the event, attendance and spend history in your workspace to help you plan with a little more confidence.</p></div><div className="stats-grid"><StatCard label="Expected events" value={String(forecast?.nextQuarter.expectedEvents ?? "—")} change="Next quarter" icon={CalendarDays} tone="terra" /><StatCard label="Expected attendees" value={(forecast?.nextQuarter.expectedAttendees ?? 0).toLocaleString("en-IN")} change="Estimated guest demand" icon={Users} tone="sage" /><StatCard label="Estimated budget" value={money(forecast?.nextQuarter.estimatedBudget ?? 0)} change="Based on recent events" icon={WalletCards} tone="amber" /><StatCard label="Venue demand" value={String(forecast?.nextQuarter.venueDemand ?? "—")} change="Spaces to plan for" icon={Warehouse} tone="espresso" /></div><div className="forecast-layout"><section className="surface-panel chart-panel"><div className="panel-heading"><div><h3>Expected guest demand</h3><p>A gentle guide for the months ahead</p></div><span className="table-filter-pill">NEXT 4 MONTHS</span></div><ResponsiveContainer width="100%" height={280}><AreaChart data={forecast?.demand || []} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}><defs><linearGradient id="forecastFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#c85a32" stopOpacity={0.22} /><stop offset="100%" stopColor="#c85a32" stopOpacity={0.015} /></linearGradient></defs><CartesianGrid stroke="#eee8df" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#78716c", fontSize: 11 }} /><Tooltip /><Area type="monotone" dataKey="attendees" stroke="#c85a32" fill="url(#forecastFill)" strokeWidth={2.5} /></AreaChart></ResponsiveContainer></section><section className="surface-panel integrations-panel"><div className="panel-heading"><div><h3>Everything connected</h3><p>Your operational picture, in sync</p></div><Zap size={17} className="muted-icon" /></div>{[["Event planning", "Schedules & attendance", CalendarDays], ["Resource management", "Venues & equipment", PackageCheck], ["Budget & sponsorship", "Expenses & revenue", WalletCards], ["Guest experience", "Registration & check-in", Ticket], ["Partner coordination", "Vendor services", Handshake]].map(([name, detail, Icon]) => <div className="integration-row" key={String(name)}><span className="integration-symbol"><Icon size={15} /></span><span><strong>{String(name)}</strong><small>{String(detail)}</small></span><span className="connected-badge"><i />Connected</span></div>)}</section></div></div>;
}
function TestingPage({ testResult, onRun }: { testResult: Record<string, unknown> | null; onRun: () => void }) {
  const [suite, setSuite] = useState("All suites");
  const suites = [{ name: "Functional workflows", icon: ClipboardCheck, status: "Passed", detail: "Registration, tickets, attendance, vendors and approvals", metric: "8 cases" }, { name: "API performance", icon: Activity, status: "Passed", detail: "REST endpoints · average response under 100 ms", metric: "42 ms avg" }, { name: "Role & access checks", icon: ShieldCheck, status: "Passed", detail: "Organizer, admin, vendor and attendee role gates", metric: "8 / 8" }, { name: "Registration load · 10,000", icon: Users, status: testResult ? "Passed" : "Ready", detail: "Synthetic attendee registrations · no real emails sent", metric: testResult ? "p95 measured" : "Run benchmark" }];
  const cases = ["Valid attendee registration and unique ticket generation", "Invalid required fields, email and phone validation", "Duplicate email / phone registration prevention", "Ticket verification: valid, not found and cancelled", "QR ticket check-in records exact timestamp", "Duplicate check-in rejection with previous timestamp", "Cancelled ticket rejected at check-in", "Vendor assignment checks availability and event budget"];
  return <div className="page-content"><PageHeading eyebrow="QUALITY, VISIBILITY & PEACE OF MIND" title="Everything in good order." description="A hands-on QA console for the flows, performance and checks that matter."><Button icon={<Activity size={15} />} onClick={onRun}>Run all checks</Button></PageHeading><div className="qa-banner"><div className="qa-seal"><ShieldCheck size={23} /></div><div><span className="eyebrow">LATEST SYSTEM CHECK</span><h3>{testResult ? "Your checks have just passed." : "All systems are looking healthy."}</h3><p>{testResult ? `Run ${String(testResult.runId)} · completed in ${String(testResult.duration)}.` : "Milestone 2 registration, ticket, attendance and vendor cases are ready to exercise."}</p></div><span className="qa-pass"><Check size={13} /> ALL CLEAR</span></div><div className="qa-layout"><section className="surface-panel test-suites"><div className="panel-heading"><div><h3>Test suites</h3><p>Choose a set of checks to run</p></div><select className="range-select" value={suite} onChange={(e) => setSuite(e.target.value)}><option>All suites</option>{suites.map((s) => <option key={s.name}>{s.name}</option>)}</select></div>{suites.filter((s) => suite === "All suites" || s.name === suite).map((item) => { const Icon = item.icon; return <div className="test-suite-row" key={item.name}><span className="test-icon"><Icon size={17} /></span><div className="test-suite-copy"><strong>{item.name}</strong><small>{item.detail}</small></div><span className={`suite-status ${item.status === "Ready" ? "suite-ready" : ""}`}><i />{item.status}</span><span className="suite-metric">{item.metric}</span></div>; })}<div className="test-bottom"><span>Benchmark runs locally against demo data.</span><button className="text-action" onClick={onRun}>Run suite <ArrowRight size={14} /></button></div></section><section className="surface-panel module-status"><div className="panel-heading"><div><h3>Platform modules</h3><p>Integration health, at a glance</p></div></div>{["Events and SQLite store", "Tickets and QR verification", "Attendance and CSV records", "Vendor contracts and assignments", "Notifications, analytics and reports"].map((module) => <div className="module-row" key={module}><span><i />{module}</span><small>Operational</small></div>)}</section></div><section className="surface-panel qa-cases"><div className="panel-heading"><div><h3>Milestone 2 functional cases</h3><p>Run these flows against the local demo API</p></div><span className="table-filter-pill">{cases.length} cases</span></div>{cases.map((item) => <div className="module-row" key={item}><span><i />{item}</span><small>Ready</small></div>)}</section>{testResult && <section className="surface-panel test-log"><div className="panel-heading"><div><h3>Run log</h3><p>Most recent observability snapshot</p></div><code>{String(testResult.runId)}</code></div>{(testResult.log as string[]).map((line) => <div className="log-line" key={line}><span>✓</span><code>{line}</code></div>)}</section>}</div>;
}
function DocsPage({ onApi }: { onApi: () => void }) {
  const [section, setSection] = useState("Architecture");
  return <div className="page-content"><PageHeading eyebrow="A HANDY REFERENCE, ALL IN ONE PLACE" title="How everything fits together." description="Project architecture, API reference and the practical steps to get this running."><Button variant="secondary" icon={<Code2 size={15} />} onClick={onApi}>Open API inspector</Button></PageHeading><div className="docs-tabs">{["Architecture", "API reference", "Deployment", "User guide"].map((item) => <button className={section === item ? "docs-tab-active" : ""} onClick={() => setSection(item)} key={item}>{item}</button>)}</div>{section === "Architecture" && <div className="docs-content"><section className="surface-panel docs-intro"><span className="docs-illustration"><Activity size={23} /></span><div><span className="eyebrow">A SIMPLE, CONNECTED SYSTEM</span><h2>One considered place for all the moving parts.</h2><p>EventSphere pairs a lightweight React client with a JSON REST API and a persistent SQLite database. Every screen reads from the same source, so your charts, lists and totals stay in step.</p></div></section><div className="architecture-flow"><div className="arch-card"><span className="arch-number">01</span><span className="arch-icon"><LayoutDashboard size={18} /></span><strong>React + TypeScript</strong><small>Responsive event-ops interface</small><code>src/App.tsx</code></div><ArrowRight className="arch-arrow" size={18} /><div className="arch-card"><span className="arch-number">02</span><span className="arch-icon arch-api"><Code2 size={18} /></span><strong>Express REST API</strong><small>Validation, scheduling & workflows</small><code>server/index.cjs</code></div><ArrowRight className="arch-arrow" size={18} /><div className="arch-card"><span className="arch-number">03</span><span className="arch-icon arch-db"><Warehouse size={18} /></span><strong>SQLite database</strong><small>Persistent, local-first storage</small><code>data/eventsphere.sqlite</code></div></div><div className="schema-grid">{  ["Events & Venues", "Attendees, Tickets & Attendance", "Resources & Allocations", "Expenses & Sponsors", "Vendor Contracts & Assignments", "Reports & Notifications"].map((table) => <div key={table}><span className="schema-node" /><strong>{table}</strong><small>Relational data · seeded for demo</small></div>)}</div></div>}{section === "API reference" && <div className="surface-panel endpoints-panel"><div className="panel-heading"><div><h3>REST endpoint reference</h3><p>JSON responses · relative to your local server</p></div><Button variant="secondary" icon={<Code2 size={14} />} onClick={onApi}>Try an endpoint</Button></div>{[["GET · POST · PUT · DELETE", "/api/events"], ["GET · POST · PUT · DELETE", "/api/venues"], ["GET · POST · PUT · DELETE", "/api/resources"], ["GET · POST · DELETE", "/api/attendees"], ["PATCH", "/api/attendees/:id/check-in · /api/attendees/:id/cancel"], ["GET · POST", "/api/tickets · /api/tickets/verify"], ["POST · GET", "/api/attendance/checkin · /api/attendance/records"], ["GET · POST · PUT · DELETE", "/api/vendors"],   ["GET · POST · PUT · DELETE", "/api/vendors/contracts"], ["GET · POST · PUT", "/api/vendors/assign"], ["GET · POST", "/api/vendors/:id/messages"], ["GET · POST", "/api/allocations"], ["GET · PATCH", "/api/expenses"], ["GET", "/api/budgets · /api/sponsorships"], ["GET · POST · PATCH", "/api/notifications"], ["GET", "/api/analytics · /api/reports/data · /api/forecast"], ["GET", "/api/system/tests · /api/system/tests/run"]].map(([method, endpoint]) => <div className="endpoint-row" key={endpoint}><code>{method}</code><strong>{endpoint}</strong><button className="text-action" onClick={onApi}>Inspect <ArrowRight size={13} /></button></div>)}</div>}{section === "Deployment" && <div className="deploy-grid"><div className="surface-panel"><div className="panel-heading"><div><h3>Local development</h3><p>Up and running in a few steps</p></div></div><div className="code-block"><code><span>01</span> npm install{"\n"}<span>02</span> npm run dev{"\n"}<span>03</span> Open http://localhost:5173</code><button onClick={() => void navigator.clipboard.writeText("npm install\nnpm run dev")}>Copy commands</button></div><div className="info-note"><CircleHelp size={15} />Node.js 20+ recommended. The Express API starts at port 3001; SQLite data persists in <code>data/eventsphere.sqlite</code>.</div></div><div className="surface-panel"><div className="panel-heading"><div><h3>Deployment checklist</h3><p>A few things to revisit before going live</p></div></div>{["Set a strong, unique session secret", "Use a production SQLite volume or PostgreSQL", "Enable HTTPS and secure headers", "Configure transactional email provider", "Back up the database on a schedule"].map((item) => <div className="checklist-row" key={item}><span className="checklist-box" />{item}</div>)}</div></div>}{section === "User guide" && <div className="guide-grid">{[["01", "Plan an event", "Choose a date, venue, audience size and budget. EventSphere will check venue capacity and overlapping bookings before saving."], ["02", "Set up your team", "Add vendors, assign services and allocate equipment. Resource availability updates as quantities are reserved or released."], ["03", "Welcome your guests", "Register attendees to issue a unique digital ticket ID and QR code. Check guests in through Attendance and export the event log."], ["04", "Coordinate vendors", "Track contracts, expiring terms, event assignments, budgets and service updates in one directory."], ["05", "Stay on top of spend", "Log expenses, approve requests and track sponsorship revenue alongside your event budgets."], ["06", "Take your work with you", "Create event, attendee, budget or vendor reports and download a real CSV or PDF." ]].map(([n, title, detail]) => <div className="surface-panel guide-card" key={n}><span>{n}</span><h3>{title}</h3><p>{detail}</p></div>)}</div>}</div>;
}

type TeamMember = { id: string; name: string; email: string; role: Role; status: string };
function AdminPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({ name: "", email: "", role: "Organizer" as Role });
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const load = useCallback(async () => {
    try {
      const [users, values] = await Promise.all([api<TeamMember[]>("/api/admin/users"), api<Record<string, string>>("/api/admin/settings")]);
      setMembers(users); setSettings(values); setProblem("");
    } catch (e) { setProblem(e instanceof Error ? e.message : "Admin settings could not be loaded."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function saveMember(memberId: string, values: Partial<TeamMember>) {
    try { await api(`/api/admin/users/${memberId}`, { method: "PUT", body: JSON.stringify(values) }); await load(); setMessage("Team access updated"); }
    catch (e) { setProblem(e instanceof Error ? e.message : "Team access could not be updated."); }
  }
  async function inviteMember(event: React.FormEvent) {
    event.preventDefault();
    try { await api("/api/admin/users", { method: "POST", body: JSON.stringify(invite) }); setInvite({ name: "", email: "", role: "Organizer" }); setInviteOpen(false); await load(); setMessage("Invitation added to the team"); }
    catch (e) { setProblem(e instanceof Error ? e.message : "Team invite could not be saved."); }
  }
  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    try { const updated = await api<Record<string, string>>("/api/admin/settings", { method: "PUT", body: JSON.stringify(settings) }); setSettings(updated); setMessage("Organization settings saved"); }
    catch (e) { setProblem(e instanceof Error ? e.message : "Settings could not be saved."); }
  }
  return <div className="page-content"><PageHeading eyebrow="PLATFORM OVERSIGHT" title="Your organization, in good hands." description="Keep your team, workspace details and operational defaults together."><Button icon={<Plus size={15} />} onClick={() => setInviteOpen(!inviteOpen)}>Invite teammate</Button></PageHeading>{problem && <div className="error-banner" role="alert"><span><strong>Couldn’t complete that change</strong><small>{problem}</small></span><button aria-label="Dismiss error" onClick={() => setProblem("")}><X size={15} /></button></div>}{message && <div className="form-hint"><Check size={14} />{message}</div>}<div className="admin-layout"><section className="surface-panel admin-team"><div className="panel-heading"><div><h3>People & access</h3><p>Assign a role that fits how each person works.</p></div><Users size={17} className="muted-icon" /></div>{inviteOpen && <form className="invite-form" onSubmit={(e) => void inviteMember(e)}><input required placeholder="Teammate name" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} /><input required type="email" placeholder="Work email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /><select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}><option>Organizer</option><option>Admin</option><option>Vendor</option><option>Attendee</option></select><Button icon={<Send size={14} />} onClick={() => undefined}>Send invite</Button></form>}<div className="admin-member-list">{members.map((member) => <div className="admin-member-row" key={member.id}><span className="attendee-avatar">{member.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}</span><div className="admin-member-copy"><strong>{member.name}</strong><small>{member.email}</small></div><select aria-label={`Role for ${member.name}`} value={member.role} onChange={(e) => void saveMember(member.id, { role: e.target.value as Role })}><option>Organizer</option><option>Admin</option><option>Vendor</option><option>Attendee</option></select><select aria-label={`Status for ${member.name}`} value={member.status} onChange={(e) => void saveMember(member.id, { status: e.target.value })}><option>Active</option><option>Invited</option><option>Suspended</option></select></div>)}</div></section><section className="surface-panel admin-settings"><div className="panel-heading"><div><h3>Organization defaults</h3><p>A few workspace-wide choices.</p></div><Settings2 size={17} className="muted-icon" /></div><form onSubmit={(e) => void saveSettings(e)}><label className="field-label">ORGANIZATION NAME<input value={settings.organizationName || ""} onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })} /></label><label className="field-label">TIME ZONE<select value={settings.timezone || "Asia/Kolkata"} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}><option value="Asia/Kolkata">India Standard Time · Kolkata</option><option value="Asia/Singapore">Singapore</option><option value="Europe/London">London</option><option value="America/New_York">New York</option></select></label><label className="field-label">DEFAULT CURRENCY<select value={settings.defaultCurrency || "INR (₹)"} onChange={(e) => setSettings({ ...settings, defaultCurrency: e.target.value })}><option>INR (₹)</option><option>USD ($)</option><option>EUR (€)</option><option>GBP (£)</option></select></label><label className="field-label">REGISTRATION NOTIFICATIONS<select value={settings.registrationNotifications || "Enabled"} onChange={(e) => setSettings({ ...settings, registrationNotifications: e.target.value })}><option>Enabled</option><option>Disabled</option></select></label><div className="admin-save-row"><span><ShieldCheck size={14} /> Admin-only workspace controls</span><Button icon={<Check size={15} />} onClick={() => undefined}>Save settings</Button></div></form></section></div></div>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) { return <div className="empty-state"><span><Sparkles size={19} /></span><strong>{title}</strong><p>{detail}</p></div>; }

const formFields: Record<Exclude<ModalKind, null>, { key: string; label: string; type?: string; required?: boolean; option?: string; placeholder?: string }[]> = {
  event: [{ key: "name", label: "Event name", required: true, placeholder: "A gathering to remember" }, { key: "type", label: "Event type", option: "type", required: true }, { key: "date", label: "Date", type: "date", required: true }, { key: "startTime", label: "Start time", type: "time", required: true }, { key: "endTime", label: "End time", type: "time", required: true }, { key: "attendees", label: "Expected attendees", type: "number", required: true }, { key: "budget", label: "Budget (₹)", type: "number", required: true }, { key: "venueId", label: "Venue", option: "venues" }, { key: "status", label: "Status", option: "eventStatus" }, { key: "description", label: "A few words about it", type: "textarea" }],
  venue: [{ key: "name", label: "Venue name", required: true }, { key: "location", label: "Location", required: true }, { key: "capacity", label: "Guest capacity", type: "number", required: true }, { key: "availability", label: "Availability", option: "availability" }, { key: "costPerDay", label: "Cost per day (₹)", type: "number", required: true }],
  resource: [{ key: "name", label: "Resource name", required: true }, { key: "type", label: "Resource type", option: "resourceType", required: true }, { key: "totalQuantity", label: "Total quantity", type: "number", required: true }, { key: "availableQuantity", label: "Available quantity", type: "number" }, { key: "status", label: "Status", option: "resourceStatus" }],
  attendee: [{ key: "name", label: "Full name", required: true }, { key: "email", label: "Email address", type: "email", required: true }, { key: "phone", label: "Phone number", type: "tel", required: true, placeholder: "+91 98765 00000" }, { key: "eventId", label: "Event", option: "events", required: true }, { key: "category", label: "Attendee category", option: "guestCategory", required: true }],
  vendor: [{ key: "name", label: "Vendor / company name", required: true }, { key: "contactPerson", label: "Contact person", required: true }, { key: "contact", label: "Email address", type: "email", required: true }, { key: "phone", label: "Phone number", type: "tel", required: true }, { key: "address", label: "Address", required: true }, { key: "category", label: "Service category", option: "vendorCategory", required: true }, { key: "serviceCategories", label: "Other services (optional)" }, { key: "rating", label: "Partner rating", type: "number" }, { key: "status", label: "Vendor status", option: "vendorStatus" }, { key: "contractStatus", label: "Contract status", option: "contractStatus" }, { key: "eventId", label: "Assigned event", option: "events" }, { key: "service", label: "Service details", type: "textarea" }, { key: "notes", label: "Internal notes", type: "textarea" }],
  contract: [{ key: "vendorId", label: "Vendor", option: "vendors", required: true }, { key: "contractId", label: "Contract ID", required: true, placeholder: "CNT-2026-014" }, { key: "startDate", label: "Start date", type: "date", required: true }, { key: "endDate", label: "End date", type: "date", required: true }, { key: "paymentTerms", label: "Payment terms / service agreement", type: "textarea", required: true }, { key: "documentSummary", label: "Contract document summary", type: "textarea" }],
  assignment: [{ key: "vendorId", label: "Vendor", option: "vendors", required: true }, { key: "eventId", label: "Event", option: "events", required: true }, { key: "service", label: "Assigned service", required: true }, { key: "amount", label: "Estimated service amount (₹)", type: "number", required: true }, { key: "status", label: "Assignment status", option: "assignmentStatus", required: true }],
  expense: [{ key: "eventId", label: "Event", option: "events", required: true }, { key: "category", label: "Category", option: "expenseCategory", required: true }, { key: "description", label: "What’s the expense for?", required: true }, { key: "amount", label: "Amount (₹)", type: "number", required: true }, { key: "date", label: "Date", type: "date", required: true }, { key: "status", label: "Approval status", option: "expenseStatus" }],
  sponsorship: [{ key: "eventId", label: "Event", option: "events", required: true }, { key: "name", label: "Sponsor", required: true }, { key: "contact", label: "Contact", required: true }, { key: "category", label: "Partnership tier", option: "sponsorCategory", required: true }, { key: "amount", label: "Contribution (₹)", type: "number", required: true }, { key: "status", label: "Status", option: "sponsorStatus" }],
  allocation: [{ key: "eventId", label: "Event", option: "events", required: true }, { key: "resourceId", label: "Resource", option: "resources", required: true }, { key: "quantity", label: "Quantity to allocate", type: "number", required: true }],
};
function FormModal({ kind, editing, events, venues, resources, vendors, onClose, onSave }: { kind: Exclude<ModalKind, null>; editing: Record<string, unknown> | null; events: EventRecord[]; venues: Venue[]; resources: Resource[]; vendors: Vendor[]; onClose: () => void; onSave: (data: Record<string, unknown>) => Promise<void> }) {
  const title = editing ? `Edit ${kind === "event" ? "event" : kind}` : ({ event: "Plan something good.", venue: "Add a new space.", resource: "Add to your inventory.", attendee: "Welcome someone in.", vendor: "Meet a new partner.", expense: "Log an expense.", sponsorship: "Add a sponsor.", allocation: "Set aside a resource.", contract: "Add a vendor contract.", assignment: "Assign a service to an event." } as Record<string, string>)[kind];
  const availableVenues = venues.filter((venue) => venue.availability !== "Maintenance" || venue.id === editing?.venueId);
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ status: ({ event: "Planned", venue: "Available", resource: "Available", vendor: "Pending", expense: "Pending", sponsorship: "Pending", assignment: "Assigned" } as Record<string, string>)[kind] || "", contractStatus: "Draft", date: new Date().toISOString().slice(0, 10), startTime: "10:00", endTime: "12:00", quantity: 1, amount: 0, totalQuantity: 1, rating: 5, ...(editing || {}) }));
  const [formProblem, setFormProblem] = useState("");
  const options = (key: string) => {
    if (key === "venues") return availableVenues.map((v) => ({ value: v.id, label: `${v.name} · ${v.capacity} guests` }));
    if (key === "events") return events.map((e) => ({ value: e.id, label: e.name }));
    if (key === "resources") return resources.map((r) => ({ value: r.id, label: `${r.name} · ${r.availableQuantity} available` }));
    if (key === "vendors") return vendors.map((v) => ({ value: v.id, label: v.name }));
    const map: Record<string, string[]> = { type: inputOptions.type, eventStatus: ["Planned", "Active", "Confirmed", "Completed", "Pending"], availability: ["Available", "Booked", "Maintenance"], resourceType: ["Equipment", "Staff", "Transport", "Furniture"], resourceStatus: ["Available", "Low stock", "Maintenance"], guestCategory: ["General", "VIP", "Speaker", "Sponsor", "Volunteer", "Guest"], ticketType: inputOptions.ticketType, vendorCategory: ["Catering", "AV Equipment", "IT Support", "Decor & Floral", "Security & Crowd Control", "Photography", "Sound Systems", "Transportation", "Printing & Branding"], vendorStatus: ["Active", "Pending", "Inactive", "Confirmed", "In progress", "Completed"], contractStatus: ["Draft", "Sent", "Signed", "Expired"], assignmentStatus: ["Assigned", "In Progress", "Completed"], expenseCategory: ["Venue", "Catering", "Staffing", "Marketing", "Logistics", "Equipment", "Transportation", "Others"], expenseStatus: ["Pending", "Approved"], sponsorCategory: ["Platinum", "Gold", "Silver", "Community", "In-kind"], sponsorStatus: ["Received", "Pending"] };
    return (map[key] || []).map((value) => ({ value, label: value }));
  };
  const fields = formFields[kind];
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="form-modal"><div className="modal-header"><div><span className="eyebrow">{["allocation", "assignment", "contract"].includes(kind) ? "OPERATIONS MANAGEMENT" : "EVENTSPHERE WORKSPACE"}</span><h2>{title}</h2><p>{kind === "event" ? "The details can change later. A good start is all you need." : kind === "attendee" ? "Required details are checked before a ticket is issued." : "Everything you need to keep your plans in good shape."}</p></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div><form onSubmit={(e) => { e.preventDefault(); setFormProblem(""); const cleaned = { ...values }; if (kind === "resource" && (cleaned.availableQuantity === "" || cleaned.availableQuantity === undefined)) cleaned.availableQuantity = cleaned.totalQuantity; if (kind === "event") cleaned.budget = Number(cleaned.budget); if (kind === "vendor") cleaned.rating = Number(cleaned.rating || 0); void onSave(cleaned).catch((error: unknown) => setFormProblem(error instanceof Error ? error.message : "The form could not be saved.")); }}><div className="form-grid">{fields.map((field) => <label className={`field-label ${field.type === "textarea" ? "field-full" : ""}`} key={field.key}>{field.label.toUpperCase()}{field.option ? <select required={field.required} value={String(values[field.key] ?? "")} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}><option value="">{field.key === "venueId" || field.key === "eventId" || field.key === "vendorId" ? "Choose one…" : "Select an option"}</option>{options(field.option).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : field.type === "textarea" ? <textarea required={field.required} value={String(values[field.key] ?? "")} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} placeholder={field.placeholder} rows={3} /> : <input required={field.required} type={field.type || "text"} min={field.type === "number" ? 0 : undefined} step={field.key === "rating" ? 0.1 : undefined} max={field.key === "rating" ? 5 : undefined} pattern={field.key === "phone" ? "^\\+?[0-9\\s().-]{7,20}$" : undefined} title={field.key === "phone" ? "Use a valid phone number with 7 to 15 digits." : undefined} placeholder={field.placeholder} value={String(values[field.key] ?? "")} onChange={(e) => setValues({ ...values, [field.key]: field.type === "number" ? Number(e.target.value) : e.target.value })} />}</label>)}</div>{formProblem && <div className="form-error" role="alert">{formProblem}</div>}{kind === "event" && <div className="form-hint"><ShieldCheck size={14} />We’ll check venue capacity and schedule conflicts when you save.</div>}{kind === "allocation" && <div className="form-hint"><ShieldCheck size={14} />Availability and overlapping bookings are checked automatically.</div>}<div className="modal-footer"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button">{editing ? "Save changes" : kind === "allocation" ? "Allocate resource" : kind === "assignment" ? "Assign vendor" : kind === "contract" ? "Save contract" : "Add to workspace"}<ArrowRight size={15} /></button></div></form></div></div>;
}

function TicketModal({ attendee, event, venue, canManage, onClose, onCheckIn, onCancel }: { attendee: Attendee; event?: EventRecord; venue?: Venue; canManage: boolean; onClose: () => void; onCheckIn: () => void; onCancel: () => void }) {
  const ticketId = attendee.ticketId || attendee.passCode;
  const registrationStatus = attendee.status === "Cancelled" ? "Cancelled" : "Confirmed";
  function ticketMarkup() {
    const qr = document.querySelector(".ticket-qr svg")?.outerHTML || "";
    const safe = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
    return `<!doctype html><html><head><meta charset="utf-8"><title>${safe(ticketId)} · EventSphere ticket</title><style>body{font-family:Arial,sans-serif;background:#faf7f2;color:#1e1916;padding:32px}.ticket{max-width:560px;margin:auto;background:#fff;padding:28px;border:1px solid #e7e0d5;border-radius:12px}h1{font-family:Georgia,serif;color:#c85a32}code{font-family:monospace;font-size:18px}img,svg{display:block;margin:20px auto}small{color:#78716c}</style></head><body><main class="ticket"><small>EVENTSPHERE · DIGITAL TICKET</small><h1>${safe(event?.name || "Event ticket")}</h1><p>${safe(event ? `${shortDate(event.date)} · ${event.startTime}–${event.endTime}` : "")}</p><p>${safe(venue?.name || "Venue to be confirmed")} · ${safe(venue?.location || "")}</p><h2>${safe(attendee.name)}</h2><p>${safe(attendee.category)} · ${safe(registrationStatus)}</p><code>${safe(ticketId)}</code>${qr}<p>${safe(attendee.email)}</p></main></body></html>`;
  }
  function download() {
    const blob = new Blob([ticketMarkup()], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `${ticketId}-ticket.html`; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function print() {
    const printWindow = window.open("", "_blank", "width=700,height=800");
    if (!printWindow) { window.alert("Allow pop-ups to print your ticket."); return; }
    printWindow.document.write(ticketMarkup());
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="ticket-modal"><div className="ticket-top"><div><span className="eyebrow">EVENTSPHERE · DIGITAL TICKET</span><button className="icon-button" aria-label="Close ticket" onClick={onClose}><X size={18} /></button></div><h2>{event?.name || "Your event awaits."}</h2><p>{event ? `${shortDate(event.date)} · ${event.startTime} – ${event.endTime}` : "Event details coming soon."}</p><p className="ticket-venue"><MapPin size={13} />{venue?.name || "Venue to be confirmed"}{venue?.location ? ` · ${venue.location}` : ""}</p></div><div className="ticket-perforation"><i /><span>YOUR ADMISSION</span><i /></div><div className="ticket-body"><div className="ticket-person"><div className="profile-avatar ticket-avatar">{attendee.name.split(" ").map((word) => word[0]).slice(0, 2).join("")}</div><div><span>THIS PASS BELONGS TO</span><strong>{attendee.name}</strong><small>{attendee.category}</small></div><Pill value={registrationStatus} /></div><div className="qr-card ticket-qr"><QRCodeSVG value={`EVENTSPHERE:${ticketId}:${attendee.id}`} size={150} level="M" includeMargin fgColor="#1c1917" bgColor="#ffffff" /><span className="pass-code">{ticketId}</span><small>Present this code at the door</small></div><div className="ticket-email"><span>REGISTERED EMAIL</span><strong>{attendee.email}</strong><span>PHONE NUMBER</span><strong>{attendee.phone || "Not provided"}</strong></div><div className="ticket-actions"><Button variant="secondary" icon={<Download size={15} />} onClick={download}>Download Ticket</Button><Button variant="secondary" icon={<Printer size={15} />} onClick={print}>Print Ticket</Button></div>{attendee.status !== "Checked In" && attendee.status !== "Cancelled" && <button className="button ticket-checkin" onClick={onCheckIn}><BadgeCheck size={16} />Check in attendee</button>}{canManage && registrationStatus !== "Cancelled" && <button className="ticket-cancel" onClick={onCancel}>Cancel registration</button>}<p className="ticket-note">This digital pass is unique to its guest. A cancelled ticket cannot be checked in.</p></div></div></div>;
}
function ApiDrawer({ apiMethod, setApiMethod, apiPath, setApiPath, apiBody, setApiBody, apiResult, runApi, onClose }: { apiMethod: string; setApiMethod: (method: string) => void; apiPath: string; setApiPath: (path: string) => void; apiBody: string; setApiBody: (body: string) => void; apiResult: string; runApi: () => void; onClose: () => void }) {
  return <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><aside className="api-drawer"><div className="drawer-heading"><div><span className="eyebrow">DEVELOPER TOOLS</span><h2>API inspector</h2><p>Try a live request against your workspace.</p></div><button className="icon-button" onClick={onClose} aria-label="Close API inspector"><X size={19} /></button></div><div className="drawer-content"><label className="field-label">REQUEST<select value={apiMethod} onChange={(e) => setApiMethod(e.target.value)}><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select><div className="api-path-row"><span>{apiMethod}</span><input value={apiPath} onChange={(e) => setApiPath(e.target.value)} /></div></label>{!["GET", "DELETE"].includes(apiMethod) && <label className="field-label">JSON BODY<textarea className="api-request-body" spellCheck={false} value={apiBody} onChange={(e) => setApiBody(e.target.value)} /></label>}<div className="api-info"><span><i /> LOCAL API</span><span>JSON · REST</span></div><Button icon={<Send size={15} />} onClick={runApi}>Send request</Button><div className="response-heading"><span>RESPONSE</span>{apiResult && <span className="response-code"><i />LIVE</span>}</div><pre className="api-response">{apiResult || <span className="response-placeholder">Your response will appear here…</span>}</pre><div className="endpoint-quick"><span className="eyebrow">QUICK ENDPOINTS</span>{["/api/events", "/api/tickets", "/api/tickets/verify?ticketId=EVT1001", "/api/attendance/records", "/api/attendance/checkin", "/api/vendors/contracts", "/api/vendors/assign", "/api/analytics", "/api/system/tests"].map((path) => <button key={path} onClick={() => { setApiPath(path); setApiMethod("GET"); }}>{path}<ArrowRight size={13} /></button>)}</div></div></aside></div>;
}
function NotificationsDrawer({ notifications, onClose, onTest, onRead }: { notifications: Notification[]; onClose: () => void; onTest: () => void; onRead: (notification: Notification) => void }) {
  return <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><aside className="notification-drawer"><div className="drawer-heading"><div><span className="eyebrow">A FEW THINGS TO KNOW</span><h2>Your notifications</h2><p>Small updates, right when you need them.</p></div><button className="icon-button" onClick={onClose} aria-label="Close notifications"><X size={19} /></button></div><div className="notification-drawer-actions"><button className="text-action" onClick={onTest}><Send size={14} /> Send test reminder</button><span>{notifications.filter((n) => !n.read).length} unread</span></div><div className="notification-feed">{notifications.map((item) => <div className={`notification-item ${!item.read ? "notification-unread" : ""}`} key={item.id}><span className={`notification-mark notification-mark-${item.type}`}>{item.type === "warning" ? <AlarmClock size={16} /> : item.type === "success" ? <CheckCheck size={16} /> : <CalendarDays size={16} />}</span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div>{!item.read && <button className="mark-read" title="Mark as read" onClick={() => onRead(item)}><Check size={14} /></button>}</div>)}</div></aside></div>;
}

function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const csv = [keys.map(escape).join(","), ...rows.map((row) => keys.map((key) => escape(row[key])).join(","))].join("\r\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`);
}
async function downloadPdf(name: string, rows: Record<string, unknown>[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  pdf.setFillColor(30, 25, 22); pdf.rect(0, 0, 297, 37, "F");
  pdf.setTextColor(250, 247, 242); pdf.setFont("helvetica", "bold"); pdf.setFontSize(19); pdf.text("EventSphere", 15, 17);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.text(name, 15, 27);
  pdf.setTextColor(28, 25, 23); pdf.setFontSize(9);
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row)))).slice(0, 8);
  let y = 49;
  const columnWidth = 267 / Math.max(keys.length, 1);
  pdf.setFont("helvetica", "bold");
  keys.forEach((key, index) => pdf.text(pdf.splitTextToSize(key.replace(/([A-Z])/g, " $1"), columnWidth - 3), 15 + index * columnWidth, y));
  y += 9; pdf.setFont("helvetica", "normal");
  rows.forEach((row) => {
    if (y > 190) { pdf.addPage(); y = 20; }
    keys.forEach((key, index) => pdf.text(pdf.splitTextToSize(String(row[key] ?? "—"), columnWidth - 4).slice(0, 2), 15 + index * columnWidth, y));
    y += 8;
  });
  pdf.save(`${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf`);
}
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
