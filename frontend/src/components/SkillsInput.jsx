import { useId, useRef, useState } from "react";
import { fetchSkills } from "../services/skills";
import Button from "./Button";
import Input from "./Input";

// Letters, numbers, spaces and + # . - / & ( ), up to 40 characters. The same rule as the server.
const SKILL_PATTERN = new RegExp("^[\\p{L}\\p{N} +#.\\-/&()]{1,40}$", "u");
const BAD_SKILL = "Skills may contain letters, numbers, spaces and + # . - / & ( ), up to 40 characters.";

// A list of skills. Type a skill and press Enter (or the Add button, or a comma).
// value is the list of names, and onChange(newList) receives the new list.
function SkillsInput({ label = "Skills", value = [], onChange, error, max = 15 }) {
  const listId = useId() + "-options";
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [options, setOptions] = useState([]);
  const timer = useRef(null);
  const latest = useRef(0);

  // Suggestions from existing skills, after a short pause in typing
  const handleChange = (event) => {
    const next = event.target.value;
    setText(next);
    setProblem("");
    clearTimeout(timer.current);

    const query = next.split(",").pop().trim().slice(0, 50);
    if (!query) {
      setOptions([]);
      return;
    }

    latest.current += 1;
    const ticket = latest.current;
    timer.current = setTimeout(() => {
      fetchSkills(query)
        .then((skills) => {
          // Ignore an answer to a question that was already replaced by a newer one
          if (ticket === latest.current) setOptions(skills.map((skill) => skill.name));
        })
        .catch(() => {
          // Suggestions are a convenience. Typing a skill still works without them.
        });
    }, 250);
  };

  // Adds one skill, or several separated by commas
  const addFromText = (raw) => {
    const pieces = raw
      .split(",")
      .map((piece) => piece.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (pieces.length === 0) return;

    const next = [...value];
    const rejected = [];
    let tooMany = false;

    for (const piece of pieces) {
      if (!SKILL_PATTERN.test(piece)) {
        rejected.push(piece);
        continue;
      }
      if (next.some((skill) => skill.toLowerCase() === piece.toLowerCase())) continue;
      if (next.length >= max) {
        tooMany = true;
        break;
      }
      next.push(piece);
    }

    onChange(next);
    setText(rejected.join(", "));
    setOptions([]);
    setProblem(tooMany ? "You can add up to " + max + " skills." : rejected.length > 0 ? BAD_SKILL : "");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      // Enter must not submit the whole form
      event.preventDefault();
      addFromText(text);
    }
  };

  const remove = (skill) => onChange(value.filter((item) => item !== skill));

  const shownOptions = options.filter((name) => !value.some((skill) => skill.toLowerCase() === name.toLowerCase()));
  const message = problem || error;

  return (
    <div>
      <div className="flex items-end gap-3">
        <Input
          label={label}
          className="flex-1"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          list={listId}
          maxLength={80}
          autoComplete="off"
          placeholder="For example React, then press Enter"
        />
        <Button variant="secondary" onClick={() => addFromText(text)} disabled={!text.trim()}>
          Add
        </Button>
      </div>

      <datalist id={listId}>
        {shownOptions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {message && (
        <p role="alert" className="mt-1.5 text-sm text-red-600">
          {message}
        </p>
      )}

      {value.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Selected skills">
          {value.map((skill) => (
            <li key={skill} className="inline-flex items-center gap-1 rounded-full bg-brand-100 py-1 pl-3 pr-1 text-sm font-medium text-brand-800">
              {skill}
              <button
                type="button"
                onClick={() => remove(skill)}
                aria-label={"Remove " + skill}
                className="rounded-full p-1 text-brand-700 hover:bg-brand-200 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-xs text-slate-500">
        {value.length} of {max} skills. Skills that do not exist yet are created for you.
      </p>
    </div>
  );
}

export default SkillsInput;