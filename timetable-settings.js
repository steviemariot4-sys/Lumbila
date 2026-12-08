/*
 * LUMBILA TIMETABLE SETTINGS
 * Modern card-based school timetable configuration.
 * Access: Head Teacher and Platform Administrator.
 */

async function timetableSettingsView() {
  if (!isHead()) {
    const msg = document.createElement("div");
    msg.className = "card";
    msg.textContent = "Only the head teacher and administrator can manage timetable settings.";
    modShell("TIMETABLE SETTINGS", msg);
    return;
  }

  const sid = S.sid || (S.prof && S.prof.school_id);

  if (!sid) {
    modShell("TIMETABLE SETTINGS");
    return;
  }

  modShell("TIMETABLE SETTINGS");

  const root = document.createElement("div");
  root.className = "ts-page";
  app.appendChild(root);

  const style = document.createElement("style");
  style.textContent = `
    .ts-page { padding:12px 0 35px; color:var(--tx); }
    .ts-hero {
      padding:22px; border-radius:16px;
      background:linear-gradient(125deg,#13294f,#24558a);
      color:white; margin-bottom:16px;
    }
    .ts-hero h2 { margin:0 0 7px; font-size:22px; }
    .ts-hero p { margin:0; opacity:.85; font-size:13px; }
    .ts-card {
      background:var(--card); border:1px solid var(--bd);
      border-radius:14px; padding:17px; margin-bottom:15px;
      box-shadow:0 2px 8px rgba(0,0,0,.035);
    }
    .ts-card h3 { margin:0 0 5px; font-size:16px; }
    .ts-desc { margin:0 0 15px; font-size:12px; color:var(--mu); }
    .ts-days { display:grid; grid-template-columns:repeat(auto-fit,minmax(105px,1fr)); gap:9px; }
    .ts-day {
      display:flex; align-items:center; gap:8px;
      padding:11px; border:1px solid var(--bd);
      border-radius:9px; font-size:13px; cursor:pointer;
    }
    .ts-day:has(input:checked) {
      border-color:var(--ac); background:var(--ac2);
      font-weight:600;
    }
    .ts-day input { accent-color:var(--ac); }
    .ts-field { display:block; min-width:0; }
    .ts-field span { display:block; font-size:12px; color:var(--mu); margin-bottom:5px; }
    .ts-field input {
      width:100%; min-width:0; box-sizing:border-box;
      padding:10px; border:1px solid var(--bd);
      border-radius:8px; background:var(--bg); color:var(--tx);
      font:inherit;
    }
    .ts-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:12px; }
    .ts-item {
      border:1px solid var(--bd); border-radius:11px;
      padding:13px; min-width:0; background:var(--bg);
    }
    .ts-item-head {
      display:flex; justify-content:space-between;
      align-items:center; gap:8px; margin-bottom:12px;
    }
    .ts-item-head strong { font-size:14px; }
    .ts-item .ts-field { margin-bottom:10px; }
    .ts-actions { display:flex; flex-wrap:wrap; gap:9px; margin-top:13px; }
    .ts-btn {
      border:0; border-radius:8px; padding:11px 15px;
      cursor:pointer; font-weight:600; font-size:13px;
    }
    .ts-add { background:var(--ac2); color:var(--ac); }
    .ts-remove { background:#fce8e8; color:#a52b2b; padding:7px 10px; }
    .ts-save {
      background:var(--ac); color:white;
      padding:14px 22px; width:100%; font-size:14px;
    }
    .ts-save:disabled { opacity:.55; cursor:not-allowed; }
    .ts-status { font-size:13px; margin:10px 0; }
    .ts-status.error { color:#c0392b; }
    .ts-status.success { color:#16834b; }
    @media(max-width:480px) {
      .ts-hero { padding:18px; }
      .ts-hero h2 { font-size:19px; }
      .ts-card { padding:13px; }
    }
  `;
  document.head.appendChild(style);

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function card(title, description) {
    const box = el("section", "ts-card");
    box.append(el("h3", "", title), el("p", "ts-desc", description));
    root.appendChild(box);
    return box;
  }

  function field(label, type, value, name) {
    const wrap = el("label", "ts-field");
    const caption = el("span", "", label);
    const input = document.createElement("input");
    input.type = type;
    input.value = value || "";
    input.dataset.field = name;
    wrap.append(caption, input);
    return wrap;
  }

  function button(label, cls, callback) {
    const b = el("button", "ts-btn " + cls, label);
    b.type = "button";
    b.addEventListener("click", callback);
    return b;
  }

  try {
    const [settingsResult, periodsResult, breaksResult] =
      await Promise.all([
        sb.from("school_timetable_settings")
          .select("*").eq("school_id", sid).maybeSingle(),
        sb.from("school_periods")
          .select("*").eq("school_id", sid)
          .order("period_number"),
        sb.from("school_breaks")
          .select("*").eq("school_id", sid)
          .order("start_time")
      ]);

    if (settingsResult.error) throw settingsResult.error;
    if (periodsResult.error) throw periodsResult.error;
    if (breaksResult.error) throw breaksResult.error;

    const settings = settingsResult.data || {};
    const originalPeriods = periodsResult.data || [];
    const originalBreaks = breaksResult.data || [];

    const days = [
      ["Monday",1],["Tuesday",2],["Wednesday",3],
      ["Thursday",4],["Friday",5],["Saturday",6],["Sunday",7]
    ];

    const selectedDays = settings.school_days || [1,2,3,4,5];

    root.replaceChildren();

    // Page heading
    const hero = el("div", "ts-hero");
    hero.append(
      el("h2", "", "Timetable Settings"),
      el("p", "", "Manage your school's teaching days, lesson periods and break times.")
    );
    root.appendChild(hero);

    // Teaching days
    const dayBox = card(
      "01 · Teaching Days",
      "Choose the days when your school operates."
    );

    const dayGrid = el("div", "ts-days");

    days.forEach(([name, number]) => {
      const label = el("label", "ts-day");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.value = number;
      check.checked = selectedDays.includes(number);
      check.dataset.schoolDay = "1";
      label.append(check, document.createTextNode(name));
      dayGrid.appendChild(label);
    });

    dayBox.appendChild(dayGrid);

    // Time zone
    const timezoneBox = card(
      "02 · School Time Zone",
      "All timetable times and future teacher alarms use this time zone."
    );

    timezoneBox.appendChild(
      field("School time zone", "text",
        settings.timezone || "Africa/Blantyre", "timezone")
    );

    // Lesson periods
    const periodBox = card(
      "03 · Lesson Periods",
      "Configure each lesson's number, name and starting and ending times."
    );

    const periodRows = el("div", "ts-grid");
    periodBox.appendChild(periodRows);

    function addPeriod(p = {}) {
      const row = el("div", "ts-item");
      row.dataset.periodRow = "1";

      const heading = el("div", "ts-item-head");
      heading.append(
        el("strong", "", p.period_label || ("Period " + (p.period_number || ""))),
        button("Remove", "ts-remove", () => row.remove())
      );

      const fields = el("div", "");
      fields.append(
        field("Period number", "number", p.period_number, "number"),
        field("Period name", "text", p.period_label, "label"),
        field("Start time", "time", p.start_time, "start"),
        field("End time", "time", p.end_time, "end")
      );

      row.append(heading, fields);
      periodRows.appendChild(row);

      const labelInput = row.querySelector('[data-field="label"]');
      labelInput.addEventListener("input", () => {
        heading.querySelector("strong").textContent =
          labelInput.value || "New period";
      });
    }

    originalPeriods.forEach(addPeriod);

    periodBox.appendChild(
      el("div", "ts-actions")
    );
    periodBox.lastChild.appendChild(
      button("+ Add Period", "ts-add", () => addPeriod())
    );

    // Breaks
    const breakBox = card(
      "04 · School Breaks",
      "Add morning breaks, lunch breaks or other school breaks."
    );

    const breakRows = el("div", "ts-grid");
    breakBox.appendChild(breakRows);

    function addBreak(b = {}) {
      const row = el("div", "ts-item");
      row.dataset.breakRow = "1";
      row.dataset.id = b.id || "";

      const heading = el("div", "ts-item-head");
      heading.append(
        el("strong", "", b.break_name || "School break"),
        button("Remove", "ts-remove", () => row.remove())
      );

      const fields = el("div", "");
      fields.append(
        field("Break name", "text", b.break_name, "name"),
        field("Start time", "time", b.start_time, "start"),
        field("End time", "time", b.end_time, "end")
      );

      row.append(heading, fields);
      breakRows.appendChild(row);
    }

    originalBreaks.forEach(addBreak);

    const breakActions = el("div", "ts-actions");
    breakActions.appendChild(
      button("+ Add Break", "ts-add", () => addBreak())
    );
    breakBox.appendChild(breakActions);

    // Save section
    const saveBox = card(
      "05 · Save Configuration",
      "Save the timetable settings for this school."
    );

    const status = el("p", "ts-status", "");
    const saveButton = button(
      "SAVE TIMETABLE SETTINGS", "ts-save", saveSettings
    );

    saveBox.append(status, saveButton);

    async function saveSettings() {
      saveButton.disabled = true;
      status.className = "ts-status";
      status.textContent = "Saving settings...";

      try {
        const chosenDays = [
          ...dayGrid.querySelectorAll('input[data-school-day="1"]:checked')
        ].map(x => Number(x.value));

        if (!chosenDays.length) {
          throw new Error("Select at least one teaching day.");
        }

        const timezone =
          timezoneBox.querySelector('[data-field="timezone"]').value.trim();

        if (!timezone) throw new Error("Enter the school time zone.");

        const periods = [
          ...periodRows.querySelectorAll("[data-period-row]")
        ].map(row => ({
          period_number: Number(row.querySelector('[data-field="number"]').value),
          period_label: row.querySelector('[data-field="label"]').value.trim(),
          start_time: row.querySelector('[data-field="start"]').value,
          end_time: row.querySelector('[data-field="end"]').value
        }));

        const numbers = periods.map(p => p.period_number);

        if (new Set(numbers).size !== numbers.length) {
          throw new Error("Period numbers must be unique.");
        }

        for (const p of periods) {
          if (
            !Number.isInteger(p.period_number) ||
            p.period_number < 1 || p.period_number > 20 ||
            !p.start_time || !p.end_time ||
            p.end_time <= p.start_time
          ) {
            throw new Error("Check every period number and time.");
          }

          if (!p.period_label) {
            p.period_label = "Period " + p.period_number;
          }
        }

        const breaks = [
          ...breakRows.querySelectorAll("[data-break-row]")
        ].map(row => ({
          id: row.dataset.id,
          break_name: row.querySelector('[data-field="name"]').value.trim(),
          start_time: row.querySelector('[data-field="start"]').value,
          end_time: row.querySelector('[data-field="end"]').value
        }));

        for (const b of breaks) {
          if (!b.break_name || !b.start_time ||
              !b.end_time || b.end_time <= b.start_time) {
            throw new Error("Check every break name and time.");
          }
        }

        const settingsSave = await sb
          .from("school_timetable_settings")
          .upsert({
            school_id: sid,
            school_days: chosenDays,
            timezone,
            updated_by: S.user.id
          }, { onConflict: "school_id" });

        if (settingsSave.error) throw settingsSave.error;

        const periodData = periods.map(p => ({
          school_id: sid,
          period_number: p.period_number,
          period_label: p.period_label,
          start_time: p.start_time,
          end_time: p.end_time
        }));

        if (periodData.length) {
          const result = await sb.from("school_periods")
            .upsert(periodData, {
              onConflict: "school_id,period_number"
            });
          if (result.error) throw result.error;
        }

        for (const old of originalPeriods) {
          if (!numbers.includes(old.period_number)) {
            const result = await sb.from("school_periods")
              .delete().eq("school_id", sid)
              .eq("period_number", old.period_number);
            if (result.error) throw result.error;
          }
        }

        const currentBreakIds = breaks
          .filter(b => b.id).map(b => b.id);

        for (const old of originalBreaks) {
          if (!currentBreakIds.includes(old.id)) {
            const result = await sb.from("school_breaks")
              .delete().eq("school_id", sid).eq("id", old.id);
            if (result.error) throw result.error;
          }
        }

        for (const b of breaks) {
          const old = originalBreaks.find(x => x.id === b.id);

          const data = {
            school_id: sid,
            break_name: b.break_name,
            start_time: b.start_time,
            end_time: b.end_time,
            applies_to_days: old?.applies_to_days || chosenDays
          };

          const result = b.id
            ? await sb.from("school_breaks")
                .update(data).eq("id", b.id).eq("school_id", sid)
            : await sb.from("school_breaks").insert(data);

          if (result.error) throw result.error;
        }

        status.className = "ts-status success";
        status.textContent = "Settings saved successfully.";
        await timetableSettingsView();

      } catch (error) {
        status.className = "ts-status error";
        status.textContent = "Save failed: " + (error.message || error);
        saveButton.disabled = false;
      }
    }

  } catch (error) {
    root.replaceChildren(
      el("div", "ts-card",
        "Could not load timetable settings: " + (error.message || error))
    );
  }
}

