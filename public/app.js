// app.js
// This file connects the HTML page to the Python backend
// using fetch() — a built in browser function
// NO framework used — pure vanilla JavaScript

const API = "http://localhost:8000";  // our Python server
let allStudents = [];                 // stores all students from MySQL


// ══════════════════════════════════════════════════════════
//  LOAD STUDENTS — fetch() asks Python server for data
//  Python server asks MySQL
//  MySQL sends rows back
//  We show them in the table
// ══════════════════════════════════════════════════════════

async function loadStudents() {
  try {
    // fetch() sends GET request to Python server
    const response = await fetch(`${API}/api/students`);
    const data     = await response.json();

    if (!data.success) throw new Error(data.error);

    allStudents = data.students;
    setDbOnline(true);
    renderTable(allStudents);
    updateStats(allStudents);

  } catch (error) {
    setDbOnline(false);
    document.getElementById("table-body").innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:40px;color:#94a3b8">
          Cannot reach server — make sure
          <strong>python server.py</strong> is running
        </td>
      </tr>`;
  }
}


// ══════════════════════════════════════════════════════════
//  RENDER TABLE — build HTML rows from student data
// ══════════════════════════════════════════════════════════

function renderTable(students) {
  const tbody    = document.getElementById("table-body");
  const noRes    = document.getElementById("no-results");
  const resCount = document.getElementById("result-count");

  if (students.length === 0) {
    tbody.innerHTML        = "";
    noRes.style.display    = "block";
    resCount.textContent   = "0 students";
    return;
  }

  noRes.style.display  = "none";
  resCount.textContent = `${students.length} student${students.length !== 1 ? "s" : ""}`;

  // Build one table row per student
  tbody.innerHTML = students.map((s, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${esc(s.name)}</strong></td>
      <td>${esc(s.email)}</td>
      <td>${esc(s.course)}</td>
      <td><strong>${s.mark}</strong></td>
      <td><span class="grade ${gradeClass(s.mark)}">${grade(s.mark)}</span></td>
      <td>
        <button class="btn-delete"
          onclick="deleteStudent(${s.id}, '${esc(s.name)}')">
          Delete
        </button>
      </td>
    </tr>
  `).join("");
}


// ══════════════════════════════════════════════════════════
//  ADD STUDENT — sends POST request to Python server
//  Python server validates data
//  Python server saves to MySQL
//  We reload the table
// ══════════════════════════════════════════════════════════

async function addStudent() {
  // Clear old errors
  clearErrors();

  // Get values from the form
  const name   = document.getElementById("f-name").value.trim();
  const email  = document.getElementById("f-email").value.trim();
  const course = document.getElementById("f-course").value.trim();
  const mark   = document.getElementById("f-mark").value.trim();

  // Client side validation — check before sending to server
  let valid = true;

  if (name.length < 2) {
    showError("name", "Name must be at least 2 characters.");
    valid = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError("email", "Enter a valid email address.");
    valid = false;
  }
  if (course.length < 2) {
    showError("course", "Course name is required.");
    valid = false;
  }
  if (!mark || mark < 0 || mark > 100) {
    showError("mark", "Mark must be between 0 and 100.");
    valid = false;
  }

  if (!valid) return;

  // Disable button while saving
  const btn    = document.getElementById("btn-add");
  btn.disabled = true;
  btn.textContent = "Saving...";

  try {
    // fetch() sends POST request with student data
    const response = await fetch(`${API}/api/students`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name, email, course, mark: parseInt(mark) }),
    });

    const data = await response.json();

    if (data.success) {
      // Clear the form
      clearForm();
      // Reload students from MySQL
      await loadStudents();
      alert(`✅ Student "${name}" added successfully!`);
    } else {
      const se = document.getElementById("server-error");
      se.textContent = (data.errors || ["Error saving student."]).join(" ");
      se.classList.add("show");
    }

  } catch (error) {
    alert("❌ Cannot reach server. Is python server.py running?");
  }

  btn.disabled    = false;
  btn.textContent = "+ Add Student";
}


// ══════════════════════════════════════════════════════════
//  DELETE STUDENT — sends DELETE request to Python server
//  Python server deletes from MySQL
//  We reload the table
// ══════════════════════════════════════════════════════════

async function deleteStudent(id, name) {
  // Ask user to confirm before deleting
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  try {
    // fetch() sends DELETE request
    const response = await fetch(`${API}/api/students/${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (data.success) {
      await loadStudents();  // reload table
    }

  } catch (error) {
    alert("❌ Cannot reach server.");
  }
}


// ══════════════════════════════════════════════════════════
//  SEARCH — filter students as user types
//  No fetch() needed — we already have all data in memory
// ══════════════════════════════════════════════════════════

function searchStudents() {
  const query = document.getElementById("search-input")
                         .value.toLowerCase().trim();

  if (!query) {
    renderTable(allStudents);
    return;
  }

  const filtered = allStudents.filter(s =>
    s.name.toLowerCase().includes(query) ||
    s.course.toLowerCase().includes(query)
  );

  renderTable(filtered);
}


// ══════════════════════════════════════════════════════════
//  UPDATE STATS — count totals from student data
// ══════════════════════════════════════════════════════════

function updateStats(students) {
  const total = students.length;
  const avg   = total > 0
    ? Math.round(students.reduce((sum, s) => sum + s.mark, 0) / total)
    : 0;
  const pass  = students.filter(s => s.mark >= 35).length;
  const fail  = students.filter(s => s.mark < 35).length;

  document.getElementById("s-total").textContent = total;
  document.getElementById("s-avg").textContent   = avg;
  document.getElementById("s-pass").textContent  = pass;
  document.getElementById("s-fail").textContent  = fail;
}


// ══════════════════════════════════════════════════════════
//  HELPER FUNCTIONS
// ══════════════════════════════════════════════════════════

// Get grade letter from mark
function grade(mark) {
  if (mark >= 90) return "A+";
  if (mark >= 80) return "A";
  if (mark >= 70) return "B";
  if (mark >= 50) return "C";
  if (mark >= 35) return "D";
  return "F";
}

// Get CSS class for grade colour
function gradeClass(mark) {
  if (mark >= 70) return "grade-a";
  if (mark >= 50) return "grade-b";
  if (mark >= 35) return "grade-c";
  return "grade-f";
}

// Escape HTML — safety best practice
function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Show green or red dot in header
function setDbOnline(ok) {
  document.getElementById("db-dot").className =
    "dot" + (ok ? " online" : "");
  document.getElementById("db-label").textContent =
    ok ? "MySQL connected" : "DB offline";
}

// Show error under a field
function showError(field, message) {
  document.getElementById("f-" + field).classList.add("error");
  const el = document.getElementById("e-" + field);
  el.textContent = message;
  el.classList.add("show");
}

// Clear all errors
function clearErrors() {
  ["name", "email", "course", "mark"].forEach(f => {
    document.getElementById("f-" + f).classList.remove("error");
    const el = document.getElementById("e-" + f);
    el.textContent = "";
    el.classList.remove("show");
  });
  const se = document.getElementById("server-error");
  se.textContent = "";
  se.classList.remove("show");
}

// Clear the form after adding a student
function clearForm() {
  ["f-name", "f-email", "f-course", "f-mark"].forEach(id => {
    document.getElementById(id).value = "";
  });
  clearErrors();
}


// ══════════════════════════════════════════════════════════
//  EVENT LISTENERS — connect buttons to functions
// ══════════════════════════════════════════════════════════

// Add button click
document.getElementById("btn-add")
  .addEventListener("click", addStudent);

// Search box — filter as user types
document.getElementById("search-input")
  .addEventListener("input", searchStudents);

// Press Enter in any form field to add student
["f-name", "f-email", "f-course", "f-mark"].forEach(id => {
  document.getElementById(id)
    .addEventListener("keydown", e => {
      if (e.key === "Enter") addStudent();
    });
});


// ══════════════════════════════════════════════════════════
//  START — load students when page opens
// ══════════════════════════════════════════════════════════
loadStudents();