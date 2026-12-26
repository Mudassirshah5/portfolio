function createMailbox() {
  let rows = [],
    cursor = null,
    busy = false,
    selected = null;
  const labels = {
    sent: "Accepted by MailApp",
    failed: "Notification failed",
    setup: "Mail setup needed",
    simulated: "Simulated · preview",
    sending: "Sending",
    pending: "Pending",
  };
  async function badge() {
    try {
      const { unread } = await request("messages/count");
      document.querySelector(
        '[data-view="messages"] .unread-count',
      ).textContent = unread || "";
      document.querySelector("#jump option[value=messages]").textContent =
        "Messages" + (unread ? " (" + unread + ")" : "");
      $("inboxTotal").textContent = unread + " unread in inbox";
    } catch {
      $("inboxTotal").textContent = "Count unavailable";
    }
  }
  function draw() {
    const filter = $("mailFilter").value,
      term = $("mailSearch").value.trim().toLowerCase();
    const list = rows.filter((r) => {
      const match =
        filter === "archived"
          ? r.archived
          : filter === "attention"
            ? !["sent", "simulated"].includes(r.delivery)
            : !r.archived &&
              (filter === "inbox" || r.read === (filter === "read"));
      return (
        match &&
        [r.name, r.email, r.phone, r.subject, r.message]
          .join(" ")
          .toLowerCase()
          .includes(term)
      );
    });
    const root = $("mailList");
    const focusId = root.contains(document.activeElement)
      ? document.activeElement.closest("article")?.id
      : null;
    root.replaceChildren();
    if (!list.length)
      root.append(
        element(
          "p",
          cursor
            ? "No matches yet. Load older messages to search more."
            : "No messages here.",
        ),
      );
    for (const row of list) {
      const card = element("article", "");
      card.className = "mail-card";
      card.id = "mail-" + row.id;
      const open = selected === row.id;
      const toggle = element("button", "");
      toggle.className = "mail-toggle";
      toggle.setAttribute("aria-expanded", open);
      toggle.append(
        element(
          "small",
          (row.archived ? "Archived · " : "") +
            (row.read ? "Read" : "● Unread") +
            " · " +
            new Date(row.createdAt).toLocaleString(),
        ),
        element("strong", row.subject),
        element("span", row.name + " · " + row.email),
        element("small", labels[row.delivery]),
      );
      toggle.onclick = () => {
        selected = open ? null : row.id;
        if (selected && !row.read) {
          if ($("mailFilter").value === "unread")
            $("mailFilter").value = "inbox";
          act(row, "read");
        } else draw();
      };
      card.append(toggle);
      if (open) {
        const body = element("div", "");
        body.className = "mail-body";
        if (row.phone) body.append(element("span", "Phone · " + row.phone));
        body.append(
          element("p", row.message),
          element(
            "small",
            "Email notification · " +
              labels[row.delivery] +
              " · " +
              row.attempts +
              (row.attempts === 1 ? " attempt" : " attempts") +
              (row.lastAttempt
                ? " · " + new Date(row.lastAttempt).toLocaleString()
                : ""),
          ),
        );
        const actions = element("div", "");
        actions.className = "mail-actions";
        const reply = element("a", "Reply by email ↗");
        reply.href =
          "mailto:" +
          row.email +
          "?subject=" +
          encodeURIComponent("Re: " + row.subject);
        actions.append(reply);
        const add = (text, action) => {
          const b = element("button", text);
          b.className = "secondary";
          b.onclick = () => act(row, action);
          actions.append(b);
        };
        add(
          row.read ? "Mark unread" : "Mark read",
          row.read ? "unread" : "read",
        );
        add(
          row.archived ? "Restore" : "Archive",
          row.archived ? "restore" : "archive",
        );
        if (
          !["sent", "simulated"].includes(row.delivery) &&
          (row.delivery !== "sending" || Date.now() - row.lastAttempt >= 60000)
        )
          add("Retry notification", "retry");
        add("Delete", "delete");
        body.append(actions);
        card.append(body);
      }
      root.append(card);
    }
    $("mailMore").hidden = !cursor;
    if (focusId)
      (
        document.getElementById(focusId)?.querySelector(".mail-toggle") ||
        $("mailFilter")
      ).focus({ preventScroll: true });
  }
  async function task(work) {
    if (busy) return;
    busy = true;
    $("messages").setAttribute("aria-busy", "true");
    $("mailStatus").textContent = "Working…";
    try {
      await work();
      await badge();
      $("mailStatus").textContent = "";
      draw();
    } catch (e) {
      $("mailStatus").textContent = e.message + " Refresh to try again.";
    } finally {
      busy = false;
      $("messages").removeAttribute("aria-busy");
    }
  }
  function act(row, action) {
    if (
      action === "delete" &&
      !confirm(
        "Permanently delete this message from the inbox? Email copies are separate.",
      )
    )
      return;
    return task(async () => {
      const next = await request("messages/" + row.id, { action });
      if (next.deleted) rows = rows.filter((x) => x !== row);
      else Object.assign(row, next);
      if (["archive", "restore", "delete"].includes(action)) selected = null;
    });
  }
  function load(more = false) {
    return task(async () => {
      const page = await request(
        "messages" + (more && cursor ? "?cursor=" + cursor : ""),
      );
      rows = more ? rows.concat(page.rows) : page.rows;
      cursor = page.cursor;
    });
  }
  $("mailMore").onclick = () => load(true);
  $("mailRefresh").onclick = () => load();
  $("mailFilter").onchange = $("mailSearch").oninput = () => {
    selected = null;
    draw();
  };
  return { load, badge };
}
