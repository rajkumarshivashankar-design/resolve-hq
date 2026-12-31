import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

async function api(path, body) {
    const response = await fetch("/api" + path, {
        method: body === undefined ? "GET" : "POST",

        headers: body === undefined ? {} : {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.message || "Request failed");
        error.status = response.status;
        throw error;
    }

    return data;
}

// Sample data for recruiter demonstrations

function demoTickets() {
    const samples = [
        ["Payment deducted twice", "HIGH", "OPEN",
            "Kabir", "Tom", "OVERDUE", "DUE SOON"],

        ["Unable to access dashboard", "MEDIUM", "IN_PROGRESS",
            "Asha", "Tom", "MET", "ON TRACK"],

        ["Account verification issue", "LOW", "RESOLVED",
            "Asha", "Tom", "MET", "MET"],

        ["Invoice download failed", "HIGH", "IN_PROGRESS",
            "Asha", "Priya", "LATE", "OVERDUE"],

        ["Update registered email", "LOW", "CLOSED",
            "Kabir", "Rahul", "MET", "MET"]
    ];

    return samples.map((s, i) => ({
        id: `DEMO-${1001 + i}`,
        subject: s[0],
        priority: s[1],
        status: s[2],
        assignedAgent: { name: s[3] },
        customer: { name: s[4] },
        responseSLA: s[5],
        resolutionSLA: s[6],

        description: `I need assistance with the following issue: ${s[0]}.`,

        comments: [
            {
                id: i,
                author: { name: s[4] },
                content: "Please help me resolve this issue."
            }
        ],

        activities: [
            {
                id: i,
                action: "TICKET_CREATED",
                createdAt: new Date().toISOString()
            }
        ]
    }));
}

function Badge({ value }) {
    const text = value || "UNKNOWN";

    return (
        <span className={`badge ${text.replaceAll(" ", "_")}`}>
            {text.replaceAll("_", " ")}
        </span>
    );
}

function App() {
    const [user, setUser] = useState(null);
    const [tickets, setTickets] = useState([]);
    const [signup, setSignup] = useState(false);
    const [demo, setDemo] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(true);

    const [filter, setFilter] = useState("All tickets");
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);

    async function run(job, initial = false) {
        setBusy(true);
        setError("");

        try {
            await job();
        } catch (err) {
            if (err.status === 401) {
                setUser(null);
                setTickets([]);
            }

            if (!initial || err.status !== 401) {
                setError(err.message);
            }
        } finally {
            setBusy(false);
        }
    }

    async function load() {
        const data = await api("/tickets");
        setTickets(data.tickets);
    }

    async function session() {
        const data = await api("/auth/me");
        setUser(data.user);
        await load();
    }

    useEffect(() => {
        run(session, true);
    }, []);

    function submit(job) {
        return event => {
            event.preventDefault();

            const form = event.currentTarget;

            const values = Object.fromEntries(
                new FormData(form)
            );

            run(async () => {
                await job(values);
                form.reset();
            });
        };
    }

    async function login(values) {
        if (signup) {
            await api("/auth/register", values);
        }

        await api("/auth/login", {
            email: values.email,
            password: values.password
        });

        setSignup(false);
        setDemo(false);

        await session();
    }

    function startDemo(role) {
        const names = {
            CUSTOMER: "Tom",
            AGENT: "Asha",
            ADMIN: "Administrator"
        };

        let data = demoTickets();

        if (role === "CUSTOMER") {
            data = data.filter(t => t.customer.name === "Tom");
        }

        if (role === "AGENT") {
            data = data.filter(t => t.assignedAgent.name === "Asha");
        }

        setUser({ name: names[role], role });
        setTickets(data);
        setDemo(true);
        setError("");
        setSearch("");
        setFilter("All tickets");
        setShowForm(false);
    }

    async function logout() {
        if (!demo) {
            await api("/auth/logout", {});
        }

        setUser(null);
        setTickets([]);
        setDemo(false);
        setShowForm(false);
        setSearch("");
        setFilter("All tickets");
    }

    async function create(values) {
        if (demo) {
            const ticket = {
                ...values,
                id: `DEMO-${Date.now()}`,
                customer: { name: user.name },
                assignedAgent: { name: "Asha" },
                status: "OPEN",
                responseSLA: "ON TRACK",
                resolutionSLA: "ON TRACK",
                comments: [],
                activities: [{
                    id: Date.now(),
                    action: "TICKET_CREATED",
                    createdAt: new Date().toISOString()
                }]
            };

            setTickets(previous => [ticket, ...previous]);
        } else {
            await api("/tickets", values);
            await load();
        }

        setShowForm(false);
        setFilter("All tickets");
        setSearch("");
    }

    async function action(id, body) {
        if (!demo) {
            await api(`/tickets/${id}/actions`, body);
            await load();
            return;
        }

        setTickets(previous => previous.map(t => {
            if (t.id !== id) return t;

            const updated = { ...t };

            if (body.action === "REPLY") {
                updated.comments = [
                    ...t.comments,
                    {
                        id: Date.now(),
                        author: { name: user.name },
                        content: body.content
                    }
                ];

                if (user.role !== "CUSTOMER" &&
                    t.status === "OPEN") {
                    updated.status = "IN_PROGRESS";

                    updated.responseSLA =
                        t.responseSLA === "OVERDUE"
                            ? "LATE" : "MET";
                }
            }

            if (body.action === "RESOLVE") {
                updated.status = "RESOLVED";

                updated.resolutionSLA =
                    t.resolutionSLA === "OVERDUE"
                        ? "LATE" : "MET";
            }

            if (body.action === "CLOSE") {
                updated.status = "CLOSED";
            }

            updated.activities = [
                {
                    id: Date.now(),
                    action: body.action === "REPLY"
                        ? "COMMENT_ADDED"
                        : "STATUS_CHANGED",
                    createdAt: new Date().toISOString()
                },
                ...t.activities
            ];

            return updated;
        }));
    }

    // Login and registration

    if (!user) {
        return (
            <div className="auth-layout">

                <div className="auth-left">
                    <div className="logo">
                        Resolve<span>HQ</span>
                    </div>

                    <h1>
                        Every ticket.<br />
                        Clear ownership.
                    </h1>

                    <p>
                        Manage customer requests, distribute
                        workloads and track service deadlines
                        in one workspace.
                    </p>

                    <div className="feature">
                        Workload-based assignment
                    </div>

                    <div className="feature">
                        SLA deadline tracking
                    </div>

                    <div className="feature">
                        Role-based access control
                    </div>
                </div>

                <div className="auth-right">
                    <div className="auth-box">

                        <h2>
                            {signup ? "Create account" : "Welcome back"}
                        </h2>

                        <p className="muted">
                            {signup
                                ? "Create your customer account."
                                : "Sign in to your workspace."}
                        </p>

                        <form onSubmit={submit(login)}>

                            {signup && (
                                <>
                                    <label>Full name</label>

                                    <input
                                        name="name"
                                        placeholder="Enter your name"
                                        minLength={2}
                                        required
                                    />
                                </>
                            )}

                            <label>Email address</label>

                            <input
                                name="email"
                                type="email"
                                placeholder="you@example.com"
                                required
                            />

                            <label>Password</label>

                            <input
                                name="password"
                                type="password"
                                placeholder="Enter your password"
                                minLength={signup ? 8 : 1}
                                required
                            />

                            <button
                                className="full"
                                disabled={busy}
                            >
                                {busy ? "Please wait..." :
                                    signup ? "Register" : "Sign in"}
                            </button>
                        </form>

                        <p className="error" role="alert">
                            {error}
                        </p>

                        <div className="center">
                            <button
                                className="link"
                                onClick={() => setSignup(!signup)}
                            >
                                {signup
                                    ? "Already registered? Sign in"
                                    : "Create a customer account"}
                            </button>
                        </div>

                        <div className="demo-box center">
                            <strong>Explore interactive demo</strong>

                            <p className="muted" style={{marginTop:8}}>
                                Sample data · No account required
                            </p>

                            <div className="demo-buttons">
                                {["CUSTOMER", "AGENT", "ADMIN"].map(role => (
                                    <button
                                        key={role}
                                        disabled={busy}
                                        onClick={() => startDemo(role)}
                                    >
                                        {role[0] + role.slice(1).toLowerCase()}
                                    </button>
                                ))}
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        );
    }

    // Dashboard calculations

    const staff = user.role !== "CUSTOMER";

    const isActive = t =>
        ["OPEN", "IN_PROGRESS"].includes(t.status);

    const isOverdue = t =>
        isActive(t) && (
            t.responseSLA === "OVERDUE" ||
            t.resolutionSLA === "OVERDUE"
        );

    const active = tickets.filter(isActive);

    const overdue = tickets.filter(isOverdue);

    const resolved = tickets.filter(t =>
        ["RESOLVED", "CLOSED"].includes(t.status)
    );

    const stats = [
        ["Total tickets", tickets.length, ""],
        ["Active", active.length, "blue"],
        ["Resolved / Closed", resolved.length, "green"],
        ["SLA overdue", overdue.length, "red"]
    ];

    const visible = tickets.filter(t => {
        const matches = (
            t.subject + " " + t.customer.name
        ).toLowerCase().includes(search.toLowerCase());

        if (!matches) return false;

        if (filter === "Active") return isActive(t);

        if (filter === "Overdue") return isOverdue(t);

        if (filter === "Resolved") {
            return ["RESOLVED", "CLOSED"].includes(t.status);
        }

        return true;
    });

    return (
        <div className="layout">

            <aside className="sidebar">

                <div className="logo">
                    Resolve<span>HQ</span>
                </div>

                <div className="nav-label">
                    WORKSPACE
                </div>

                <div className="navigation">
                    {["All tickets", "Active", "Resolved", "Overdue"]
                        .map(item => (
                            <button
                                key={item}
                                className={
                                    "nav-item " +
                                    (filter === item ? "selected" : "")
                                }
                                onClick={() => setFilter(item)}
                            >
                                {item}
                            </button>
                        ))}
                </div>

                <div className="profile">
                    <div className="profile-info">

                        <span className="avatar">
                            {user.name[0].toUpperCase()}
                        </span>

                        <div>
                            <strong>{user.name}</strong>
                            <br />
                            <small>{user.role}</small>
                        </div>
                    </div>

                    <button
                        className="nav-item"
                        disabled={busy}
                        onClick={() => run(logout)}
                    >
                        {demo ? "Exit demo" : "Sign out"}
                    </button>
                </div>
            </aside>

            <main className="main">

                {demo && (
                    <div className="demo-banner">
                        <div className="row">
                            <span>
                                Interactive demo · Sample data only.
                                Changes reset when you exit.
                            </span>

                            <div className="tags">
                                {["CUSTOMER", "AGENT", "ADMIN"].map(role => (
                                    <button
                                        key={role}
                                        className={
                                            user.role === role
                                                ? "" : "secondary"
                                        }
                                        onClick={() => startDemo(role)}
                                    >
                                        {role[0] + role.slice(1).toLowerCase()}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className="row">
                    <div>
                        <h1 className="page-title">
                            {user.role === "CUSTOMER"
                                ? "My tickets"
                                : user.role === "AGENT"
                                    ? "Agent workspace"
                                    : "Operations overview"}
                        </h1>

                        <span className="muted">
                            Manage requests and monitor service deadlines.
                        </span>
                    </div>

                    <div className="tags">
                        <button
                            className="secondary"
                            disabled={busy}
                            onClick={() =>
                                demo
                                    ? startDemo(user.role)
                                    : run(load)
                            }
                        >
                            {demo ? "Reset demo" : "Refresh"}
                        </button>

                        {!staff && (
                            <button onClick={() =>
                                setShowForm(!showForm)
                            }>
                                {showForm ? "Cancel" : "+ New ticket"}
                            </button>
                        )}
                    </div>
                </div>

                <div className="stats">
                    {stats.map(([title, count, color]) => (
                        <div className="card" key={title}>
                            <div className="card-title">
                                {title}
                            </div>

                            <div className={`number ${color}`}>
                                {count}
                            </div>
                        </div>
                    ))}
                </div>

                <p className="error" role="alert">{error}</p>

                <fieldset disabled={busy}>

                    {showForm && !staff && (
                        <section className="panel">
                            <h2>Create support ticket</h2>

                            <form onSubmit={submit(create)}>
                                <input
                                    name="subject"
                                    placeholder="What do you need help with?"
                                    minLength={5}
                                    maxLength={200}
                                    required
                                />

                                <textarea
                                    name="description"
                                    placeholder="Describe the issue in detail"
                                    minLength={10}
                                    maxLength={5000}
                                    required
                                />

                                <select
                                    name="priority"
                                    defaultValue="MEDIUM"
                                >
                                    <option value="LOW">Low priority</option>
                                    <option value="MEDIUM">Medium priority</option>
                                    <option value="HIGH">High priority</option>
                                </select>

                                <button>Submit ticket</button>
                            </form>
                        </section>
                    )}

                    <div className="row toolbar">
                        <h2>
                            {filter} ({visible.length})
                        </h2>

                        <input
                            className="search"
                            placeholder="Search tickets or customers..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    {visible.length === 0 && (
                        <div className="panel empty">
                            No matching tickets found.
                        </div>
                    )}

                    {visible.map(t => (
                        <details className="ticket" key={t.id}>

                            <summary>
                                <div>
                                    <div className="ticket-id">
                                        #{t.id.slice(0, 9).toUpperCase()}
                                    </div>

                                    <div className="ticket-title">
                                        {t.subject}
                                    </div>

                                    <small>
                                        {t.customer.name}
                                        {" · "}
                                        Agent: {t.assignedAgent?.name ||
                                            "Unassigned"}
                                    </small>
                                </div>

                                <div className="tags">
                                    <Badge value={t.priority} />
                                    <Badge value={t.status} />

                                    {isOverdue(t) && (
                                        <Badge value="OVERDUE" />
                                    )}

                                    <span className="muted">⌄</span>
                                </div>
                            </summary>

                            <div className="ticket-body">

                                <p className="description">
                                    {t.description}
                                </p>

                                <div className="sla-grid">
                                    <div className="sla-box">
                                        <small>First response SLA</small>
                                        <br />
                                        <Badge value={t.responseSLA} />
                                    </div>

                                    <div className="sla-box">
                                        <small>Resolution SLA</small>
                                        <br />
                                        <Badge value={t.resolutionSLA} />
                                    </div>
                                </div>

                                <h3>Conversation</h3>

                                {!t.comments.length && (
                                    <p className="muted">
                                        No replies yet.
                                    </p>
                                )}

                                {t.comments.map(c => (
                                    <div className="comment" key={c.id}>
                                        <strong>{c.author.name}</strong>
                                        <p>{c.content}</p>
                                    </div>
                                ))}

                                {isActive(t) && (
                                    <form onSubmit={submit(values =>
                                        action(t.id, {
                                            action: "REPLY",
                                            content: values.content
                                        })
                                    )}>
                                        <input
                                            name="content"
                                            placeholder="Write a reply..."
                                            maxLength={3000}
                                            required
                                        />

                                        <button>Send reply</button>
                                    </form>
                                )}

                                {staff &&
                                    t.status === "IN_PROGRESS" && (
                                        <button
                                            style={{
                                                marginTop: 15,
                                                background: "#168554"
                                            }}
                                            onClick={() => run(() =>
                                                action(t.id, {
                                                    action: "RESOLVE"
                                                })
                                            )}
                                        >
                                            Mark as resolved
                                        </button>
                                )}

                                {user.role !== "AGENT" &&
                                    t.status === "RESOLVED" && (
                                        <button onClick={() => run(() =>
                                            action(t.id, {
                                                action: "CLOSE"
                                            })
                                        )}>
                                            Close ticket
                                        </button>
                                )}

                                <h3>Activity history</h3>

                                {t.activities.map(a => (
                                    <div className="history" key={a.id}>

                                        {a.action.replaceAll("_", " ")}

                                        {a.oldValue && a.newValue &&
                                            ` · ${a.oldValue} → ${a.newValue}`
                                        }

                                        <br />

                                        <small>
                                            {new Date(
                                                a.createdAt
                                            ).toLocaleString()}
                                        </small>
                                    </div>
                                ))}

                            </div>
                        </details>
                    ))}

                </fieldset>
            </main>
        </div>
    );
}

createRoot(document.getElementById("root")).render(<App />);