/*
 * LUMBILA TIMETABLE SETTINGS
 * School-specific teaching days, periods and breaks.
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
  root.className = "card mod";
  root.textContent = "Loading school timetable settings...";
  app.appendChild(root);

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
      ["Monday", 1],
      ["Tuesday", 2],
      ["Wednesday", 3],
      ["Thursday", 4],
      ["Friday", 5],
      ["Saturday", 6],
      ["Sunday", 7]
    ];

    const selectedDays = settings.school_days || [1, 2, 3, 4, 5];

    root.replaceChildren();

    function node(tag, cls, text) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text !== undefined) n.textContent = text;
      return n;
    }

    function section(title, description) {
      const box = node("div", "card");
      box.style.marginTop = "14px";
      box.append(
        node("h3", "", title),
        node("p", "mu", description)
      );
      root.appendChild(box);
      return box;
    }

    function makeInput(type, value, field) {
      const input = document.createElement("input");
      input.type = type;
      input.value = value || "";
      input.dataset.field = field;
      input.className = "input";
      input.style.width = "100%";
      input.style.padding = "9px";
      input.style.marginTop = "4px";
      return input;
    }

    function field(label, type, value, fieldName) {
      const wrap = node("label", "");
      wrap.style.display = "block";
      wrap.style.margin = "7px 0";
      wrap.append(
        node("span", "mu", label),
        makeInput(type, value, fieldName)
      );
      return wrap;
    }

    function actionButton(label, callback) {
      const button = node("button", "btn", label);
      button.type = "button";
      button.style.margin = "5px";
      button.addEventListener("click", callback);
      return button;
    }

    root.append(
      node("h2", "", "TIMETABLE SETTINGS"),
      node("p", "mu", "Configure the teaching calendar and lesson times for this school.")
    );

    // Teaching days
    const dayBox = section(
      "1. TEACHING DAYS",
      "Select the days on which the school operates."
    );

    const dayControls = node("div", "");
    dayControls.style.display = "flex";
    dayControls.style.flexWrap = "wrap";
    dayControls.style.gap = "12px";

    days.forEach(([name, value]) => {
      const label = node("label", "");
      label.style.display = "flex";
      label.style.gap = "5px";
      label.style.alignItems = "center";

      const check = document.createElement("input");
      check.type = "checkbox";
      check.value = value;
      check.checked = selectedDays.includes(value);
      check.dataset.schoolDay = "1";

      label.append(check, document.createTextNode(name));
      dayControls.appendChild(label);
    });

    dayBox.appendChild(dayControls);

    // Time zone
    const timezoneBox = section(
      "2. SCHOOL TIME ZONE",
      "Use the local time zone for school timetable and alarms."
    );

    timezoneBox.appendChild(
      field(
        "Time zone",
        "text",
        settings.timezone || "Africa/Blantyre",
        "timezone"
      )
    );

    // Periods
    const periodBox = section(
      "3. LESSON PERIODS",
      "Set the period number, label, starting time and ending time."
    );

    const periodRows = node("div", "");
    periodBox.appendChild(periodRows);

    function addPeriod(p = {}) {
      const row = node("div", "");
      row.dataset.periodRow = "1";
      row.style.borderBottom = "1px solid #ddd";
      row.style.padding = "10px 0";

      row.append(
        field("Period number", "number", p.period_number || "", "number"),
        field("Period label", "text", p.period_label || "", "label"),
        field("Start time", "time", p.start_time || "", "start"),
        field("End time", "time", p.end_time || "", "end")
      );

      row.appendChild(
        actionButton("Remove period", () => row.remove())
      );

      periodRows.appendChild(row);
    }

    originalPeriods.forEach(addPeriod);

    periodBox.appendChild(
      actionButton("＋ Add period", () => addPeriod())
    );

    // Breaks
    const breakBox = section(
      "4. SCHOOL BREAKS",
      "Set morning breaks, lunch breaks and other school breaks."
    );

    const breakRows = node("div", "");
    breakBox.appendChild(breakRows);

    function addBreak(b = {}) {
      const row = node("div", "");
      row.dataset.breakRow = "1";
      row.dataset.id = b.id || "";
      row.style.borderBottom = "1px solid #ddd";
      row.style.padding = "10px 0";

      row.append(
        field("Break name", "text", b.break_name || "", "name"),
        field("Start time", "time", b.start_time || "", "start"),
        field("End time", "time", b.end_time || "", "end")
      );

      row.appendChild(
        actionButton("Remove break", () => row.remove())
      );

      breakRows.appendChild(row);
    }

    originalBreaks.forEach(addBreak);

    breakBox.appendChild(
      actionButton("＋ Add break", () => addBreak())
    );

    // Save
    const saveBox = section(
      "5. SAVE SETTINGS",
      "Save your school's timetable configuration to the database."
    );

    const status = node("p", "mu", "");
    saveBox.appendChild(status);

    const saveButton = actionButton("SAVE TIMETABLE SETTINGS", saveSettings);
    saveBox.appendChild(saveButton);

    async function saveSettings() {
      saveButton.disabled = true;
      status.textContent = "Saving settings...";

      try {
        const chosenDays = [
          ...dayControls.querySelectorAll(
            'input[data-school-day="1"]:checked'
          )
        ].map(x => Number(x.value));

        if (!chosenDays.length) {
          throw new Error("Select at least one teaching day.");
        }

        const timezone =
          timezoneBox.querySelector('[data-field="timezone"]').value.trim();

        if (!timezone) {
          throw new Error("Enter the school time zone.");
        }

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
            p.period_number < 1 ||
            p.period_number > 20 ||
            !p.start_time ||
            !p.end_time ||
            p.end_time <= p.start_time
          ) {
            throw new Error("Check the period numbers and times. Each end time must be later than its start time.");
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
          if (
            !b.break_name ||
            !b.start_time ||
            !b.end_time ||
            b.end_time <= b.start_time
          ) {
            throw new Error("Check each break name and time.");
          }
        }

        const settingsSave = await sb
          .from("school_timetable_settings")
          .upsert({
            school_id: sid,
            school_days: chosenDays,
            timezone: timezone,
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
          const result = await sb
            .from("school_periods")
            .upsert(periodData, {
              onConflict: "school_id,period_number"
            });

          if (result.error) throw result.error;
        }

        for (const old of originalPeriods) {
          if (!numbers.includes(old.period_number)) {
            const result = await sb
              .from("school_periods")
              .delete()
              .eq("school_id", sid)
              .eq("period_number", old.period_number);

            if (result.error) throw result.error;
          }
        }

        const currentBreakIds = breaks
          .filter(b => b.id)
          .map(b => b.id);

        for (const old of originalBreaks) {
          if (!currentBreakIds.includes(old.id)) {
            const result = await sb
              .from("school_breaks")
              .delete()
              .eq("school_id", sid)
              .eq("id", old.id);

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

        status.textContent = "Settings saved successfully. Reloading...";
        await timetableSettingsView();

      } catch (error) {
        status.textContent = "Save failed: " + (error.message || error);
        saveButton.disabled = false;
      }
    }

  } catch (error) {
    root.textContent =
      "Could not load timetable settings: " +
      (error.message || error);
  }
}

