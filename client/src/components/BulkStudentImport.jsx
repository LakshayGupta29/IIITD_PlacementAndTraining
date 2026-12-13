import { useState } from "react";
import { api as placementApi } from "../placement/api.js";
import { BRANCHES_BY_PROGRAM, BTECH_BRANCHES, MTECH_BRANCHES, canonicalBranch } from "../placement/branches.js";

import { API_URL } from '../apiConfig.js';


const PROGRAMS = [
  "BTech",
  "MTech",
];

const REQUIRED_COLUMNS = [
  "roll_number",
  "name",
  "email",
  "batch",
  "program",
  "branch",
  "cgpa",
  "backlogs",
  "eligible_for_placement",
];

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (
        insideQuotes &&
        line[i + 1] === '"'
      ) {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (
      char === "," &&
      !insideQuotes
    ) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());

  return result;
}

function parseCSV(text) {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "");

  if (lines.length < 2) {
    throw new Error(
      "CSV must contain a header row and at least one student."
    );
  }

  const headers = parseCSVLine(
    lines[0]
  ).map((header) =>
    header.trim().toLowerCase()
  );

  const missingColumns =
    REQUIRED_COLUMNS.filter(
      (column) =>
        !headers.includes(column)
    );

  if (missingColumns.length > 0) {
    throw new Error(
      `Missing required columns: ${missingColumns.join(
        ", "
      )}`
    );
  }

  const students = [];

  for (
    let i = 1;
    i < lines.length;
    i++
  ) {
    const values = parseCSVLine(
      lines[i]
    );

    const student = {};

    headers.forEach(
      (header, index) => {
        student[header] =
          values[index] ?? "";
      }
    );

    students.push({
      ...student,
      __rowNumber: i + 1,
    });
  }

  return students;
}

function normalizeBoolean(value) {
  const normalized = String(value)
    .trim()
    .toLowerCase();

  if (
    ["true", "yes", "1", "y"].includes(
      normalized
    )
  ) {
    return true;
  }

  if (
    ["false", "no", "0", "n"].includes(
      normalized
    )
  ) {
    return false;
  }

  return null;
}

function validateStudent(student) {
  const errors = [];

  const rollNumber = String(
    student.roll_number || ""
  ).trim();

  const name = String(
    student.name || ""
  ).trim();

  const email = String(
    student.email || ""
  ).trim();

  const batch = String(
    student.batch || ""
  ).trim();

  const program = String(
    student.program || ""
  ).trim();

  const branch = String(
    student.branch || ""
  ).trim();

  const cgpaValue = String(
    student.cgpa || ""
  ).trim();

  const backlogsValue = String(
    student.backlogs || ""
  ).trim();

  const placementEligibleValue =
    String(
      student.eligible_for_placement ||
        ""
    ).trim();

  if (!rollNumber) {
    errors.push(
      "Missing roll number"
    );
  }

  if (!name) {
    errors.push("Missing name");
  }

  if (!email) {
    errors.push("Missing email");
  } else if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      email
    )
  ) {
    errors.push("Invalid email");
  }

  if (!batch) {
    errors.push("Missing batch");
  } else {
    const batchNumber = Number(
      batch
    );

    if (
      !Number.isInteger(
        batchNumber
      ) ||
      batchNumber < 2000 ||
      batchNumber > 2100
    ) {
      errors.push(
        "Batch must be a valid year"
      );
    }
  }

  if (!program) {
    errors.push(
      "Missing program"
    );
  } else if (
    !PROGRAMS.includes(program)
  ) {
    errors.push(
      `Invalid program: ${
        program || "empty"
      }. Allowed: BTech, MTech`
    );
  }

  const exactBranch = canonicalBranch(branch, PROGRAMS.includes(program) ? program : undefined);
  if (!exactBranch) {
    const list = BRANCHES_BY_PROGRAM[program];
    errors.push(
      list
        ? `Invalid branch for ${program}: ${branch || "empty"}. Allowed: ${list.join(", ")}`
        : `Invalid branch: ${branch || "empty"}`
    );
  }

  const cgpa = Number(
    cgpaValue
  );

  if (cgpaValue === "") {
    errors.push("Missing CGPA");
  } else if (
    !Number.isFinite(cgpa) ||
    cgpa < 0 ||
    cgpa > 10
  ) {
    errors.push(
      "CGPA must be between 0 and 10"
    );
  }

  const backlogs = Number(
    backlogsValue
  );

  if (backlogsValue === "") {
    errors.push(
      "Missing backlogs"
    );
  } else if (
    !Number.isInteger(backlogs) ||
    backlogs < 0
  ) {
    errors.push(
      "Backlogs must be a non-negative integer"
    );
  }

  const placementEligible =
    normalizeBoolean(
      placementEligibleValue
    );

  if (
    placementEligible === null
  ) {
    errors.push(
      "eligible_for_placement must be true/false, yes/no, or 1/0"
    );
  }

  // Optional columns. Leave blank when unknown.
  const optionalNumber = (key, label, max) => {
    const raw = String(student[key] ?? "").trim();
    if (raw === "") return "";
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > max) {
      errors.push(`${label} must be between 0 and ${max}`);
      return "";
    }
    return Number(n.toFixed(2));
  };
  const tenthPercent = optionalNumber("tenth_percent", "tenth_percent", 100);
  const twelfthPercent = optionalNumber("twelfth_percent", "twelfth_percent", 100);
  const btechCgpa = optionalNumber("btech_cgpa", "btech_cgpa", 10);
  const optionalFlag = (key) => {
    const raw = String(student[key] ?? "").trim();
    if (raw === "") return false;
    const v = normalizeBoolean(raw);
    if (v === null) errors.push(`${key} must be yes/no`);
    return v === true;
  };
  const isDisabled = optionalFlag("is_disabled");
  const eligible6m = optionalFlag("eligible_6m_intern");

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
    };
  }

  return {
    valid: true,
    student: {
      tenth_percent: tenthPercent,
      twelfth_percent: twelfthPercent,
      btech_cgpa: btechCgpa,
      is_disabled: isDisabled,
      eligible_6m_intern: eligible6m,
      roll_number: rollNumber,
      name,
      email,
      batch: batch,
      program,
      branch: exactBranch,
      cgpa: Number(
        cgpa.toFixed(2)
      ),
      backlogs,
      eligible_for_placement:
        placementEligible,
    },
  };
}

export default function BulkStudentImport() {
  const [file, setFile] =
    useState(null);

  const [validStudents, setValidStudents] =
    useState([]);

  const [validationErrors, setValidationErrors] =
    useState([]);

  const [totalRows, setTotalRows] =
    useState(0);

  const [importing, setImporting] =
    useState(false);

  const [importSuccess, setImportSuccess] =
    useState("");

  const [importError, setImportError] =
    useState("");

  const [skippedExisting, setSkippedExisting] =
    useState([]);

  const handleFileChange = async (
    event
  ) => {
    const selectedFile =
      event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setValidStudents([]);
    setValidationErrors([]);
    setTotalRows(0);
    setImportSuccess("");
    setImportError("");
    setSkippedExisting([]);

    const lowerName = selectedFile.name.toLowerCase();
    if (
      !lowerName.endsWith(".csv") &&
      !lowerName.endsWith(".xlsx")
    ) {
      setImportError(
        "Please select a CSV or Excel (.xlsx) file."
      );
      return;
    }

    try {
      // An Excel file is turned into CSV by the server (first sheet), then read like any CSV.
      let text;
      if (lowerName.endsWith(".xlsx")) {
        const form = new FormData();
        form.append("file", selectedFile);
        text = (await placementApi.upload("/tabular/csv", form)).csv;
      } else {
        text = await selectedFile.text();
      }

      const rows = parseCSV(text);

      setTotalRows(
        rows.length
      );

      const valid = [];
      const errors = [];

      rows.forEach((row) => {
        const result =
          validateStudent(row);

        if (result.valid) {
          valid.push(
            result.student
          );
        } else {
          errors.push({
            row: row.__rowNumber,
            errors: result.errors,
          });
        }
      });

      setValidStudents(valid);
      setValidationErrors(errors);
    } catch (error) {
      setImportError(
        error.message ||
          "Failed to read CSV file."
      );
    }
  };

  const handleImport = async () => {
    if (
      validStudents.length === 0
    ) {
      setImportError(
        "There are no valid students to import."
      );
      return;
    }

    setImporting(true);
    setImportSuccess("");
    setImportError("");

    try {
      const response =
        await fetch(
          `${API_URL}/admin/students/bulk`,
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
              Authorization: `Bearer ${
                localStorage.getItem(
                  "token"
                ) || ""
              }`,
            },
            body: JSON.stringify({
              students:
                validStudents,
            }),
          }
        );

      const responseText =
        await response.text();

      let data;

      try {
        data =
          JSON.parse(
            responseText
          );
      } catch {
        throw new Error(
          `Server returned a non-JSON response (${response.status})`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to import students."
        );
      }

      setImportSuccess(
        data.message ||
          `${validStudents.length} students imported successfully.`
      );
      const unsent = (data.data?.students || []).filter(s => !s.invitation_sent);
      if (unsent.length) {
        setImportError(`Accounts created, but ${unsent.length} invitation email(s) were not confirmed. Contact the administrator before importing again.`);
      }
      setSkippedExisting(data.data?.skipped_existing || []);
    } catch (error) {
      console.error(
        "BULK STUDENT IMPORT ERROR:",
        error
      );

      setImportError(
        error.message ||
          "Could not connect to the backend."
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7f3] p-8">
      <div className="mx-auto max-w-6xl">

        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Student Management
        </p>

        <h1
          className="mt-3 text-4xl font-bold text-[#172018]"
          style={{
            fontFamily:
              "Space Grotesk, sans-serif",
          }}
        >
          Bulk Student Import
        </h1>

        <p className="mt-3 max-w-3xl text-base leading-7 text-gray-500">
          Upload a CSV or Excel (.xlsx) file containing
          student records. The file will
          be validated before anything is
          added to the placement system.
        </p>

        {/* Upload */}
        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8">
          <div className="rounded-2xl border border-dashed border-gray-300 bg-[#fafcf9] p-10 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-700">
              ↑
            </div>

            <h2 className="mt-5 text-lg font-semibold text-[#172018]">
              Upload student CSV or Excel file
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              CSV or Excel (.xlsx) files. Excel uses the first sheet.
            </p>

            <label className="mt-5 inline-flex cursor-pointer rounded-xl bg-[#172018] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#075c45]">
              Choose file

              <input
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={
                  handleFileChange
                }
                className="hidden"
              />
            </label>

            {file && (
              <div className="mx-auto mt-5 max-w-md rounded-xl border border-gray-200 bg-white px-4 py-3 text-left">
                <p className="text-sm font-semibold text-[#172018]">
                  {file.name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {(
                    file.size / 1024
                  ).toFixed(1)}{" "}
                  KB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Statistics */}
        {totalRows > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Valid Students
              </p>

              <p className="mt-2 text-3xl font-bold text-emerald-700">
                {validStudents.length}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Errors
              </p>

              <p className="mt-2 text-3xl font-bold text-red-600">
                {validationErrors.length}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Rows
              </p>

              <p className="mt-2 text-3xl font-bold text-[#172018]">
                {totalRows}
              </p>
            </div>

          </div>
        )}

        {/* General error */}
        {importError && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              Import Error
            </p>

            <p className="mt-1 text-sm text-red-600">
              {importError}
            </p>
          </div>
        )}

        {/* Validation errors */}
        {validationErrors.length > 0 && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-red-200 bg-white">

            <div className="border-b border-red-200 bg-red-50 px-6 py-5">
              <p className="font-semibold text-red-700">
                Validation errors
              </p>

              <p className="mt-1 text-sm text-red-600">
                These rows will not be
                imported.
              </p>
            </div>

            <div className="divide-y divide-gray-100">
              {validationErrors.map(
                (item) => (
                  <div
                    key={item.row}
                    className="px-6 py-4"
                  >
                    <p className="text-sm font-semibold text-[#172018]">
                      Row {item.row}
                    </p>

                    <div className="mt-1 flex flex-wrap gap-2">
                      {item.errors.map(
                        (
                          error,
                          index
                        ) => (
                          <span
                            key={
                              index
                            }
                            className="text-sm text-red-600"
                          >
                            {error}
                            {index <
                            item
                              .errors
                              .length -
                              1
                              ? " •"
                              : ""}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Preview */}
        {validStudents.length > 0 && (
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">

            <p className="text-xl font-semibold text-[#172018]">
              Student Preview
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Only valid rows are
              shown here.
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">

                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">

                    <th className="px-3 py-3">
                      Roll Number
                    </th>

                    <th className="px-3 py-3">
                      Name
                    </th>

                    <th className="px-3 py-3">
                      Email
                    </th>

                    <th className="px-3 py-3">
                      Batch
                    </th>

                    <th className="px-3 py-3">
                      Program
                    </th>

                    <th className="px-3 py-3">
                      Branch
                    </th>

                    <th className="px-3 py-3">
                      CGPA
                    </th>

                    <th className="px-3 py-3">
                      Backlogs
                    </th>

                    <th className="px-3 py-3">
                      Placement Eligible
                    </th>

                  </tr>
                </thead>

                <tbody>
                  {validStudents.map(
                    (
                      student,
                      index
                    ) => (
                      <tr
                        key={`${student.roll_number}-${index}`}
                        className="border-b border-gray-100 last:border-0"
                      >

                        <td className="px-3 py-4 font-medium">
                          {
                            student.roll_number
                          }
                        </td>

                        <td className="px-3 py-4">
                          {student.name}
                        </td>

                        <td className="px-3 py-4 text-gray-600">
                          {student.email}
                        </td>

                        <td className="px-3 py-4">
                          {student.batch}
                        </td>

                        <td className="px-3 py-4 font-medium text-emerald-700">
                          {student.program}
                        </td>

                        <td className="px-3 py-4">
                          {student.branch}
                        </td>

                        <td className="px-3 py-4">
                          {student.cgpa.toFixed(
                            2
                          )}
                        </td>

                        <td className="px-3 py-4">
                          {student.backlogs}
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              student.eligible_for_placement
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {student.eligible_for_placement
                              ? "Eligible"
                              : "Not Eligible"}
                          </span>
                        </td>

                      </tr>
                    )
                  )}
                </tbody>

              </table>
            </div>

            {/* Import */}
            <div className="mt-8 flex flex-col gap-4 border-t border-gray-100 pt-6 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <p className="text-lg font-semibold text-[#172018]">
                  Ready to import
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  {validStudents.length}{" "}
                  valid student
                  {validStudents.length !==
                  1
                    ? "s"
                    : ""}{" "}
                  will be sent to
                  the backend.
                </p>
              </div>

              <button
                type="button"
                onClick={
                  handleImport
                }
                disabled={
                  importing
                }
                className="rounded-xl bg-[#172018] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#075c45] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {importing
                  ? "Importing..."
                  : `Import ${validStudents.length} Valid Student${
                      validStudents.length !==
                      1
                        ? "s"
                        : ""
                    }`}
              </button>

            </div>

            {importSuccess && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-sm font-semibold text-emerald-700">
                  {importSuccess}
                </p>
                {skippedExisting.length > 0 && (
                  <div className="mt-3 text-sm text-emerald-800">
                    <p className="font-semibold">
                      These rows already exist and were not created. Use
                      Student Directory to modify them:
                    </p>
                    <ul className="mt-2 list-disc pl-5">
                      {skippedExisting.map((student) => (
                        <li key={`${student.rowNumber}-${student.email}`}>
                          {student.roll_number || student.email}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

          </div>
        )}

        {/* CSV format */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">

          <p className="text-lg font-semibold text-[#172018]">
            CSV format
          </p>

          <p className="mt-2 text-sm text-gray-500">
            Your file must contain
            these columns (as the first row):
          </p>

          <div className="mt-4 overflow-x-auto rounded-xl bg-[#172018] p-4">
            <code className="whitespace-nowrap text-xs text-white">
              roll_number,name,email,batch,program,branch,cgpa,backlogs,eligible_for_placement
            </code>
          </div>

          <p className="mt-4 text-sm leading-6 text-gray-500">
            Allowed programs:{" "}
            {PROGRAMS.join(", ")}
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Allowed branches for BTech:{" "}
            {BTECH_BRANCHES.join(", ")}
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Allowed branches for MTech:{" "}
            {MTECH_BRANCHES.join(", ")}
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            eligible_for_placement accepts
            true/false, yes/no, or 1/0.
          </p>

          <p className="mt-4 text-sm font-semibold text-[#172018]">
            Optional columns
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl bg-[#172018] p-4">
            <code className="whitespace-nowrap text-xs text-white">
              tenth_percent,twelfth_percent,btech_cgpa,is_disabled,eligible_6m_intern
            </code>
          </div>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            tenth_percent and twelfth_percent are for B.Tech students (0 to 100); btech_cgpa is for M.Tech
            students (0 to 10). is_disabled and eligible_6m_intern accept yes/no and default to no when left out.
          </p>

        </div>

      </div>
    </div>
  );
}