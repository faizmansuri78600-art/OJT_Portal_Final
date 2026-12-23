
import { useState } from "react";
import {
  Settings as SettingsIcon,
  SlidersHorizontal,
  RefreshCw,
  LockKeyhole,
  Award,
  Save,
  Info,
  X,
  CheckCircle2,
} from "lucide-react";

const INITIAL_SETTINGS = {
  requiredHours: 240,
  dailyMaxHours: 8,
  mentorLimit: 10,
  passMark: 60,
  offerValidityDays: 7,
  academicYear: "2026-2027",
};

const OVERRIDES = [
  {
    id: "company",
    title: "Re-open Rejected Company",
    description:
      "Change a company's status from Rejected to Pending for resubmission or re-evaluation.",
    button: "Re-open",
    icon: RefreshCw,
    color: "green",
  },
  {
    id: "evaluation",
    title: "Unlock Evaluation",
    description:
      "Unlock a submitted evaluation to allow changes by student, mentor, or coordinator.",
    button: "Unlock",
    icon: LockKeyhole,
    color: "yellow",
  },
  {
    id: "certificate",
    title: "Revoke Certificate",
    description:
      "Revoke an issued OJT certificate due to data correction or policy violation.",
    button: "Revoke",
    icon: Award,
    color: "pink",
  },
];

function SettingField({
  label,
  name,
  value,
  onChange,
  min,
  max,
  hint,
  type = "number",
  options,
}) {
  return (
    <div className="settings-field">
      <label htmlFor={`setting-${name}`}>
        {label} <span>*</span>
      </label>

      {type === "select" ? (
        <select
          id={`setting-${name}`}
          name={name}
          value={value}
          onChange={onChange}
          required
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={`setting-${name}`}
          type="number"
          name={name}
          value={value}
          onChange={onChange}
          min={min}
          max={max}
          required
        />
      )}

      {hint && <small>{hint}</small>}
    </div>
  );
}

export default function Settings() {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [reasons, setReasons] = useState({
    company: "",
    evaluation: "",
    certificate: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSettingChange = (e) => {
    const { name, value } = e.target;

    setSettings((old) => ({
      ...old,
      [name]: value,
    }));

    setMessage("");
    setError("");
  };

  const saveSettings = (e) => {
    e.preventDefault();

    const limits = [
      ["requiredHours", 40, 1000, "Required Hours"],
      ["dailyMaxHours", 1, 12, "Daily Max Hours"],
      ["mentorLimit", 1, 50, "Mentor Limit"],
      ["passMark", 0, 100, "Pass Mark"],
      ["offerValidityDays", 1, 90, "Offer Validity Days"],
    ];

    for (const [field, min, max, label] of limits) {
      const value = Number(settings[field]);

      if (!Number.isFinite(value) || value < min || value > max) {
        setError(`${label} must be between ${min} and ${max}.`);
        setMessage("");
        return;
      }
    }

    setError("");
    setMessage(
      "Settings updated in this preview. They have not been saved to the database."
    );
  };

  const handleReasonChange = (id, value) => {
    setReasons((old) => ({
      ...old,
      [id]: value,
    }));

    setMessage("");
    setError("");
  };

  const handleOverride = (item) => {
    const reason = reasons[item.id].trim();

    if (!reason) {
      setError(`Reason is required for ${item.title}.`);
      setMessage("");
      return;
    }

    setError("");
    setMessage(
      `${item.title} preview submitted with the reason: "${reason}". No database changes were made.`
    );

    setReasons((old) => ({
      ...old,
      [item.id]: "",
    }));
  };

  return (
    <div className="settings-page">

      {/* PAGE HEADER */}
      <div className="settings-page-header">
        <div>
          <h2>System Settings</h2>
          <p>Configure global OJT program rules and limits.</p>
        </div>
      </div>

      {/* MESSAGE */}
      {message && (
        <div className="settings-message settings-message-success" role="status">
          <CheckCircle2 size={19} />
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {error && (
        <div className="settings-message settings-message-error" role="alert">
          <Info size={19} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* GLOBAL OJT SETTINGS */}
      <form className="settings-panel" onSubmit={saveSettings}>

        <div className="settings-panel-heading">
          <span className="settings-heading-icon settings-heading-blue">
            <SettingsIcon size={23} />
          </span>

          <h3>Global OJT Settings</h3>
        </div>

        <div className="settings-fields-grid">

          <SettingField
            label="Required Hours"
            name="requiredHours"
            value={settings.requiredHours}
            onChange={handleSettingChange}
            min={40}
            max={1000}
            hint="Min: 40, Max: 1,000 hours"
          />

          <SettingField
            label="Daily Max Hours"
            name="dailyMaxHours"
            value={settings.dailyMaxHours}
            onChange={handleSettingChange}
            min={1}
            max={12}
            hint="Min: 1, Max: 12 hours"
          />

          <SettingField
            label="Mentor Limit"
            name="mentorLimit"
            value={settings.mentorLimit}
            onChange={handleSettingChange}
            min={1}
            max={50}
            hint="Min: 1, Max: 50 students per mentor"
          />

          <SettingField
            label="Pass Mark"
            name="passMark"
            value={settings.passMark}
            onChange={handleSettingChange}
            min={0}
            max={100}
            hint="Min: 0, Max: 100 (%)"
          />

          <SettingField
            label="Offer Validity Days"
            name="offerValidityDays"
            value={settings.offerValidityDays}
            onChange={handleSettingChange}
            min={1}
            max={90}
            hint="Min: 1, Max: 90 days"
          />

          <SettingField
            label="Academic Year"
            name="academicYear"
            value={settings.academicYear}
            onChange={handleSettingChange}
            type="select"
            options={[
              { value: "2025-2026", label: "2025 - 2026" },
              { value: "2026-2027", label: "2026 - 2027" },
              { value: "2027-2028", label: "2027 - 2028" },
              { value: "2028-2029", label: "2028 - 2029" },
            ]}
          />

        </div>

        <div className="settings-save-row">

          <div className="settings-info-banner">
            <Info size={21} />
            <span>Changes affect only new OJTs.</span>
          </div>

          <button type="submit" className="settings-save-button">
            <Save size={19} />
            Save Settings
          </button>

        </div>

      </form>

      {/* ADMINISTRATIVE OVERRIDES */}
      <section className="settings-panel overrides-panel">

        <div className="settings-panel-heading">
          <span className="settings-heading-icon settings-heading-purple">
            <SlidersHorizontal size={23} />
          </span>

          <h3>Administrative Overrides</h3>
        </div>

        <div className="overrides-list">

          {OVERRIDES.map((item) => {
            const Icon = item.icon;

            return (
              <div className="override-row" key={item.id}>

                <span className={`override-icon override-${item.color}`}>
                  <Icon size={25} />
                </span>

                <div className="override-title">
                  <strong>{item.title}</strong>
                </div>

                <p className="override-description">
                  {item.description}
                </p>

                <div className="override-action">

                  <input
                    type="text"
                    value={reasons[item.id]}
                    onChange={(e) =>
                      handleReasonChange(item.id, e.target.value)
                    }
                    placeholder="Reason required *"
                    aria-label={`Reason for ${item.title}`}
                    maxLength={500}
                  />

                  <button
                    type="button"
                    className={`override-button override-button-${item.color}`}
                    onClick={() => handleOverride(item)}
                  >
                    <Icon size={17} />
                    {item.button}
                  </button>

                </div>

              </div>
            );
          })}

        </div>

      </section>

    </div>
  );
}
